// A port nobody is looking at. Nothing in it moves, because there is nothing in it: no cranes, no lorries, no boxes, only numbers. What it
// earns is the long run of a port like it (`outlook.ts`), a second at a time. The user decided this, so that fifty ports cost what one does.
//
// The few ships that no average has in it have an account each (`Port.accounts`): how far the work on her is, and what she is owed. They are worked
// at the pace of the same averages, and paid for as it goes on.
//
// Two things let the player walk back in, and neither has anything to do with money. For one round of its ships after it is left, a port
// remembers the others as well (`Log`): who lies where, how far she is, and when each line's next is due. So whoever comes straight back finds
// the same ships further on. After that the list is thrown away, and the port opens on one of a few likely pictures (`picture`), worked out
// from the same outlook.
import { hash } from '../kit'
import { MAX_QUEUE, WORKS, type Account, type Contract, type Game, type Job, type Port, type Works } from './game'
import { outlook, timeHere, type Outlook } from './outlook'
import { seeded } from './random'
import type { Call } from './ship'

// A ship at a berth as the port opens, and how much of what she came for is done.
export interface Moored {
  berth: number
  call: Call
  done: number
  // Earned already, and paid if she leaves in time (`Ship.held`).
  held?: number
}
// Everything a port needs to know to open in the middle of things.
export interface Scene {
  ships: Moored[]
  queue: Call[]
  // When each line's next ship is due, on the game's clock.
  due: [line: string, at: number][]
  imports: number
  exports: number
}

// Ordinary ships, remembered for whoever comes straight back. What they bring is in the averages, so nothing here is ever paid for.
interface Log {
  ships: Moored[]
  queue: Call[]
  due: Map<string, number>
  until: number
}

// Seconds between two looks at a port, and between two reckonings of what it is good for.
const BEAT = 1
const RECKON = 60
// How many likely pictures a port has.
export const PICTURES = 4
// How long the ships that were there are remembered: a round of them, between these.
const ROUND = { least: 180, most: 900 }

export class Quiet {
  private view: Outlook
  private reckoned: number
  private log: Log | null = null
  // Imports in the yard. Only where the gate cannot keep up do they matter: they pile up until there is no room to land any more.
  private stock: number
  private owing = 0
  // A permit has been earned.
  onPermit: () => void = () => {}

  // `left` is how things stood when the player went away. Without it nobody has been here since the game was opened.
  constructor(private game: Game, readonly port: Port, left?: Scene) {
    // A port that has never been opened has nobody at their posts yet.
    port.settle()
    this.stock = port.yardImports
    this.view = outlook(game, port, this.stock)
    // Not every port in the same breath.
    this.reckoned = game.time - (hash(port.def.id) % RECKON)
    if (left) this.note(left)
    // A rush job the game was closed on starts over, with her whole time to run.
    if (port.urgent && !port.accounts.some(({ call }) => call.urgent)) this.enqueue({ ...port.urgent, arrivedAt: game.time })
  }

  get outlook(): Outlook {
    return this.view
  }

  // Ships offshore, for the flag on the port's button. Without the list only the averages know how many of the ordinary ones there are.
  get waiting(): number {
    return this.offshore.length + (this.log ? 0 : Math.round(this.view.queue))
  }
  // Those that are known one by one, in the order in which they get a berth.
  private get offshore(): Call[] {
    return inTurn([...this.port.accounts.filter(({ berth }) => berth === null).map(({ call }) => call), ...(this.log?.queue ?? [])])
  }

  // Seconds a ship is alongside, coming and going counted in.
  private stay(call: Call): number {
    if (call.work) return this.view.moor + call.work.need / Math.max(1e-6, this.view.yards.find(({ works }) => works === call.work!.yard)?.speed ?? 1)
    return this.view.moor + (call.unload + call.load) * this.view.each[call.cargo]
  }

  private note({ ships, queue, due }: Scene): void {
    const { game, port, view } = this
    port.accounts = accountsOf(ships, queue)
    for (const ship of port.accounts) if (ship.berth === null) ship.wait = this.wait(ship.call)
    const round = Math.max(0, ...view.trips.map(({ stay }) => stay)) + view.queue * view.turn
    this.log = {
      ships: ships.filter(({ call, held }) => !alone(call, held)).map((ship) => ({ ...ship })), queue: queue.filter((call) => !alone(call)),
      due: new Map(due), until: game.time + Math.min(ROUND.most, Math.max(ROUND.least, round)),
    }
  }

  // One more ship for a port that is out of sight.
  enqueue(call: Call): void {
    this.port.accounts.push({ call, berth: null, wait: this.wait(call), done: 0, held: 0 })
  }

