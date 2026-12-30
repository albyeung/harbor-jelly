// The roads of a port, the same in both games: every vehicle on them, the place each has been promised, where idle tractors wait, and the gate that lorries come in by.
import * as THREE from 'three/webgpu'
import { BLOCK, TERMINAL_X1 } from '../kit'
import { barrier, booth } from '../models/vehicles'
import { SILL } from './crane'
import { APRON_Z, BAY_Z, BERTH_X, GATE_STOP_X, GATE_X, GROUND_Y, LANE_EAST, LANE_WEST, TOWN_IN_Z, TRUCK_SPAWN_X } from './layout'
import { ROLL } from './motion'
import { STAND_PITCH, Truck, overlapping, type Carrier, type Spot, type Vehicle } from './vehicles'

// The booths stand side by side. A lorry stops this far short of its own, with its nose at the barrier.
const BOOTH = { z: -0.905, pitch: 0.125, stop: 0.15 }

export function boothAt(lane: number, tier: number): THREE.Group {
  const group = booth(tier)
  group.position.set(GATE_STOP_X + 0.02 - lane * BOOTH.pitch, GROUND_Y, BOOTH.z)
  return group
}

// Asks for something as a step of a lorry's round comes up, and is over once it is done.
export function awaited(ask: (done: () => void) => void): () => boolean {
  let state: 'new' | 'asked' | 'done' = 'new'
  return () => {
    if (state === 'new') {
      state = 'asked'
      ask(() => (state = 'done'))
    }
    return state === 'done'
  }
}

// What the roads have to know of a quay crane: where it stands, and where it works or is about to.
interface Overhead { x: number; wants: number | null; task: { x: number } | null }

export class Traffic {
  readonly trucks: Truck[] = []
  // The lorries are drawn in here, for they drive on into the hill and are cut off at the mouth of the tunnel.
  readonly roadside = new THREE.ClippingGroup()
  // The barriers across the way in and the way out, each with the lane it guards.
  readonly gates: THREE.Group[] = []
  private readonly barriers: { arm: THREE.Object3D; x: number; z: number }[] = []
  // Every vehicle here, so that each can keep clear of the others.
  private readonly vehicles: Vehicle[] = []
  // Places promised to vehicles, so that no two are ever sent to the same one.
  private readonly claims = new Map<Vehicle, Spot[]>()
  // Idle tractors that have been given a quay bay to wait in.
  private readonly resting = new Set<Carrier>()
  // How many berths there are to wait at.
  berths = BERTH_X.length

