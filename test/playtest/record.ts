// Writes down what happens in a run, from the outside: it wraps the game's own functions and changes nothing in them.
import type { Game, Port, Price } from '../../src/sim/game'
import { COMPANY_SHARE, GOODS, TOWN, UPGRADES, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
import type { Quiet } from '../../src/sim/quiet'
import type { Terminal } from '../../src/sim/terminal'
import type { Call } from '../../src/sim/ship'
import type { Play } from '../harness'
import { Reader } from './reader'

export type Source = 'boxes' | 'bonus' | 'spot' | 'rush' | 'yards' | 'fleet' | 'fines' | 'offline' | 'unseen'
const SOURCES: Source[] = ['boxes', 'bonus', 'spot', 'rush', 'yards', 'fleet', 'fines', 'offline', 'unseen']
export interface Moment { played: number; elapsed: number; looks: number; acts: number; visits: number }
// What keeps the first port from the next thing its advice asks for, minute by minute. While the player is at another port
// nothing is asked for there: `elsewhere`.
export type Hold = 'elsewhere' | 'cash' | 'permits' | 'cash+permits' | 'unattended' | 'trust' | 'draught' | 'line' | 'wait' | 'full'

// How the first port stands as the player opens the game and as they close it: what is in its purses, how many upgrades could be bought there and
// then, what stands between it and the next thing its advice asks for, and what it is good for in the long run (`outlook`, in dollars a minute).
interface Stand { played: number; elapsed: number; cash: number; permits: number; stamps: number; rate: number; trust: number; lines: number; levels: number; ports: number; earned: number; can: number; able: number; hold: Hold }

interface Sample extends Moment {
  ports: number; cash: number; permits: number; company: number; rate: number; payroll: number; wage: number; trust: number
  streak: number; lines: number; load: number; staff: number; waiting: number; earned: number
  onTime: number; late: number; diverted: number; hold: Record<string, number>; lost: Record<string, number>; by: Record<Source, number>
  levels: number; boxes: number; allRate: number
  // Every port of the player's, by how long it has been theirs. `able` is what it is good for in the long run, in dollars a minute.
  each: { id: string; played: number; elapsed: number; able: number; rate: number; trust: number; lines: number; quay: number; goods: number; town: number; money: number; permits: number; earned: number; late: number; diverted: number; onTime: number }[]
}

export class Record_ {
  milestones: Record<string, Moment> = {}
  log: { at: number; visit: number; port: string; kind: string; what: string; cash?: number; permits?: number; money: number }[] = []
  samples: Sample[] = []
  by = Object.fromEntries(SOURCES.map((s) => [s, 0])) as Record<Source, number>
  spent = { chain: 0, goods: 0, town: 0, yards: 0, ships: 0 }
  looks = 0
  acts = 0
  // Times the game has been open, this one counted, and how the port stood at both ends of each.
  visits = 0
  checks: { from: Stand; to?: Stand }[] = []
  // When each port was first seen as the player's own.
  private since: Record<string, { played: number; elapsed: number; earned: number }> = {}
  private holds: Record<string, number> = {}
  private lost: Record<string, number> = {}
  private steady: Record<string, number> = {}
  private from: Source = 'yards'
  private wrapped = new WeakSet<object>()
  private seen = new Map<string, Moment>()
  constructor(private play: () => Play, private every: number) {}

  get now(): Moment {
    const { played, elapsed } = this.play()
    return { played, elapsed, looks: this.looks, acts: this.acts, visits: this.visits }
  }
  mark(name: string): void {
    this.milestones[name] ??= this.now
  }

  open(play: Play): void {
    this.visits++
    this.checks.push({ from: this.stand(play) })
  }
  shut(play: Play): void {
    this.checks.at(-1)!.to = this.stand(play)
  }
  private stand(play: Play): Stand {
    const { game } = play
    const [port] = game.owned
    const lines = port.contracts.length
    return {
      played: play.played, elapsed: play.elapsed, cash: Math.round(port.money), permits: port.permits, stamps: port.stamps, rate: Math.round(port.rate * 6000) / 100,
      trust: Math.round(port.reliability), lines, levels: Object.values(port.levels).reduce((sum, n) => sum + n, 0), ports: game.owned.length, earned: Math.round(play.earned),
      can: UPGRADES.filter(({ id }) => game.canBuy(port, id)).length,
      able: Math.round(outlook(game, port).pays * 6000) / 100, hold: this.hold(play),
    }
  }

  desk(play: Play, port: Port): Reader {
    return new Reader(play, port, (kind, what, price) => this.did(port, kind, what, price))
  }
  did(port: Port, kind: string, what: string, price?: Price): void {
    this.acts++
    this.log.push({ at: Math.round(this.play().played), visit: this.visits, port: port.def.id, kind, what, cash: price?.cash, permits: price?.permits || undefined, money: Math.round(port.money) })
    if (kind === 'buy') {
      this.mark('first upgrade')
      if (what === 'berth') this.mark('second berth')
      if (['shipyard', 'repair', 'navy', 'ferry'].includes(what)) this.mark('first yard')
      if (what === 'dredge' && port.def.rules?.depth === undefined) this.mark(`dredged ${port.levels.dredge}`)
      if (what === 'cars') this.mark('goods yard')
      const on = ['cars', 'medicine', 'electronics', 'luxury'].includes(what) ? 'goods' : ['shipyard', 'repair', 'navy', 'ferry', 'gang', 'tools'].includes(what) ? 'yards'
        : /^city|^(homes|gardens|lamps|market|cafes|promenade|jetty|landmarks|cats)$/.test(what) ? 'town' : 'chain'
      this.spent[on] += price?.cash ?? 0
    }
    if (kind === 'order') this.spent.ships += price?.cash ?? 0
  }

  // Follows the money: every sum a port takes in is put down to what brought it.
  game(game: Game): void {
    if (this.wrapped.has(game)) return
    this.wrapped.add(game)
    const earn = game.earn.bind(game)
    game.earn = (amount, port) => {
      this.by[this.from] += amount
      earn(amount, port)
    }
    const absence = game.absence.bind(game)
    game.absence = (seconds) => this.as('offline', () => absence(seconds))
    const commission = game.commission.bind(game)
    game.commission = (port, design) => {
      this.mark('first own ship')
      return commission(port, design)
    }
  }
  private as<T>(source: Source, act: () => T): T {
    const before = this.from
    this.from = source
    const result = act()
    this.from = before
    return result
  }
  terminal(terminal: Terminal): void {
    // The rules keep these to themselves, but they are called by name, so they can be listened to.
    const inside = terminal as unknown as { opening: boolean; paid: (task: { ship: { call: Call } }, ...rest: unknown[]) => void; release: (ship: { call: Call }) => void }
    const paid = inside.paid.bind(terminal)
    inside.paid = (task, ...rest) => {
      // While a port rehearses behind the sheet, before it opens, nobody is paid and nothing counts as reached.
      if (inside.opening) return paid(task, ...rest)
      const { own, contract } = task.ship.call
      this.as(own !== undefined ? 'fleet' : contract ? 'boxes' : 'spot', () => paid(task, ...rest))
      this.mark('first earnings')
    }
    const release = inside.release.bind(terminal)
    inside.release = (ship) => {
      if (inside.opening) return release(ship)
      const { call } = ship
      const { permits } = terminal.port
      this.as(call.own !== undefined ? 'fleet' : call.work ? 'yards' : call.urgent ? 'rush' : call.contract ? 'bonus' : 'spot', () => release(ship))
      this.mark('first ship')
      if (!call.work) this.mark(`first ${call.ship}`)
      if (terminal.port.permits > permits) this.mark('first permit')
    }
  }

  // A port the player is not at is paid by the average, whatever it is that brings it in.
  quiet(quiet: Quiet): void {
    const tick = quiet.tick.bind(quiet)
    quiet.tick = (dt) => this.as('unseen', () => tick(dt))
  }

  private hold(play: Play): Hold {
    const { port } = play.terminal
    if (port !== play.game.owned[0]) return 'elsewhere'
    const desk = new Reader(play, port, () => {})
    const advice = desk.advice()
    if (advice.kind === 'wait') return 'wait'
    if (advice.kind === 'fewer') return 'full'
    if (advice.kind === 'sign') {
      if (advice.line) return 'unattended'
      if (desk.signable.length) return 'line'
      const left = port.def.contracts.filter((c) => !port.contracts.includes(c.id)).map((c) => port.blocker(c.id))
      return left.includes('Needs dredging') ? (desk.short('dredge') as Hold | null) ?? 'draught' : left.length ? 'trust' : 'full'
    }
    if (advice.kind !== 'buy') return 'unattended'
    const next = desk.cheapest([advice.id])
    if (!next) return 'full'
    const why = desk.short(next)
    return why === null ? 'unattended' : (why as Hold)
  }

  second(play: Play): void {
    const second = Math.round(play.played)
    const [port] = play.game.owned
    const first = play.terminal.port === port ? play.terminal : null
    if (first) this.lost = Object.fromEntries(Object.entries(first.lost).map(([k, v]) => [k, Math.round(v)]))
    if (second % 60 === 0) {
      const hold = this.hold(play)
      this.holds[hold] = (this.holds[hold] ?? 0) + 1
      const { game } = play
      if (game.owned.length > 1) for (let n = 2; n <= game.owned.length; n++) this.mark(`port ${n}`)
      // A second line is counted as kept once the port has had two for half an hour on end, in good standing and clearing
      // money throughout. It is then put down to the moment that half hour began.
      for (const n of [2, 3, 5, 8, 13]) {
        const key = `${n} lines kept`
        if (port.contracts.length >= n && port.reliability >= 60 && port.rate > 0) {
          if (!this.steady[key]) this.seen.set(key, this.now)
          this.steady[key] = (this.steady[key] ?? 0) + 1
          if (this.steady[key] >= 30) this.milestones[key] ??= this.seen.get(key)!
        } else this.steady[key] = 0
      }
      const all = game.owned.reduce((sum, p) => sum + p.rate * 60, 0)
      for (const rate of [100, 300, 1000, 3000, 10000, 30000, 100000]) if (all >= rate) this.mark(`$${rate} a minute`)
    }
    if (second % this.every) return
    const { game } = play
    const rest = play.quiet.get(port)
    const r = (n: number) => Math.round(n * 100) / 100
    this.samples.push({
      ...this.now, ports: game.owned.length, cash: Math.round(port.money), permits: port.permits, company: Math.round(game.company),
      rate: r(port.rate * 60), allRate: r(game.owned.reduce((sum, p) => sum + p.rate * 60, 0)), payroll: r(game.payroll(port)), wage: r(game.wageLevel), trust: r(port.reliability), streak: port.streak,
      lines: port.contracts.length, load: r(first ? first.load : rest!.outlook.berths / port.quays.length), staff: port.machines,
      waiting: first ? first.waiting : rest!.waiting, earned: Math.round(game.ports.reduce((sum, p) => sum + p.stats.earned, 0)),
      onTime: port.stats.onTime, late: port.stats.late, diverted: port.stats.diverted, hold: this.holds,
      lost: { ...this.lost }, by: Object.fromEntries(Object.entries(this.by).map(([k, v]) => [k, Math.round(v)])) as Record<Source, number>,
      levels: Object.entries(port.levels).reduce((sum, [, n]) => sum + n, 0), boxes: port.stats.boxes,
      each: game.owned.map((one) => {
        const from = (this.since[one.def.id] ??= { played: play.played, elapsed: play.elapsed, earned: one.stats.earned })
        const steps = (list: { id: UpgradeId }[]) => list.reduce((sum, { id }) => sum + one.levels[id], 0)
        const { ships: _, ...count } = one.stats
        return {
          id: one.def.id, played: Math.round(play.played - from.played), elapsed: Math.round(play.elapsed - from.elapsed), able: Math.round(outlook(game, one).pays * 60), rate: Math.round(one.rate * 60),
          trust: Math.round(one.reliability), lines: one.contracts.length, quay: steps(UPGRADES), goods: steps(GOODS), town: steps(TOWN), money: Math.round(one.money), permits: one.permits,
          earned: Math.round(count.earned - from.earned), late: count.late, diverted: count.diverted, onTime: count.onTime,
        }
      }),
    })
    this.holds = {}
  }
}
export { COMPANY_SHARE }