  // How much longer a ship waits for a berth that nobody will see come free. With the same wait for everybody all of them would be late at
  // one port and none at the next.
  private wait(call: Call): number {
    const { game, port, view } = this
    const stay = this.stay(call)
    return Math.max(0, call.arrivedAt + timeHere(view, stay, seeded(hash(`${port.def.id} ${call.name} ${call.arrivedAt}`))) - stay - game.time)
  }

  tick(dt: number): void {
    this.owing += dt
    if (this.owing < BEAT) return
    this.beat(this.owing)
    this.owing = 0
  }

  private beat(dt: number): void {
    const { game, port } = this
    if (game.time - this.reckoned >= RECKON) {
      this.view = outlook(game, port, this.stock)
      this.reckoned = game.time
    }
    port.trade.clock += dt
    if (port.payable(dt)) game.payday(port)
    // Ships kept waiting while a rush job is in are given the time back, as in sight.
    if (port.urgent) for (const call of this.offshore) if (!call.urgent) call.arrivedAt += dt
    // A strike or a storm that the player left behind stops the work here too.
    if (game.time < port.holdUntil) return
    const { view } = this
    const { carry } = port
    this.stock = view.piling > 0 ? Math.min(view.space, this.stock + view.piling * dt) : view.imports
    port.yardImports = Math.round(this.stock)
    game.earn(view.pays * dt, port)
    carry.boxes += view.boxes * dt
    const boxes = Math.floor(carry.boxes)
    carry.boxes -= boxes
    port.stats.boxes += boxes
    for (const kind of ['prompt', 'late', 'diverted'] as const) {
      for (carry[kind] += view[kind] * dt; carry[kind] >= 1; carry[kind]--) this.judged(kind)
    }
    this.build(dt)
    this.settle(dt)
    if (this.log) this.follow(this.log, dt)
    this.allot()
  }

  private judged(kind: 'prompt' | 'late' | 'diverted'): void {
    const { port } = this
    if (kind === 'diverted') return port.turnAway()
    port.stats.ships++
    if (port.judge(kind === 'prompt', this.game.time).permit) this.onPermit()
  }

  // Ships being built for the player are worked on whether or not anyone looks.
  private build(dt: number): void {
    for (const { berth, speed } of this.view.yards) {
      const keel = this.port.keels[berth]
      if (!keel) continue
      keel.done += speed * dt
      if (keel.done < this.game.shipWork(keel.design)) continue
      delete this.port.keels[berth]
      this.game.commission(this.port, keel.design)
    }
  }

  // The ships with an account of their own come and go one by one.
  private settle(dt: number): void {
    const { game, port } = this
    const { accounts } = port
    for (let k = accounts.length - 1; k >= 0; k--) {
      const ship = accounts[k]
      if (ship.berth === null) {
        ship.wait = Math.max(0, ship.wait - dt)
        continue
      }
      const before = ship.done
      this.work(ship, dt)
      this.freight(ship.call, before, ship.done)
      if (ship.done < 1) continue
      accounts.splice(k, 1)
      this.leave(ship.call, ship.held)
    }
    for (const vessel of game.fleet) if (vessel.at === port.def.id && !vessel.calling && game.time >= vessel.due) this.enqueue(game.hail(vessel, port))
  }

  // So many seconds more of work on a ship, at the pace the port has now.
  private work(ship: Pick<Moored, 'call' | 'done'>, dt: number): void {
    ship.done += dt / this.stay(ship.call)
    if (ship.done > 1 - 1e-9) ship.done = 1
  }

  // The ordinary ships that were here when the player left, and those of their lines that have come since.
  private follow(log: Log, dt: number): void {
    const { game, port } = this
    if (game.time >= log.until) {
      this.log = null
      return
    }
    for (const [id, at] of log.due) {
      if (game.time < at) continue
      const line = port.contract(id)
      log.due.set(id, game.time + port.every(line))
      if (this.waiting < MAX_QUEUE) log.queue.push(callOf(line, game.time))
    }
    for (const ship of log.ships) this.work(ship, dt)
    log.ships = log.ships.filter(({ done }) => done < 1)
  }

  // Berths that are free go to those who wait, in their turn. Once nobody remembers who lies where, one comes free for a ship when her wait is over.
  private allot(): void {
    const { log, port } = this
    for (const call of this.offshore) {
      const ship = port.accounts.find((one) => one.call === call)
      if (ship?.wait && !log && !call.urgent) continue
      const berth = this.room(call)
      if (berth === undefined) continue
      if (ship) ship.berth = berth
      else {
        log!.queue.splice(log!.queue.indexOf(call), 1)
        log!.ships.push({ berth, call, done: 0 })
      }
    }
  }

