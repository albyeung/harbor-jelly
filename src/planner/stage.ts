// The port in the strip, acted out. `sim/port.ts` says what is so: which ships are on their way, waiting and alongside, how much is still in each, and how much lies in the port. This sees to it
// that the ships, cranes, tractors, lorries and trains are seen to do it. It runs in steps of its own beside the port and may be some seconds behind it, and nothing it does ever goes back to the port:
// what is seen is what the numbers say, never the other way about. The port works a ship quicker than cranes could. So while nobody wants her berth she stays until the cranes are done with her
// (`LINGER`), and what is paid for her is shown when the port has it. Where the machines cannot keep up, a unit here and there comes or goes unseen.
import * as THREE from 'three/webgpu'
import { BLOCK, BOX, QUAY_TOP, TERMINAL_X1, bar, chip, cyl, fuse, rand, strand, stretch } from '../kit'
import { CARGO_FROM, LIQUID, cargoMesh } from '../models/cargo'
import { LOADING, LOTS, RAIL, TANKS, TRAINS, TUNNEL, WAGON, YARD_PART, GATE, loco, lotBack, wagon } from '../models/parts'
import { Smoke } from '../models/smoke'
import { barrier, booth } from '../models/vehicles'
import { GOODS } from '../sim/balance/goods'
import { QUAY, TUGS } from '../sim/balance/parts'
import { BoxPool } from '../sim/boxes'
import type { Company } from '../sim/company'
import { Crane } from '../sim/crane'
import { Gantry } from '../sim/gantry'
import { APRON_Z, BAY_Z, BERTH_X, GATE_STOP_X, GATE_X, GROUND_Y, LANE_EAST, LANE_WEST, LANE_Z, TOWN_IN_Z, TRUCK_SPAWN_X, TUG_QUAY, deckOf } from '../sim/layout'
import { ROLL } from '../sim/motion'
import { HOUR, berthsOf, kindOf, type Call, type Fate } from '../sim/port'
import { Tug, type Station } from '../sim/tug'
import { BAY_PITCH, Carrier, Truck, Vehicle, overlapping, type Spot } from '../sim/vehicles'
import { blockCenter } from '../sim/yard'
import { C } from '../style'
import type { Water } from '../water'
import { Grounds } from './grounds'
import { LOT_IDS, Stacks, lotOf, tiersOf, type Slot } from './stacks'
import { Trader } from './trader'
import { shipName } from './words'

const STEP = 1 / 30
const CRANE_COLORS = [C.signalRed, C.signalBlue, C.signalYellow, C.teal]
const SPREAD = [[0], [-0.62, 0.62], [-1.05, 0, 1.05]] // Where the cranes of a berth stand, by how many there are.
const CRANE_REACH = 0.34
const BOOTH = { z: -0.905, pitch: 0.125, stop: 0.15 }
const ANCHOR = { x: -14.7, gap: 0.35 } // Where the first ship that waits lies, and the room between two.
const TALLER = [0, 0.05, 0.13] // How much taller the quay cranes stand for bigger ships.
const LINGER = 150 // Seconds a ship may stay after the port has let her go, as long as nobody waits for her berth.
const HASTE = 8 // Seconds she waits for the last lifts over her when somebody does.
const LAID = 16 // Hulls that are kept for the ships to come.
const AHEAD = 60 // Seconds before a ship is due from which she is about.
const CYCLE = 15 // Seconds one lift takes a crane at the plainest speed.
const HOOK = [1, 2, 3] // Units in one lift, by the size of the ship.
const least = (a: number, b: number) => Math.min(a, b)

// A car, or anything else that comes ashore on its own wheels: a vehicle that is nothing but what it carries.
class Roller extends Vehicle {
  constructor(readonly slot: Slot, readonly inbound: boolean, readonly ship: Trader) { super(new THREE.Group()) }
  override mount(mesh: THREE.Mesh): void {
    this.group.add(mesh)
    mesh.position.set(0, BOX.h / 2, 0)
    mesh.quaternion.identity()
    this.cargo.push(mesh)
  }
  override deckWorld(): THREE.Vector3 { return this.group.localToWorld(new THREE.Vector3(0, BOX.h / 2, 0)) }
  // From 0 to 1 along the ramp, or below nothing on the road.
  climb = -1
  state: 'ramp' | 'drive' | 'lift' | 'done' = 'ramp'
  roll(dt: number): boolean { return this.drive(dt) }
}
interface Job { slot: Slot; good: number; count: number; ship: Trader }
interface Wagon { group: THREE.Group; load: THREE.Object3D | null; good: number }

export class Stage {
  readonly group = new THREE.Group() // The machines, drawn all together.
  readonly fleet = new THREE.Group()
  readonly roadside = new THREE.ClippingGroup()
  readonly grounds = new Grounds()
  readonly stacks = new Stacks()
  readonly smoke = new Smoke()
  readonly ships: Trader[] = []
  // Told as a ship lets go of the quay, or sails by.
  onPaid: (ship: Trader, paid: number, fate: Fate) => void = () => {}
  private readonly water: Water
  private readonly pool = new BoxPool()
  private readonly chance = rand(20260101)
  private readonly cranes: Crane<Trader>[] = []
  private readonly gantries = new Map<number, Gantry>()
  private readonly carriers: Carrier[] = []
  private readonly jobs = new Map<Carrier, Job>()
  private readonly trucks: Truck[] = []
  private readonly rollers: Roller[] = []
  private readonly onRoad: Vehicle[] = []
  private readonly claims = new Map<Vehicle, Spot[]>()
  private readonly resting = new Set<Carrier>()
  private readonly tugs: Tug[] = []
  private readonly booths: THREE.Group[] = []
  private readonly barriers: { arm: THREE.Object3D; x: number; z: number }[] = []
  private readonly arms: { group: THREE.Group; pipes: THREE.Mesh[]; out: number; liquid: string }[] = []
  private train: { group: THREE.Group; wagons: Wagon[]; x: number; way: 'away' | 'in' | 'stand' | 'out'; clock: number; turn: number; late: boolean } | null = null
  private calls = new Map<number, Call>()
  private of: Company | null = null
  private points: number[] = []
  private pace = 5
  private since = 0 // Seconds since the port's last step.
  private owed = 0
  private clock = 0
  private fresh = true
  private puff = 0
  private nextLorry = 2
  private serial = 0
  private rollAt = 0
  private mendAt = 0
  private wanted = new Map<number, number>() // Units of each good that ought to lie on the ground.
  private liquids: [number, number][] = []
  private full = 0

  // Pairs of vehicles standing on the same ground right now. There should never be any.
  get overlaps(): number { return overlapping(this.onRoad) }