  constructor(private readonly cranes: readonly Overhead[]) {
    this.roadside.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), BLOCK.x1)]
    for (const [x, z, side, lane] of [[TERMINAL_X1 - 0.02, BAY_Z - 0.068, 1, BAY_Z], [TERMINAL_X1, LANE_EAST + 0.063, -1, LANE_EAST]]) {
      const gate = barrier()
      gate.position.set(x, GROUND_Y, z)
      gate.scale.z = side
      this.gates.push(gate)
      this.barriers.push({ arm: gate.getObjectByName('arm')!, x, z: lane })
    }
  }

  // Pairs of vehicles standing on the same ground right now. There should never be any.
  get overlaps(): number {
    return overlapping(this.vehicles)
  }

  // Whether a quay crane stands over the road at x.
  over = (x: number): boolean => this.cranes.some((crane) => Math.abs(crane.x - x) < SILL)

  join(vehicle: Vehicle): void {
    vehicle.traffic = this.vehicles
    vehicle.shut = this.over
    this.vehicles.push(vehicle)
  }
  leave(vehicle: Vehicle): void {
    this.release(vehicle)
    this.vehicles.splice(this.vehicles.indexOf(vehicle), 1)
  }

  // Whether a vehicle stands within `reach` of x, further from the yard than z.
  near(x: number, reach: number, z: number): boolean {
    return this.vehicles.some((vehicle) => vehicle.group.visible && Math.abs(vehicle.x - x) < reach && vehicle.z > z)
  }

  // ---------------------------------------------------------------- places

  // Whether a place is promised to, or stood on by, any vehicle but this one.
  taken(spot: Spot, by: Vehicle | null): boolean {
    for (const [vehicle, spots] of this.claims) {
      if (vehicle !== by && spots.some((s) => s.place === spot.place && Math.abs(s.x - spot.x) < STAND_PITCH - 1e-6)) return true
    }
    const z = spot.place === 'bay' ? BAY_Z : APRON_Z
    return this.vehicles.some((v) => v !== by && v.group.visible && Math.abs(v.z - z) < 0.05 && Math.abs(v.x - spot.x) < STAND_PITCH - 1e-6)
  }

  // Promises a vehicle the places it is on its way to, in place of any it had.
  promise(vehicle: Vehicle, ...spots: Spot[]): void {
    this.resting.delete(vehicle as Carrier)
    this.claims.set(vehicle, spots)
  }
  release(vehicle: Vehicle): void {
    this.claims.delete(vehicle)
  }
  // Nobody is promised anything any more, and whoever rested looks for a new place to do it in.
  forget(): void {
    this.claims.clear()
    this.resting.clear()
  }

  // The nearest quay bay to x that nothing is using and no crane is working over.
  parking(x: number, by: Vehicle | null, clearOf = Infinity): number {
    const working = (at: number) => Math.abs(at - clearOf) < STAND_PITCH
      || this.cranes.some((crane) => [crane.task?.x, crane.wants].some((x) => x != null && Math.abs(x - at) < STAND_PITCH))
    const west = BERTH_X[this.berths - 1] - 1.4
    const east = BERTH_X[0] + 3.6
    const from = Math.min(east, Math.max(west, x))
    // On a quay with hardly a bay to spare, one that a crane may want later will do, but never one promised to another:
    // whatever was promised it could not pull in, and would go round and round.
    for (const spare of [true, false]) {
      for (let k = 0; k < 200; k++) {
        const at = from + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (spare ? STAND_PITCH : STAND_PITCH / 4)
        if (at >= west && at <= east && !(spare && working(at)) && !this.taken({ x: at, place: 'quay' }, by)) return at
      }
    }
    return from
  }

  // ---------------------------------------------------------------- tractors

  // A tractor waits in this bay until something is asked of it.
  rest(carrier: Carrier, x: number): void {
    this.claims.set(carrier, [{ x, place: 'quay' }])
    this.resting.add(carrier)
  }

  // An idle tractor goes and waits under the quay cranes, in a bay nobody needs. One that has such a bay stays there.
  park(carrier: Carrier): void {
    if (!this.resting.has(carrier)) this.move(carrier, Infinity)
  }
  private move(carrier: Carrier, clearOf: number): void {
    const x = this.parking(carrier.x, carrier, clearOf)
    this.rest(carrier, x)
    carrier.go({ x, place: 'quay' })
  }

  // The idle tractor with the shortest drive to a quay crane at x.
  nearest(x: number, carriers: Carrier[]): Carrier | null {
    let best: Carrier | null = null
    let least = Infinity
    for (const carrier of carriers) {
      if (!carrier.idle) continue
      const far = carrier.distanceTo({ x, place: 'quay' })
      if (far < least) {
        least = far
        best = carrier
      }
    }
    return best
  }

  // The idle tractor to send to a quay crane at x, once the bay under the crane is free.
  summon(x: number, carriers: Carrier[]): Carrier | null {
    const carrier = this.nearest(x, carriers)
    return carrier && this.clear(x, carrier) ? carrier : null
  }

  // Whether the bay under a crane at x is free for this tractor to pull into. A tractor resting in the way is moved on.
  clear(x: number, carrier: Carrier): boolean {
    if (!this.taken({ x, place: 'quay' }, carrier)) return true
    for (const other of this.resting) {
      if (other !== carrier && other.idle && Math.abs(this.claims.get(other)![0].x - x) < STAND_PITCH) this.move(other, x)
    }
    return false
  }

  // ---------------------------------------------------------------- lorries

  // How many are about.
  get lorries(): number {
    return this.trucks.filter((truck) => truck.active).length
  }
  // Whether one stands where the next would appear on the road in from town.
  get crowded(): boolean {
    return this.trucks.some((truck) => truck.active && truck.x > TRUCK_SPAWN_X - 0.6 && Math.abs(truck.z - TOWN_IN_Z) < 0.05)
  }

  // A lorry out on the road from town, of this make and so many times as fast as the first ones.
  lorry(tier: number, hustle: number): Truck {
    let truck = this.trucks.find((one) => !one.active)
    if (!truck) {
      truck = new Truck()
      this.join(truck)
      this.trucks.push(truck)
      this.roadside.add(truck.group)
    }
    truck.restyle(tier)
    truck.speed = ROLL.lorry * hustle
    truck.place(TRUCK_SPAWN_X, TOWN_IN_Z, Math.PI)
    return truck
  }

  // Its way in through the gate, by one of the booths. It waits back from the junction until it can turn in through the gate in one go,
  // so that it never stands in the way of lorries coming out.
  checkIn(truck: Truck, lane: number, hustle: () => number): (() => boolean)[] {
    return [
      truck.trip(() => truck.follow([
        { x: GATE_X + 0.7, z: TOWN_IN_Z }, { x: GATE_X, z: TOWN_IN_Z, chain: true }, { x: GATE_X, z: BAY_Z },
        { x: GATE_STOP_X + BOOTH.stop - lane * BOOTH.pitch, z: BAY_Z },
      ])),
      truck.wait(() => ROLL.booth / hustle()),
    ]
  }

  // Off home. Its bay is free from here on.
  checkOut(truck: Truck): () => boolean {
    return truck.trip(() => {
      this.release(truck)
      truck.leave()
    })
  }

  // A barrier lifts for a lorry coming up to it and drops behind it.
  show(dt: number): void {
    for (const { arm, x, z } of this.barriers) {
      const near = this.trucks.some((truck) => truck.active && Math.abs(truck.x - x) < 0.5 && Math.abs(truck.z - z) < 0.1)
      arm.rotation.x += ((near ? -1.25 : 0) - arm.rotation.x) * Math.min(1, dt * 7)
    }
  }

  // Whether the road stays clear between two points along it for so many seconds, for those who only wander about here (`folk.ts`) and whom nobody at work gives way to.
  roadClear(x0: number, x1: number, seconds: number): boolean {
    const [from, to] = [Math.min(x0, x1) - 0.24, Math.max(x0, x1) + 0.24]
    return !this.vehicles.some((vehicle) => {
      if (!vehicle.group.visible) return false
      const { x, z, reach } = vehicle
      // Westbound traffic keeps to the back of the road.
      return z < (LANE_WEST + LANE_EAST) / 2 ? x > from && x < to + reach * seconds : x < to && x > from - reach * seconds
    })
  }
}