  private room(call: Call): number | undefined {
    const { log, port } = this
    const home = port.home(call.contract)
    const open = call.work ? port.works.filter((berth) => port.yards[berth] === call.work!.yard) : home !== null ? [home] : port.quays
    return open.find((berth) => (call.work || port.cranes[berth] > 0) && ![...port.accounts, ...(log?.ships ?? [])].some((ship) => ship.berth === berth))
  }

  // Lines and yards are paid for by the average. A rush job and the ships that pay by the box are paid for here:
  // the last two for their boxes as the work goes on, and all of them for what they bring as they leave. Only whole boxes count, the same that
  // she has had handled when a port opens on her (`Ship.moor`).
  private freight(call: Call, before: number, done: number): void {
    const all = call.unload + call.load
    const boxes = Math.round(done * all) - Math.round(before * all)
    if (!boxes || !byTheBox(call)) return
    this.game.earnBy(call, boxes * call.fee * this.port.rateFor(call.cargo) * this.port.worth, this.port, boxes)
  }
  private leave(call: Call, held = 0): void {
    const { game, port } = this
    const onTime = game.time - call.arrivedAt <= call.window
    if (onTime && held) game.earnBy(call, Math.round(held), port)
    // The averages have the lines' ships and the yards' in them already.
    if (call.contract || call.work) return
    const vessel = call.own === undefined ? undefined : game.fleet.find(({ id }) => id === call.own)
    if (call.urgent) game.settleUp(port, call, onTime)
    else if (vessel) game.putToSea(vessel, port, game.capacity(vessel))
    else if (onTime) game.earn(port.reward(call.bonus, (game.time - call.arrivedAt) / call.window).sum, port)
    else if (port.fineFor(call.bonus)) game.earn(-port.fineFor(call.bonus), port)
    this.judged(onTime ? 'prompt' : 'late')
  }

  // How the port looks as the player walks in. `visit` picks among its likely pictures, so that it is not the same one every time.
  scene(visit: number): Scene {
    const { port } = this
    // The part of a second since the last look counts too, or every visit would cost the port some of its time.
    if (this.owing) this.beat(this.owing)
    this.owing = 0
    const { log, view } = this
    const scene: Scene = log
      ? { ships: log.ships.map((ship) => ({ ...ship })), queue: [], due: [...log.due], imports: port.yardImports, exports: port.stats.boxes ? view.exports : port.yardExports }
      : this.picture(visit)
    const alongside = port.accounts.flatMap(({ berth, call, done, held }) => (berth === null ? [] : [{ berth, call, done, held }]))
    // The averages know what is kept ready for the lines and for the player's own ships. What a ship off the timetable has still to take on is
    // ready as well, or she would sail without it.
    const extra = alongside.filter(({ call }) => !call.contract && call.own === undefined)
      .reduce((sum, { call: { unload, load }, done }) => sum + Math.min(load, Math.round((1 - done) * (unload + load))), 0)
    return {
      ...scene,
      exports: scene.exports + extra,
      ships: [...scene.ships, ...alongside],
      queue: inTurn([...scene.queue, ...this.offshore]),
    }
  }