  constructor(water: Water) {
    this.water = water
    this.roadside.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), BLOCK.x1)]
    this.group.add(this.stacks.mesh, this.grounds.levels, this.roadside)
    for (const [x, z, side, lane] of [[TERMINAL_X1 - 0.02, BAY_Z - 0.068, 1, BAY_Z], [TERMINAL_X1, LANE_EAST + 0.063, -1, LANE_EAST]]) {
      const gate = barrier()
      gate.position.set(x, GROUND_Y, z)
      gate.scale.z = side
      this.group.add(gate)
      this.barriers.push({ arm: gate.getObjectByName('arm')!, x, z: lane })
    }
  }

  // ---------------------------------------------------------------- what the port says

  // Everything where it is, without going there: after hours that went by at once.
  jump(): void { this.fresh = true }
  // Everything put in order from the numbers alone, after something went wrong here.
  again(): void {
    this.jump()
    if (this.of) this.show(this.of)
  }

  // Once for each step of the port.
  show(c: Company): void {
    const { port } = c, first = this.of !== c
    this.of = c
    this.pace = c.pace
    this.since = 0
    const points = port.turn ? port.plan.points.map((own, part) => Math.max(own, port.turn!.points[part])) : port.plan.points
    if (first || points.some((n, part) => n !== this.points[part])) this.fit(points.slice(), c.size)
    this.survey(c)
    if (this.fresh) this.settle(c)
    this.calls = new Map([...port.berth, ...port.queue, ...port.sheet].map((call) => [call.id, call]))
    for (const call of port.berth) this.hail(c, call)
    port.queue.forEach((call) => this.hail(c, call))
    for (const call of port.sheet) if ((call.at - port.t) * this.pace < AHEAD) this.hail(c, call)
    for (const ship of this.ships) if (ship.leaving < 0 && ship.way !== 'go' && !this.calls.has(ship.id)) ship.leaving = 0
    this.anchor()
    this.fresh = false
  }
  // A ship has gone: her last goods go aboard and she casts off. One that was turned away sails by.
  leave(id: number, fate: Fate, paid: number): void {
    const ship = this.ships.find((one) => one.id === id)
    if (!ship || this.fresh) return
    ship.leaving = 0
    if (fate === 'gone' && ship.way === 'wait') ship.turn('go')
    this.onPaid(ship, paid, fate)
  }
  // Somebody wants her berth, or she has been here for as long as may be.
  private pressed(ship: Trader): boolean { return ship.leaving > LINGER || this.ships.some((other) => other.berth < 0 && other.leaving < 0 && this.of!.port.berth.some(({ id }) => id === other.id)) }

  private size(c: Company): number { return c.size >= 1 ? 2 : c.size >= 0.5 ? 1 : 0 }
  private hail(c: Company, call: Call): void {
    let ship = this.ships.find((one) => one.id === call.id)
    if (!ship) {
      const alike = c.port.plan.lines.filter((line) => kindOf(line) === call.kind)
      ship = this.hull(call.id, call.kind, this.size(c), call.in >= 0 ? call.in : call.out, Math.max(0, alike.findIndex((line) => line[0] === call.in && line[1] === call.out)))
      ship.takes = call.out
      ship.brings = call.in
      this.ships.push(ship)
      this.fleet.add(ship.group)
      this.stow(ship, call)
      if (c.port.berth.includes(call) && this.fresh) {
        ship.berth = this.free()
        if (ship.berth >= 0) ship.put('work', BERTH_X[ship.berth])
      } else if (this.fresh && c.port.queue.includes(call)) ship.x = ANCHOR.x
    }
    if (c.port.berth.includes(call) && ship.berth < 0) ship.berth = this.free()
    if (ship.berth >= 0 && ship.way === 'wait') ship.turn('come')
  }
  // A hull that has done with one ship goes out as the next of its kind.
  private readonly laid: Trader[] = []
  private hull(id: number, kind: number, size: number, look: number, line: number): Trader {
    const form = Trader.form(kind, size, look, line), k = this.laid.findIndex((one) => one.form === form), name = shipName(id).toUpperCase()
    if (k < 0) return new Trader(id, kind, size, look, line, name, this.water)
    const [ship] = this.laid.splice(k, 1)
    ship.rename(id, name)
    return ship
  }
  private layUp(ship: Trader): void {
    ship.group.removeFromParent()
    this.laid.push(ship)
    if (this.laid.length > LAID) this.laid.shift()!.dispose()
  }
  // What she carries as the port has it now, put there at once.
  private stow(ship: Trader, call: Call): void {
    const landing = call.left > 1e-9 || call.out < 0
    ship.fill = landing ? call.left / call.big : 1 - call.load / call.big
    ship.onto = !landing
    if (ship.room) ship.lade(landing ? call.in : call.out, Math.round(ship.fill * ship.room))
    else ship.good = landing ? call.in : call.out
  }
  private free(): number {
    const many = berthsOf(this.points[QUAY])
    for (let k = 0; k < many; k++) if (!this.ships.some((ship) => ship.berth === k && ship.way !== 'go')) return k
    return -1
  }
  // Ships that wait lie one behind another, in the order they came.
  private anchor(): void {
    let x = ANCHOR.x
    for (const ship of this.ships.filter(({ way }) => way === 'wait').sort((a, b) => b.x - a.x || a.id - b.id)) {
      ship.anchor = x - Math.max(0, ship.length / 2 - 0.9)
      if (this.fresh) ship.x = Math.max(ship.x, ship.anchor)
      x = ship.anchor - ship.length / 2 - ANCHOR.gap - 0.9
    }
  }

  // How much of everything ought to lie here, in units and by what the ground holds.
  private survey(c: Company): void {
    const { port } = c, here = (good: number) => port.wait[good] + port.free[good] + port.ready[good]
    this.wanted.clear()
    const share = (part: number, goods: number[]) => {
      const weight = goods.map((good) => here(good) * Math.max(0.05, GOODS[good].need[part]) * HOUR / GOODS[good].stay), sum = weight.reduce((a, b) => a + b, 0)
      return sum > 1e-9 ? goods.map((good, k): [number, number] => [good, weight[k] / sum]).filter(([, part]) => part > 0) : []
    }
    for (const lot of LOT_IDS) {
      const { part } = LOTS[lot], goods = GOODS.map((_, good) => good).filter((good) => lotOf(good) === lot && here(good) > 1e-6)
      const places = this.stacks.size(lot) * 0.94, full = least(1, lot === 'vault' ? goods.reduce((sum, good) => sum + here(good), 0) / Math.max(0.5, c.holds(4)) / 1.5 : port.meter[part])
      for (const [good, part] of share(lot === 'vault' ? 6 : LOTS[lot].part, goods)) this.wanted.set(good, Math.max(1, Math.round(places * full * part * (1 + (tiersOf(good, lot) - 1) * 0.75))))
    }
    this.full = least(1, port.meter[TANKS])
    this.liquids = share(TANKS, GOODS.map((_, good) => good).filter((good) => GOODS[good].ship === 0 && here(good) > 1e-6))
  }

  // ---------------------------------------------------------------- what is built

  private fit(points: number[], size: number): void {
    this.points = points
    this.grounds.grow(points)
    const open = LOT_IDS.flatMap((lot) => {
      const { part, blocks, every } = LOTS[lot]
      return blocks.slice(0, Math.max(1, Math.ceil(points[part] / every)))
    })
    this.stacks.open(open)
    const tier = least(3, Math.floor(points[YARD_PART] / 3))
    for (const [block, gantry] of [...this.gantries]) if (!open.includes(block)) {
      gantry.group.removeFromParent()
      this.gantries.delete(block)
    }
    for (const block of open) {
      const lot = LOT_IDS.find((id) => LOTS[id].blocks.includes(block))!
      let gantry = this.gantries.get(block)
      if (!gantry) {
        gantry = new Gantry(blockCenter(block), tier, 0, lotBack(LOTS[lot].rows) - 0.045)
        this.gantries.set(block, gantry)
        this.group.add(gantry.group)
      } else gantry.restyle(tier, 0)
    }
    const berths = berthsOf(points[QUAY]), team = Math.max(1, least(3, 1 + Math.floor(points[QUAY] / 3))), drive = least(4, Math.floor(points[QUAY] / 2)), rise = TALLER[size >= 1 ? 2 : size >= 0.5 ? 1 : 0]
    for (const crane of this.cranes.splice(0)) {
      const keep = crane.berth < berths && this.cranes.filter(({ berth }) => berth === crane.berth).length < team
      if (keep) this.cranes.push(crane)
      else {
        crane.drop()
        crane.group.removeFromParent()
      }
    }
    for (let berth = 0; berth < berths; berth++) while (this.cranes.filter((one) => one.berth === berth).length < team) {
      const k = this.cranes.filter((one) => one.berth === berth).length, crane = new Crane<Trader>(BERTH_X[berth] + SPREAD[team - 1][k], berth, CRANE_COLORS[(berth + k) % 4], this.pool, drive, rise)
      this.cranes.push(crane)
      this.group.add(crane.group)
    }
    // From west to east, for each has to keep clear of the next.
    this.cranes.sort((a, b) => b.berth - a.berth || a.x - b.x)
    for (let berth = 0; berth < berths; berth++) this.cranes.filter((one) => one.berth === berth).forEach((crane, k) => {
      crane.zone = [k / team, (k + 1) / team]
      if (!crane.task) crane.rest = BERTH_X[berth] + SPREAD[team - 1][k]
      crane.restyle(drive, rise)
    })
    const most = least(22, 2 + Math.round(this.cranes.length * 2.3)), wheels = least(3, Math.floor(points[YARD_PART] / 3))
    while (this.carriers.length < most) {
      const carrier = new Carrier(wheels)
      this.join(carrier)
      carrier.place(this.parking(BERTH_X[this.carriers.length % berths], null), APRON_Z)
      this.carriers.push(carrier)
      this.group.add(carrier.group)
    }
    for (const carrier of this.carriers) {
      carrier.restyle(wheels)
      carrier.speed = ROLL.tractor * (1.2 + 0.06 * points[YARD_PART])
    }
    while (this.tugs.length < Math.max(1, least(TUG_QUAY.room, Math.ceil(points[TUGS] / 2)))) {
      const tug = new Tug(this.tugs.length)
      this.tugs.push(tug)
      this.group.add(tug.boat)
    }
    const lanes = Math.max(1, least(3, Math.ceil(points[GATE] / 2)))
    for (const one of this.booths.splice(0)) one.removeFromParent()
    for (let lane = 0; lane < lanes; lane++) {
      const one = booth(least(2, Math.floor(points[GATE] / 3)))
      one.position.set(GATE_STOP_X + 0.02 - lane * BOOTH.pitch, GROUND_Y, BOOTH.z)
      this.booths.push(one)
      this.group.add(one)
    }
    // An arm with pipes at each berth, once there is a tank to pump into.
    while (points[TANKS] && this.arms.length < berths) this.arms.push(this.arm(BERTH_X[this.arms.length]))
    for (const one of this.arms) one.group.visible = points[TANKS] > 0
    if (points[TRAINS] && !this.train) this.train = this.couple(points[TRAINS] > 4)
    if (this.train) {
      this.train.late = points[TRAINS] > 4
      this.train.group.visible = points[TRAINS] > 0
    }
  }

  // ---------------------------------------------------------------- moving on

  update(dt: number): void {
    if (!this.of) return
    this.owed = least(this.owed + dt, 0.5)
    while (this.owed >= STEP) {
      this.owed -= STEP
      this.step(STEP)
    }
  }
  private step(dt: number): void {
    this.clock += dt
    this.since += dt
    this.sail(dt)
    for (const ship of this.ships) if (ship.way === 'work') this.serve(ship, dt)
    this.cranes.forEach((crane, k) => this.work(crane, k))
    this.cranes.forEach((crane, k) => {
      const ship = this.at(crane.berth)
      crane.boomUp = !ship || !ship.room || ship.made.ramp !== null
      crane.update(dt, this.cranes, k, false)
    })
    for (const carrier of this.carriers) this.run(carrier, dt)
    this.wheels(dt)
    this.lorries(dt)
    for (const truck of this.trucks) truck.update(dt)
    for (const gantry of this.gantries.values()) {
      gantry.speed = 1.8 + 0.5 * least(4, gantry.pending)
      gantry.update(dt)
    }
    this.rails(dt)
    this.mend(dt)
  }
  private at(berth: number): Trader | null { return this.ships.find((ship) => ship.berth === berth && (ship.way === 'work' || ship.way === 'berth')) ?? null }

  private sail(dt: number): void {
    const under = this.ships.filter((ship) => ship.under)
    for (const ship of this.ships) {
      // How far she may go before she would run into one ahead of her, and round whom she has to keep clear.
      let clear = Infinity, lane = LANE_Z
      if (ship.way === 'wait') lane = Math.min(BLOCK.z1 - 0.02 - ship.beam / 2, 1.08)
      for (const other of under) if (other !== ship && other.x > ship.x && (ship.way !== 'wait' || other.way !== 'wait')) clear = Math.min(clear, other.x - (other.length + ship.length) / 2 - 0.4)
      if (ship.way === 'come' || ship.way === 'go') for (const other of this.ships) {
        if (other.way === 'wait' && other !== ship && Math.abs(other.x - ship.x) < (other.length + ship.length) / 2 + 0.7) lane = Math.min(lane, Math.max(0.56 + ship.beam / 2, other.z - (other.beam + ship.beam) / 2 - 0.02))
      }
      const helped = this.tugs.some((tug) => tug.attending) ? 1.25 : 1
      if (ship.way === 'work' && ship.leaving >= 0) this.finish(ship, dt)
      ship.move(dt, clear, lane, helped * (this.pace < 6 ? 1 : 1.2))
      if (ship.way === 'go' && ship.speed > 0) ship.berth = ship.x > (BERTH_X[ship.berth] ?? -99) + ship.length ? -1 : ship.berth
    }
    for (const ship of this.ships.filter(({ out }) => out)) {
      this.ships.splice(this.ships.indexOf(ship), 1)
      this.layUp(ship)
    }
    // A ship that found every berth still taken looks again.
    for (const ship of this.ships) if (ship.berth < 0 && ship.way === 'wait' && ship.leaving < 0 && this.of!.port.berth.some(({ id }) => id === ship.id)) {
      ship.berth = this.free()
      if (ship.berth >= 0) ship.turn('come')
    } else if (ship.way === 'wait' && ship.leaving >= 0) {
      // Dealt with before she could ever come in, by a port far ahead of its picture.
      ship.leaving += dt
      ship.turn('go')
    }
    const mover = this.ships.find(({ way }) => way === 'berth' || way === 'cast') ?? this.ships.find(({ way, x }) => (way === 'come' || way === 'go') && x > -16 && x < TUG_QUAY.x)
    const passing = this.ships.some((ship) => ship.way === 'go' && Math.abs(ship.x - TUG_QUAY.x - 0.5) < ship.length / 2 + 1.2)
    this.tugs.forEach((tug, slot) => tug.update(dt * 1.2, mover ? this.station(mover, slot) : null, passing))
  }
  // Where a tug stands for a ship on the move: ahead of her in the lane, or pushing on her side.
  private station(ship: Trader, slot: number): Station | null {
    const ahead = ship.length / 2 + 0.45 + 0.5 * slot, side = ship.z + ship.beam / 2 + 0.09
    if (ship.way === 'berth' && side < BLOCK.z1 - 0.12) return { x: ship.x + [0.3, -0.3, 0][slot % 3] * ship.length, z: side, side: true }
    const x = (ship.way === 'go' || ship.way === 'cast' ? ship.x : ship.berthX) + ahead
    if (!(x <= TUG_QUAY.x - 0.3)) return null
    return this.ships.some((other) => other !== ship && other.under && Math.abs(other.x - x) < other.length / 2 + 0.3) ? null : { x, z: LANE_Z, side: false }
  }
  // The port has let her go. She is off once the last lift is done, or at once if that takes too long, and once the lane beside her is clear.
  private finish(ship: Trader, dt: number): void {
    ship.leaving += dt
    const pressed = this.pressed(ship)
    if (!pressed && ship.lag > 0) return
    ship.hurried += pressed ? dt : 0
    const busy = this.cranes.some(({ task }) => task?.ship === ship) || this.rollers.some((one) => one.ship === ship && one.climb >= 0)
    if (busy && ship.hurried < HASTE) return
    const near = this.ships.some((other) => other !== ship && other.under && other.x < ship.x + (other.length + ship.length) / 2 + 0.3 && other.x > ship.x - (other.length + ship.length) / 2 - 2.4)
    if (near) return
    for (const crane of this.cranes) if (crane.task?.ship === ship) crane.drop()
    for (const [carrier, job] of [...this.jobs]) if (job.ship === ship && (carrier.state === 'toApron' || carrier.state === 'atApron' || carrier.state === 'holding')) this.release(carrier)
    ship.turn('cast')
  }

  // ---------------------------------------------------------------- at the quay

  // Units that ought to be aboard by now. The port goes in steps; between two of them this goes evenly.
  private due(ship: Trader): { good: number; units: number; onto: boolean } {
    const call = this.calls.get(ship.id)
    if (!call || ship.leaving >= 0) return ship.takes >= 0 ? { good: ship.takes, units: ship.room, onto: true } : { good: ship.good, units: 0, onto: false }
    const landing = call.left > 1e-9
    return landing || call.out < 0 ? { good: call.in, units: Math.round((call.left / call.big) * ship.room), onto: false } : { good: call.out, units: Math.round((1 - call.load / call.big) * ship.room), onto: true }
  }
  private serve(ship: Trader, dt: number): void {
    const due = this.due(ship)
    if (!ship.room) {
      const call = this.calls.get(ship.id)
      const fill = !call || ship.leaving >= 0 ? Number(due.onto) : due.onto ? 1 - call.load / call.big : call.left / call.big
      ship.fill += Math.sign(fill - ship.fill) * least(Math.abs(fill - ship.fill), dt * (Math.abs(fill - ship.fill) / this.pace + 0.004))
      if (due.good >= 0) ship.good = due.good
      return
    }
    // The other good goes on only when the last of the first is off.
    if (due.onto && !ship.onto && !ship.aboard) {
      ship.onto = true
      ship.good = due.good
    }
    ship.lag = due.onto === ship.onto ? (due.onto ? due.units - ship.aboard - ship.promised : ship.aboard - due.units) : ship.aboard + due.units
    // What the cranes cannot do in time is gone, or there, when next one looks: a unit at a time all through her stay, and all of it where somebody waits for the berth.
    const team = Math.max(1, this.cranes.filter(({ berth }) => berth === ship.berth).length), short = this.still(ship) / this.left(ship) - team * HOOK[ship.size] * 0.16
    if (ship.lag > 0 && this.clock > ship.mendAt && (short > 0 || this.pressed(ship))) {
      ship.mendAt = this.clock + (this.pressed(ship) ? Math.max(STEP, HASTE / 3 / ship.lag) : Math.min(6, 1 / short))
      for (let n = Math.ceil(this.pressed(ship) ? ship.lag / 60 : 1); n > 0; n--) ship.nudge(ship.onto ? 1 : -1, (col) => this.cranes.some(({ task }) => task?.ship === ship && task.picks.some((pick) => pick.col === col)))
    }
  }
  // Units still to be moved before she is done, and the seconds there are for it.
  private still(ship: Trader): number { return ship.onto ? ship.room - ship.aboard : ship.aboard + (ship.takes >= 0 ? ship.room : 0) }
  private left(ship: Trader): number { return Math.max(12, LINGER * (ship.leaving < 0 ? 1.5 : 1) - Math.max(0, ship.leaving) - 6) }
  private work(crane: Crane<Trader>, k: number): void {
    const ship = this.at(crane.berth)
    if (!ship || ship.way !== 'work' || !ship.room) return
    const team = this.cranes.filter(({ berth }) => berth === crane.berth).length
    // As fast as it takes to be done with her in time.
    const hook = HOOK[ship.size]
    crane.speed = Math.max(1.5, least(5, ((this.still(ship) / hook / team) * CYCLE) / this.left(ship)))
    if (ship.made.ramp) return
    const { task } = crane
    if (task) {
      if (task.kind === 'unload' && !task.carrier) {
        const count = task.picks[0].count, carrier = this.summon(task.x), slot = carrier && this.stacks.room(ship.good, count, task.x, this.open(carrier))
        if (carrier && slot) {
          slot.good = ship.good
          slot.coming += count
          this.jobs.set(carrier, { slot, good: ship.good, count, ship })
          task.carrier = carrier
          this.assign(carrier, task.x, slot.x)
          carrier.fetchImport(task.x, [], slot.x)
        }
      }
      return
    }
    if (ship.lag <= 0 || ship.hurried > HASTE / 2) return
    const reach = (x: number) => crane.canStart(x, this.cranes, k)
    const col = ship.seek(ship.onto, reach, crane.zone[0], crane.zone[1]) ?? ship.seek(ship.onto, reach, 0, 1)
    if (col === null) return
    const x = ship.colX(col), [pick] = ship.pick(col, least(hook, Math.max(1, Math.ceil(ship.lag / team))), ship.onto)
    if (!ship.onto) return crane.start({ kind: 'unload', ship, picks: [pick], x, carrier: null, heft: 1 })
    crane.wants = x
    const carrier = this.summon(x), slot = carrier && this.stacks.find(ship.good, x, this.open(carrier))
    if (!carrier) return
    if (!slot) {
      // Nothing of it on the ground that can be got at: the port has it, so some is there.
      if (this.clock > this.mendAt) {
        this.mendAt = this.clock + 0.5
        this.stacks.nudge(ship.good, 1, () => true)
      }
      return
    }
    const count = least(pick.count, slot.height - slot.going)
    slot.going += count
    ship.promised += count
    this.jobs.set(carrier, { slot, good: ship.good, count, ship })
    this.assign(carrier, x, slot.x)
    carrier.fetchExport(x, [], slot.x)
    crane.start({ kind: 'load', ship, picks: [{ col, count }], x, carrier, heft: 1 })
  }

  // ---------------------------------------------------------------- tractors

  private join(vehicle: Vehicle): void {
    vehicle.traffic = this.onRoad
    vehicle.shut = (x) => this.cranes.some((crane) => Math.abs(crane.x - x) < CRANE_REACH)
    this.onRoad.push(vehicle)
  }
  private taken(spot: Spot, by: Vehicle | null): boolean {
    for (const [vehicle, spots] of this.claims) if (vehicle !== by && spots.some((one) => one.place === spot.place && Math.abs(one.x - spot.x) < BAY_PITCH - 1e-6)) return true
    const z = spot.place === 'bay' ? BAY_Z : APRON_Z
    return this.onRoad.some((one) => one !== by && one.group.visible && Math.abs(one.z - z) < 0.05 && Math.abs(one.x - spot.x) < BAY_PITCH - 1e-6)
  }
  // Whether a vehicle could pull in beside a stack.
  private open(by: Vehicle | null): (slot: Slot) => boolean { return (slot) => !this.taken({ x: slot.x, place: 'bay' }, by) }
  private parking(x: number, by: Vehicle | null, clearOf = Infinity): number {
    const working = (at: number) => Math.abs(at - clearOf) < BAY_PITCH || this.cranes.some((crane) => [crane.task?.x, crane.wants].some((one) => one != null && Math.abs(one - at) < BAY_PITCH))
    const west = BERTH_X[berthsOf(this.points[QUAY]) - 1] - 1.4, east = BERTH_X[0] + 3.6, from = Math.min(east, Math.max(west, x))
    for (const spare of [true, false]) for (let k = 0; k < 200; k++) {
      const at = from + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (spare ? BAY_PITCH : BAY_PITCH / 4)
      if (at >= west && at <= east && !(spare && working(at)) && !this.taken({ x: at, place: 'quay' }, by)) return at
    }
    return from
  }
  private park(carrier: Carrier, clearOf = Infinity): void {
    const spot: Spot = { x: this.parking(carrier.x, carrier, clearOf), place: 'quay' }
    this.claims.set(carrier, [spot])
    this.resting.add(carrier)
    carrier.go(spot)
  }
  // The idle tractor nearest to a crane, once the bay under the crane is free. One that rests in the way is moved on.
  private summon(x: number): Carrier | null {
    let best: Carrier | null = null, near = Infinity
    for (const carrier of this.carriers) {
      if (!carrier.idle) continue
      const far = carrier.distanceTo({ x, place: 'quay' })
      if (far < near) [best, near] = [carrier, far]
    }
    if (!best || !this.taken({ x, place: 'quay' }, best)) return best
    for (const other of this.resting) if (other !== best && other.idle && Math.abs(this.claims.get(other)![0].x - x) < BAY_PITCH) this.park(other, x)
    return null
  }
  private assign(carrier: Carrier, x: number, stackX: number): void {
    this.resting.delete(carrier)
    this.claims.set(carrier, [{ x, place: 'quay' }, { x: stackX, place: 'bay' }])
  }
  // Whatever it was sent for is off.
  private release(carrier: Carrier): void {
    const job = this.jobs.get(carrier)
    if (job) {
      if (carrier.job?.kind === 'import') job.slot.coming = Math.max(0, job.slot.coming - job.count)
      else job.ship.promised = Math.max(0, job.ship.promised - job.count)
    }
    for (const box of carrier.unmount(carrier.cargo.length)) this.pool.release(box)
    this.jobs.delete(carrier)
    carrier.finish()
  }
  private run(carrier: Carrier, dt: number): void {
    if (carrier.idle && !this.resting.has(carrier)) {
      this.jobs.delete(carrier)
      this.park(carrier)
    }
    if (!carrier.advance(dt)) return
    const job = this.jobs.get(carrier)
    if (!job) return carrier.finish()
    if (carrier.job!.kind === 'import') this.stowOff(carrier, job.slot, job.good, () => carrier.finish())
    else this.fetch(carrier, job.slot, job.count, () => carrier.toApron())
  }
  // Off a vehicle and onto a stack, in one lift, and out of a stack onto a vehicle.
  private stowOff(vehicle: Vehicle, slot: Slot, good: number, done: () => void): void {
    const count = vehicle.cargo.length, gantry = this.gantries.get(slot.block)
    const land = () => {
      slot.coming = Math.max(0, slot.coming - count)
      this.stacks.add(slot, good, count)
    }
    if (!gantry || !count) {
      for (const box of vehicle.unmount(count)) this.pool.release(box)
      land()
      return done()
    }
    gantry.request({
      from: () => vehicle.deckWorld(count - 1), to: () => this.stacks.at(slot, slot.height + count - 1), dig: () => 0,
      pick: () => {
        const boxes = vehicle.unmount(count)
        done()
        return boxes
      },
      drop: (boxes) => {
        for (const box of boxes) this.pool.release(box)
        land()
      },
    })
  }
  private fetch(vehicle: Vehicle, slot: Slot, count: number, done: () => void): void {
    const gantry = this.gantries.get(slot.block), good = slot.good
    const lift = () => {
      slot.going = Math.max(0, slot.going - count)
      this.stacks.take(slot, count)
      return Array.from({ length: count }, () => this.pool.get(CARGO_FROM + good))
    }
    const load = (boxes: THREE.Mesh[]) => {
      for (const box of boxes) vehicle.mount(box)
      done()
    }
    if (!gantry) return load(lift())
    gantry.request({ from: () => this.stacks.at(slot, Math.max(0, slot.height - 1)), to: () => vehicle.deckWorld(count - 1), dig: () => 0, pick: lift, drop: load })
  }

  // ---------------------------------------------------------------- what comes ashore on its own wheels

  private ramp(ship: Trader): { foot: THREE.Vector3; top: THREE.Vector3 } {
    const back = ship.x - ship.length / 2
    return { foot: new THREE.Vector3(back - 0.2, QUAY_TOP + 0.006, -0.1), top: new THREE.Vector3(back + 0.08, deckOf(ship.made.spec) + 0.03, ship.z - ship.beam * 0.22) }
  }
  private wheels(dt: number): void {
    for (const ship of this.ships) if (ship.way === 'work' && ship.made.ramp && ship.settled > 2.4 && ship.lag > 0 && this.clock > this.rollAt) {
      const { foot } = this.ramp(ship)
      if (!ship.onto) {
        if (this.rollers.some((one) => one.climb >= 0) || this.onRoad.some((one) => one.group.visible && Math.abs(one.x - foot.x) < 0.36 && one.z > LANE_EAST + 0.1)) continue
        const slot = this.stacks.room(ship.good, 1, foot.x, this.open(null))
        if (!slot) continue
        const roller = new Roller(slot, true, ship)
        slot.good = ship.good
        slot.coming++
        roller.mount(this.pool.get(CARGO_FROM + ship.good))
        roller.climb = 1
        this.claims.set(roller, [{ x: slot.x, place: 'bay' }])
        ship.nudge(-1, () => false)
        this.admit(roller)
      } else {
        const slot = this.stacks.find(ship.good, foot.x, this.open(null))
        if (!slot) {
          this.stacks.nudge(ship.good, 1, () => true)
          this.rollAt = this.clock + 0.5
          continue
        }
        const roller = new Roller(slot, false, ship)
        slot.going++
        ship.promised++
        this.claims.set(roller, [{ x: slot.x, place: 'bay' }])
        this.admit(roller)
        roller.place(slot.x, BAY_Z, Math.PI)
        roller.state = 'lift'
        this.fetch(roller, slot, 1, () => {
          roller.state = 'drive'
          roller.go({ x: foot.x, place: 'quay' })
        })
      }
      this.rollAt = this.clock + 1.1
    }
    for (const one of [...this.rollers]) {
      const { foot, top } = this.ramp(one.ship), pace = dt
      if (one.state === 'ramp') {
        one.climb = one.inbound ? Math.max(0, one.climb - pace) : one.climb + pace
        const at = one.inbound ? foot.clone().lerp(top, one.climb) : new THREE.Vector3(foot.x, foot.y, APRON_Z).lerp(foot, least(1, one.climb * 2)).lerp(top, Math.max(0, one.climb * 2 - 1))
        one.group.position.copy(at)
        one.group.rotation.set(0, one.inbound ? Math.PI - 0.8 : one.climb < 0.5 ? Math.PI / 2 * -1 : -0.75, 0)
        if (one.inbound && one.climb <= 0) {
          one.climb = -1
          one.state = 'drive'
          one.place(foot.x, foot.z, Math.PI)
          one.go({ x: one.slot.x, place: 'bay' })
        } else if (!one.inbound && one.climb >= 1) {
          one.ship.promised = Math.max(0, one.ship.promised - 1)
          one.ship.nudge(1, () => false)
          this.dismiss(one)
        }
      } else if (one.state === 'drive' && one.roll(dt)) {
        if (one.inbound) {
          one.state = 'lift'
          this.stowOff(one, one.slot, one.cargo[0].userData.color - CARGO_FROM, () => this.dismiss(one))
        } else if (one.ship.way === 'work') {
          one.state = 'ramp'
          one.climb = 0
          this.claims.delete(one)
        } else this.dismiss(one)
      }
    }
  }
  private admit(roller: Roller): void {
    roller.speed = ROLL.tractor * 1.2
    this.join(roller)
    this.rollers.push(roller)
    this.group.add(roller.group)
  }
  private dismiss(roller: Roller): void {
    for (const box of roller.unmount(roller.cargo.length)) this.pool.release(box)
    roller.group.removeFromParent()
    this.claims.delete(roller)
    this.rollers.splice(this.rollers.indexOf(roller), 1)
    this.onRoad.splice(this.onRoad.indexOf(roller), 1)
  }

  // ---------------------------------------------------------------- lorries

  private lorries(dt: number): void {
    this.nextLorry -= dt
    const c = this.of!, points = this.points[GATE], active = this.trucks.filter((truck) => truck.active).length
    if (this.nextLorry > 0 || active >= least(14, 3 + points * 1.5)) return
    if (this.trucks.some((one) => one.active && one.x > TRUCK_SPAWN_X - 0.6 && Math.abs(one.z - TOWN_IN_Z) < 0.05)) return
    this.nextLorry = Math.max(1.2, 7 / (1 + points * 0.7)) * (0.8 + this.chance() * 0.4)
    const lines = c.port.plan.lines.filter((line) => line[2] > 0), bay = this.open(null)
    // Fluids first now and then: a tanker lorry has a place of its own.
    const fluids = [...new Set(lines.flatMap((line) => [line[0], line[1]]).filter((good) => good >= 0 && GOODS[good].ship === 0))]
    if (fluids.length && this.chance() < 0.4) {
      const x = LOADING.slice(0, Math.max(1, least(3, this.points[TANKS]))).find((at) => !this.taken({ x: at, place: 'bay' }, null))
      if (x !== undefined) return this.send(null, null, { x, good: fluids[Math.floor(this.chance() * fluids.length)] })
    }
    const off = (good: number) => (this.wanted.get(good) ?? 0) - this.stacks.count(good)
    // What the ships will want is brought where there is too little of it, and what they landed is fetched where there is too much.
    const outs = [...new Set(lines.map((line) => line[1]))].filter((good) => good >= 0 && lotOf(good)).sort((a, b) => off(b) - off(a)), ins = [...new Set(lines.map((line) => line[0]))].filter((good) => good >= 0 && lotOf(good)).sort((a, b) => off(a) - off(b))
    const load = [1, 2, 2][this.size(c)], brings = outs.length && off(outs[0]) > -load ? outs[0] : -1, takes = ins.length && off(ins[0]) < load ? ins[0] : -1
    let drop: { slot: Slot; good: number; count: number } | null = null, pick: { slot: Slot; count: number } | null = null
    if (brings >= 0) {
      const count = least(load, tiersOf(brings, lotOf(brings)!)), slot = this.stacks.room(brings, count, 0, bay)
      if (slot) drop = { slot, good: brings, count }
    }
    if (takes >= 0) {
      const slot = this.stacks.find(takes, drop?.slot.x ?? GATE_STOP_X, bay)
      if (slot && slot !== drop?.slot) pick = { slot, count: least(load, slot.height - slot.going) }
    }
    if (drop || pick) this.send(drop, pick, null)
  }
  private send(drop: { slot: Slot; good: number; count: number } | null, pick: { slot: Slot; count: number } | null, tank: { x: number; good: number } | null): void {
    let truck = this.trucks.find((one) => !one.active)
    if (!truck) {
      truck = new Truck()
      this.join(truck)
      this.trucks.push(truck)
      this.roadside.add(truck.group)
    }
    const t = truck, hustle = 1.1 + 0.08 * this.points[GATE]
    t.restyle(least(2, Math.floor(this.points[GATE] / 3)))
    t.speed = ROLL.lorry * hustle
    t.place(TRUCK_SPAWN_X, TOWN_IN_Z, Math.PI)
    const bay = (x: number): Spot => ({ x, place: 'bay' })
    this.claims.set(t, [...(drop ? [bay(drop.slot.x)] : []), ...(pick ? [bay(pick.slot.x)] : []), ...(tank ? [bay(tank.x)] : [])])
    if (drop) {
      drop.slot.good = drop.good
      drop.slot.coming += drop.count
      for (let k = 0; k < drop.count; k++) t.mount(this.pool.get(CARGO_FROM + drop.good))
    }
    if (pick) pick.slot.going += pick.count
    if (tank) t.mount(this.pool.get(CARGO_FROM + tank.good))
    const lifted = (ask: (done: () => void) => void) => {
      let state = 0
      return () => {
        if (!state) {
          state = 1
          ask(() => { state = 2 })
        }
        return state === 2
      }
    }
    const stop = GATE_STOP_X + BOOTH.stop - (this.serial++ % this.booths.length) * BOOTH.pitch
    const steps = [
      t.trip(() => t.follow([{ x: GATE_X + 0.7, z: TOWN_IN_Z }, { x: GATE_X, z: TOWN_IN_Z, chain: true }, { x: GATE_X, z: BAY_Z }, { x: stop, z: BAY_Z }])),
      t.wait(() => ROLL.booth / hustle),
    ]
    if (tank) steps.push(t.trip(() => t.go(bay(tank.x))), t.wait(() => 5))
    if (drop) steps.push(t.trip(() => t.go(bay(drop.slot.x))), lifted((done) => this.stowOff(t, drop.slot, drop.good, done)))
    if (pick) steps.push(t.trip(() => t.go(bay(pick.slot.x))), lifted((done) => this.fetch(t, pick.slot, pick.count, done)))
    steps.push(t.trip(() => {
      this.claims.delete(t)
      t.leave()
    }), () => {
      for (const box of t.unmount(t.cargo.length)) this.pool.release(box)
      return true
    })
    t.run(steps)
  }

  // ---------------------------------------------------------------- the railway

  private couple(late: boolean): NonNullable<Stage['train']> {
    const group = new THREE.Group()
    group.add(loco(late))
    this.group.add(group)
    return { group, wagons: [], x: TUNNEL - 5, way: 'away', clock: 6, turn: 0, late }
  }
  // Goods that go by rail, that way.
  private railed(way: 0 | 1): number[] { return [...new Set(this.of!.port.plan.lines.filter((line) => line[2] > 0 && line[way] >= 0 && GOODS[line[way]].need[TRAINS]).map((line) => line[way]))] }
  private load(one: Wagon, good: number): void {
    one.load?.removeFromParent()
    one.load = null
    one.good = good
    if (good < 0) return
    one.load = new THREE.Group()
    for (const dx of [-0.1, 0.1]) {
      const unit = cargoMesh(good)
      unit.position.set(dx, 0.045 + BOX.h / 2, 0)
      one.load.add(unit)
    }
    one.group.add(one.load)
  }
  private rails(dt: number): void {
    const { train } = this
    if (!train || !this.points[TRAINS]) return
    train.clock -= dt
    const long = 0.42 + train.wagons.length * WAGON
    if (train.way === 'away' && train.clock <= 0) {
      const [ins, outs] = [this.railed(0), this.railed(1)]
      if (!ins.length && !outs.length) return void (train.clock = 10)
      const many = least(8, 2 + this.points[TRAINS])
      while (train.wagons.length < many) {
        const one: Wagon = { group: new THREE.Group().add(wagon()), load: null, good: -1 }
        one.group.position.x = -0.42 - train.wagons.length * WAGON
        train.group.add(one.group)
        train.wagons.push(one)
      }
      // It brings what ships are to take out, and leaves with what they landed.
      train.wagons.forEach((one, k) => this.load(one, outs.length ? outs[k % outs.length] : -1))
      train.way = 'in'
      train.turn = 0
      train.x = TUNNEL - 0.3
    } else if (train.way === 'in') {
      const left = RAIL.stop + long * 0.35 - train.x
      train.x += Math.min(left, Math.max(0.05, Math.min(0.9, left * 0.6)) * dt)
      if (left < 0.01) {
        train.way = 'stand'
        train.clock = 2
      }
    } else if (train.way === 'stand' && train.clock <= 0) {
      const ins = this.railed(0)
      if (train.turn < train.wagons.length) {
        this.load(train.wagons[train.turn], ins.length ? ins[train.turn % ins.length] : -1)
        train.turn++
        train.clock = 1.6
      } else if (train.clock < -4) train.way = 'out'
    } else if (train.way === 'out') {
      train.x -= Math.min(0.9, 0.1 + (RAIL.stop + long * 0.35 - train.x) * 0.5) * dt
      if (train.x < TUNNEL - 0.3) {
        train.way = 'away'
        train.clock = Math.max(14, 60 - this.points[TRAINS] * 5)
      }
    }
    train.group.position.set(train.x, GROUND_Y + 0.004, RAIL.z)
    train.group.visible = train.way !== 'away'
    // Whatever has not come out of the hill yet is not to be seen.
    train.group.children.forEach((one) => { one.visible = train.x + one.position.x > TUNNEL + 0.12 })
  }

  // ---------------------------------------------------------------- keeping to the numbers

  private mend(dt: number): void {
    this.mended -= dt
    if (this.mended > 0) return
    this.mended = 1.1
    const quiet = (slot: Slot) => !this.taken({ x: slot.x, place: 'bay' }, null)
    const known = new Set([...this.wanted.keys(), ...this.stacks.slots.map((slot) => slot.good)])
    for (const good of known) {
      if (good < 0) continue
      const off = (this.wanted.get(good) ?? 0) - this.stacks.count(good)
      if (Math.abs(off) > 3 + (this.wanted.get(good) ?? 0) * 0.25) this.stacks.nudge(good, off > 0 ? 1 : -1, quiet)
    }
  }
  private mended = 0
  // Everyone to where they belong, at once.
  private settle(c: Company): void {
    for (const crane of this.cranes) crane.drop()
    for (const ship of this.ships.splice(0)) this.layUp(ship)
    for (const carrier of this.carriers) {
      this.release(carrier)
      this.claims.delete(carrier)
    }
    // Whoever rests has a place to do it in. None has now, so each looks for one.
    this.resting.clear()
    for (const roller of [...this.rollers]) this.dismiss(roller)
    for (const truck of this.trucks) {
      truck.active = truck.group.visible = false
      this.claims.delete(truck)
      for (const box of truck.unmount(truck.cargo.length)) this.pool.release(box)
    }
    for (const gantry of this.gantries.values()) gantry.clear(this.pool)
    for (const lot of LOT_IDS) this.stacks.lay(lot, new Map([...this.wanted].filter(([good]) => lotOf(good) === lot)))
    this.calls = new Map(c.port.berth.map((call) => [call.id, call]))
  }

  // ---------------------------------------------------------------- the picture

  private arm(berth: number): Stage['arms'][number] {
    const tower = new THREE.Group()
    tower.add(chip(0.12, 0.012, 0.034, C.concrete, 0, 0.006, 0), cyl(0.012, 0.016, 0.3, C.white, 0, 0.15, 0, 12), chip(0.13, 0.016, 0.02, C.signalYellow, 0, 0.3, 0), ...[-0.045, 0, 0.045].map((x) => bar([x, 0.012, 0], [x, 0.3, 0], 0.005, C.steel, 6)))
    const group = new THREE.Group().add(fuse(tower)), pipes = Array.from({ length: 6 }, () => strand(0.0065, C.signalYellow))
    group.position.set(berth, QUAY_TOP, -0.028)
    group.add(...pipes)
    this.group.add(group)
    return { group, pipes, out: 0, liquid: '' }
  }
  // Puts everything where it has got to, once for each picture.
  draw(dt: number): void {
    if (!this.of) return
    for (const ship of this.ships) ship.show(dt)
    for (const crane of this.cranes) crane.show()
    for (const gantry of this.gantries.values()) gantry.show()
    for (const tug of this.tugs) tug.show(this.water)
    this.stacks.show()
    this.grounds.update(dt)
    this.grounds.pour(this.full, this.liquids, dt)
    this.puff += dt
    if (this.puff > 0.22) {
      this.puff = 0
      for (const ship of this.ships) {
        const from = ship.exhaust
        if (from) this.smoke.emit(from)
      }
    }
    this.smoke.update(dt)
    for (const { arm, x, z } of this.barriers) {
      const near = this.trucks.some((one) => one.active && Math.abs(one.x - x) < 0.5 && Math.abs(one.z - z) < 0.1)
      arm.rotation.x += ((near ? -1.25 : 0) - arm.rotation.x) * Math.min(1, dt * 7)
    }
    this.arms.forEach((one, berth) => {
      const ship = this.at(berth), on = ship && !ship.room && ship.way === 'work' && ship.leaving < 0
      one.out += Math.sign((on ? 1 : 0) - one.out) * least(Math.abs((on ? 1 : 0) - one.out), dt * 0.6)
      const liquid = ship && !ship.room ? LIQUID[GOODS[ship.good]?.id] ?? '' : one.liquid
      if (liquid && liquid !== one.liquid) {
        one.liquid = liquid
        for (const pipe of one.pipes.splice(0)) pipe.removeFromParent()
        one.pipes.push(...Array.from({ length: 6 }, (_, k) => strand(0.0065, k % 2 ? C.signalYellow : liquid)))
        one.group.add(...one.pipes)
      }
      if (ship && !ship.room) one.group.position.x = ship.berthX + ship.made.pipes
      for (let k = 0; k < 3; k++) {
        const dx = (k - 1) * 0.034, top = new THREE.Vector3(dx, 0.3, 0), folded = new THREE.Vector3(dx, 0.42, -0.05)
        const reach = ship && !ship.room ? new THREE.Vector3(dx * 0.82, deckOf(ship.made.spec) + ship.ride + 0.04 - QUAY_TOP + (ship.bob || 0), ship.z - ship.beam * 0.46 + 0.028) : new THREE.Vector3(dx, 0.18, -0.06)
        const elbow = folded.clone().lerp(new THREE.Vector3(dx, 0.4, reach.z * 0.55), one.out), end = new THREE.Vector3(dx, 0.18, -0.06).lerp(reach, one.out)
        stretch(one.pipes[k * 2], top, elbow)
        stretch(one.pipes[k * 2 + 1], elbow, end)
      }
    })
  }

  // ---------------------------------------------------------------- for the people and cats who live there

  roadClear(x0: number, x1: number, seconds: number): boolean {
    const [from, to] = [Math.min(x0, x1) - 0.24, Math.max(x0, x1) + 0.24]
    return !this.onRoad.some((vehicle) => {
      if (!vehicle.group.visible) return false
      const { x, z, reach } = vehicle
      return z < (LANE_WEST + LANE_EAST) / 2 ? x > from && x < to + reach * seconds : x < to && x > from - reach * seconds
    })
  }
}
