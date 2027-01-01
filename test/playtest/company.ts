// A company with several developed ports and ships of its own, set up by hand: the made-up players take half a day to their second port and never
// have ships at two. And an account of every ship that is settled one by one: how long she was in port, in sight and out of it, and what she was paid.
import type { Game, Port, UpgradeId, Vessel } from '../../src/sim/game'
import type { Call } from '../../src/sim/ship'
import type { Play } from '../harness'

export interface Company {
  ports: string[]
  // Where the player is to begin with, and after how many seconds they go on to the next port. Nought: they stay.
  start: string; rounds: number
  load: 'room' | 'crowded'
  // Ships of its own for each port, trading with the next.
  fleet: number
  // Seconds between two ships off the timetable, and between two strikes, at each port. Nought: none.
  strays: number; strikes: number
}
// As long as the game's own.
const STRIKE = 90
const LEVELS: Partial<Record<UpgradeId, number>> = {
  berth: 2, dredge: 2, crane: 6, craneSpeed: 8, carrier: 14, carrierSpeed: 8, yardBlock: 6, stackHeight: 3, yardCrane: 8, gate: 4, truckSpeed: 4, tug: 2, cars: 3, medicine: 1,
}

export function company(game: Game, { ports, start, load, fleet }: Company): void {
  for (const port of game.ports) port.owned = ports.includes(port.def.id)
  const own = ports.map((id) => game.ports.find(({ def }) => def.id === id)!)
  game.active = game.ports.findIndex(({ def }) => def.id === start)
  for (const port of own) {
    for (const [id, level] of Object.entries(LEVELS) as [UpgradeId, number][]) port.levels[id] = Math.min(level, port.maxLevel(id))
    port.reliability = 90
    port.money = 1e6
    port.settle()
    const open = port.def.contracts.filter(({ id }) => port.blocker(id) === null).map(({ id }) => id)
    port.contracts = open.slice(0, load === 'room' ? 3 : 7)
    // Fruit: what it pays waits until the ship leaves in time.
    Object.assign(port.trade, { owned: ['peaches'], in: ['peaches'] })
    port.stats.boxes = 1000
  }
  for (const [k, port] of own.entries()) for (let n = 0; n < fleet; n++) {
    const ship = game.commission(port, { name: `${port.def.id} ${n}`, hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' })
    game.setTrade(ship.id, port.def.id, own[(k + 1) % own.length].def.id)
    ship.due = game.time + 60 * n + 15 * k
  }
}

// One kind of ship at one port: those that have left, their seconds in port and how many were late, boxes brought and paid for, and dollars. `leapt`
// are boxes paid for more than `LEAP` at once, which no crane could have moved in the second between two looks.
interface Tally { ships: number; seconds: number; late: number; boxes: number; done: number; leapt: number; paid: number; held: number }
const LEAP = 6
const nought = (): Tally => ({ ships: 0, seconds: 0, late: 0, boxes: 0, done: 0, leapt: 0, paid: 0, held: 0 })
type Kind = 'own' | 'stray' | 'line'

export class Singles {
  private at: Record<string, Record<Kind, Tally>> = {}
  // Since when each is in port.
  private since = new Map<string, number>()
  private count = 0
  private began = 0

  constructor(private play: Play, private plan: Company) {
    const { game, options } = play
    this.begin()
    const { hail, putToSea, earnBy } = game
    game.hail = (vessel, port) => {
      this.arrive(this.name(vessel))
      return hail.call(game, vessel, port)
    }
    game.putToSea = (vessel, port, aboard) => {
      const [name, { handled, aboard: had }] = [this.name(vessel), vessel]
      const tally = this.tally('own', port)
      tally.boxes += had + aboard
      tally.done += handled
      this.depart(name, tally)
      return putToSea.call(game, vessel, port, aboard)
    }
    game.earnBy = (call, amount, port, boxes = 0) => {
      const tally = this.tally(call.own !== undefined ? 'own' : call.contract ? 'line' : 'stray', port)
      tally.paid += amount
      if (!boxes) tally.held += amount
      if (call.own === undefined) tally.done += boxes
      // A crane in sight sets down a handful at the most.
      if (boxes > LEAP) tally.leapt += boxes
      earnBy.call(game, call, amount, port, boxes)
    }
    // Called by name, so they can be listened to, as `Record_` does.
    const { opened, rested } = options
    options.opened = (terminal, at) => {
      opened?.(terminal, at)
      const inside = terminal as unknown as { release: (ship: { call: Call }) => void }
      const release = inside.release.bind(terminal)
      inside.release = (ship) => {
        this.leave(ship.call, terminal.port)
        release(ship)
      }
    }
    options.rested = (quiet, at) => {
      rested?.(quiet, at)
      const inside = quiet as unknown as { leave: (call: Call, held?: number) => void }
      const leave = inside.leave.bind(quiet)
      inside.leave = (call, held) => {
        this.leave(call, quiet.port)
        leave(call, held)
      }
    }
    options.opened(play.terminal, play)
    for (const quiet of play.quiet.values()) options.rested(quiet, play)
  }

  private name = (vessel: Vessel) => `own ${vessel.id}`
  private tally = (kind: Kind, port: Port) => (this.at[port.def.id] ??= { own: nought(), stray: nought(), line: nought() })[kind]
  private arrive(name: string): void {
    if (!this.since.has(name)) this.since.set(name, this.play.game.time)
  }
  private depart(name: string, tally: Tally): void {
    tally.ships++
    tally.seconds += this.play.game.time - (this.since.get(name) ?? this.began)
    this.since.delete(name)
  }
  private leave(call: Call, port: Port): void {
    const late = this.play.game.time - call.arrivedAt > call.window ? 1 : 0
    if (call.own !== undefined) this.tally('own', port).late += late
    if (call.own !== undefined || call.contract || call.work || call.urgent) return
    const tally = this.tally('stray', port)
    tally.late += late
    tally.boxes += 40
    this.depart(call.name, tally)
  }

  begin(): void {
    this.at = {}
    this.began = this.play.game.time
  }

  second = (): void => {
    const { play, plan } = this
    const { game } = play
    for (const [k, port] of game.owned.entries()) {
      // Not everywhere in the same second.
      const now = play.played + 47 * k
      if (plan.strays && now % plan.strays === 0) {
        const call: Call = {
          name: `STRAY ${this.count++}`, ship: 'feeder', hull: '#aa3366', unload: 24, load: 16, fee: 28, bonus: 2000, window: 360, arrivedAt: game.time, contract: null, cargo: 'goods',
        }
        this.arrive(call.name)
        if (port === play.terminal.port) play.terminal.enqueue(call)
        else play.quiet.get(port)!.enqueue(call)
      }
      if (plan.strikes && now % plan.strikes === 0) port.holdUntil = game.time + STRIKE
    }
    if (plan.rounds && play.played % plan.rounds === 0) play.travel(game.owned[(game.owned.indexOf(game.port) + 1) % game.owned.length])
  }

  said = () => ({ ports: this.at, earned: Object.fromEntries(this.play.game.owned.map(({ def, stats }) => [def.id, stats.earned])), waiting: this.since.size })
}