  // One of the likely looks of a port like this one: as many ships as there usually are, of the lines that are usually in, each somewhere
  // in the middle of her stay. Between them the pictures cover the quieter and the busier moments as often as they come up. The same port with
  // the same upgrades always has the same few; anything bought changes them. A berth where a ship with an account of her own lies is not free for them.
  picture(visit: number): Scene {
    const { game, port, view } = this
    const which = ((visit % PICTURES) + PICTURES) % PICTURES
    const roll = seeded(hash(`${port.def.id} ${which} ${JSON.stringify([port.levels, port.contracts, port.sailings, port.homes, port.yards])}`))
    const scene: Scene = { ships: [], queue: [], due: [], imports: 0, exports: 0 }
    // A port where nothing has ever happened opens empty.
    if (!port.stats.boxes) return { ...scene, imports: port.yardImports, exports: port.yardExports }
    Object.assign(scene, { imports: Math.round(this.stock), exports: view.exports })
    let here = 0
    for (let share = (which + roll()) / PICTURES; here < view.crowd.length - 1 && (share -= view.crowd[here]) > 0;) here++
    const berths = port.quays.filter((berth) => port.cranes[berth] > 0 && !port.accounts.some((ship) => ship.berth === berth))
    // Every line is in port as large a share of the time as her stay is of the time between her ships, and has rarely two there at once.
    const seen = new Map<Contract, number>()
    const draw = (weigh: (trip: (typeof view.trips)[number]) => number): (typeof view.trips)[number] | null => {
      const odds = view.trips.map((trip) => weigh(trip) * 0.1 ** (seen.get(trip.line) ?? 0))
      let left = roll() * odds.reduce((sum, odd) => sum + odd, 0)
      const trip = view.trips[odds.findIndex((odd) => (left -= odd) < 0)] ?? null
      if (trip) seen.set(trip.line, (seen.get(trip.line) ?? 0) + 1)
      return trip
    }
    const { queue, turn } = view
    const free = [...berths].sort(() => roll() - 0.5)
    for (let n = 0; n < Math.min(here, berths.length); n++) {
      const trip = draw(({ line, often, stay }) => (port.home(line.id) === null || free.includes(port.home(line.id)!) ? often * stay : 0))
      if (!trip) break
      const home = port.home(trip.line.id)
      const berth = home ?? free.find((one) => !port.contracts.some((id) => port.home(id) === one)) ?? free[0]
      free.splice(free.indexOf(berth), 1)
      const done = 0.05 + 0.85 * roll()
      scene.ships.push({ berth, done, call: callOf(trip.line, game.time - done * trip.stay - (queue > 0.5 ? roll() * 2 * queue * turn : 0), roll) })
    }
    const outside = here - berths.length
    for (let n = 0; n < outside; n++) {
      const trip = draw(({ often }) => often)
      // Whoever is at the head of the queue has waited longest.
      if (trip) scene.queue.push(callOf(trip.line, game.time - (outside - n - roll()) * turn, roll))
    }
    for (const { line } of view.trips) {
      const last = [...scene.ships.map(({ call }) => call), ...scene.queue].filter(({ contract }) => contract === line.id).at(-1)
      const every = port.every(line)
      scene.due.push([line.id, last ? Math.max(game.time + 5, last.arrivedAt + every) : game.time + 5 + roll() * every])
    }
    for (const { berth, works, taken } of view.yards) {
      // A hull for the player lies on the slip as far as she has got, whatever is likely.
      if (port.keels[berth] || roll() >= taken) continue
      const def = WORKS[works]
      const job = def.every ? def.jobs[Math.floor(roll() * def.jobs.length)] : port.jobAt(berth)
      const done = 0.05 + 0.85 * roll()
      const call = workCall(works, job, port.gangs[berth], !def.every, def.names[Math.floor(roll() * def.names.length)], game.time)
      scene.ships.push({ berth, done, call: { ...call, arrivedAt: game.time - done * this.stay(call) } })
    }
    return scene
  }
}

// One of the player's own ships, or one off the timetable. No average has their boxes in it, so each is paid for once, by whoever has her then.
export const byTheBox = (call: Call): boolean => !call.contract && !call.work && !call.urgent

// Whether a ship has an account of her own. What is `held` is owed to her whatever ship she is.
const alone = (call: Call, held = 0): boolean => held > 0 || !(call.contract || call.work)
export function accountsOf(ships: Moored[], queue: Call[]): Account[] {
  return [
    ...ships.filter(({ call, held }) => alone(call, held)).map(({ call, berth, done, held = 0 }) => ({ call, berth, wait: 0, done, held })),
    ...queue.filter((call) => alone(call)).map((call) => ({ call, berth: null, wait: 0, done: 0, held: 0 })),
  ]
}
// Those who wait for a berth, as they get one: a rush job first, and then whoever came first.
const inTurn = (queue: Call[]): Call[] => queue.sort((a, b) => Number(!a.urgent) - Number(!b.urgent) || a.arrivedAt - b.arrivedAt)

// A line's ship, come in at `arrivedAt`.
export function callOf(line: Contract, arrivedAt: number, roll: () => number = () => 0): Call {
  return {
    name: line.ships[Math.floor(roll() * line.ships.length)], ship: line.ship, hull: line.hull, unload: line.unload, load: line.load,
    fee: line.fee, bonus: line.bonus, window: line.window, arrivedAt, contract: line.id, cargo: line.cargo ?? 'goods',
  }
}

// A call at a yard for work: the vessel, what the work pays, and a deadline to turn her round by.
export function workCall(works: Works, job: Job, gangs: number, built: boolean, name: string, arrivedAt: number): Call {
  const def = WORKS[works]
  return {
    name, ship: 'feeder', hull: job.hull, unload: 0, load: 0, fee: job.fee, bonus: job.bonus,
    window: Math.round((job.work / (def.booked ? 1 : gangs)) * def.slack + def.transit),
    arrivedAt, contract: null, cargo: 'goods', work: { yard: works, vessel: job.vessel, need: job.work, built },
  }
}
