// When traffic is taken for stuck and let through itself (`KNOT` in `vehicles.ts`), and when it only waits because work is stopped.
import { expect, test } from 'vitest'
import './playtest/browser'
import { GOODS, TOWN } from '../src/sim/game'
import { LANE_EAST } from '../src/sim/layout'
import { Truck, Vehicle } from '../src/sim/vehicles'
import { Play } from './harness'

const STEP = 1 / 30
// Two lorries nose to nose in one lane, each with the other in its way for good. Nothing but the rule for knots gets them past each other.
function deadlock(): { run: (seconds: number, halted?: boolean) => void; parted: () => boolean } {
  const pair = [-1, 1].map((side) => {
    const truck = new Truck()
    truck.place(side, LANE_EAST)
    truck.run([truck.trip(() => truck.follow([{ x: -side * 3, z: LANE_EAST }]))])
    return truck
  })
  for (const truck of pair) truck.traffic = pair
  return {
    run: (seconds, halted = false) => {
      for (let n = 0; n < seconds / STEP; n++) for (const truck of pair) {
        truck.halted = halted
        truck.update(STEP)
      }
    },
    parted: () => pair.every(({ active }) => !active),
  }
}

test('a real deadlock is still undone after 15 seconds', () => {
  const { run, parted } = deadlock()
  const before = Vehicle.knots
  // Two seconds or so to come up to each other.
  run(14)
  expect(Vehicle.knots).toBe(before)
  run(6)
  expect(Vehicle.knots).toBeGreaterThan(before)
  run(60)
  expect(parted()).toBe(true)
})

test('a stoppage neither undoes a deadlock nor makes it wait any longer once work goes on', () => {
  const { run, parted } = deadlock()
  const before = Vehicle.knots
  run(12)
  run(90, true)
  expect(Vehicle.knots).toBe(before)
  // What had been counted before the stoppage is not forgotten: this is as long as it takes without one, and no longer.
  run(8)
  expect(Vehicle.knots).toBeGreaterThan(before)
  run(60)
  expect(parted()).toBe(true)
})

test('lorries that wait because work is stopped are not taken for stuck, and get going again after it', () => {
  const play = new Play({ prepare: (game) => {
    const [port] = game.owned
    Object.assign(port.levels, {
      berth: 3, dredge: 4, tug: 6, crane: 11, craneSpeed: 9, carrier: 15, carrierSpeed: 6, yardBlock: 10, stackHeight: 2, yardCrane: 5, gate: 4,
      spreader: 1, trailer: 1, yardSpreader: 1, truckSpeed: 4, truckLoad: 1, dispatch: 1,
    })
    for (const { id, max } of [...GOODS, ...TOWN]) port.levels[id] = max
    port.contracts = port.def.contracts.map(({ id }) => id).filter((id) => id !== 'titan')
  } })
  const { game, terminal } = play
  play.run(900)
  const before = Vehicle.knots
  let overlaps = 0
  for (let n = 0; n < 4; n++) {
    game.port.holdUntil = game.time + 45
    for (let s = 0; s < 120; s++) {
      play.run(1)
      overlaps += terminal.overlaps
    }
  }
  expect(Vehicle.knots - before).toBe(0)
  expect(overlaps).toBe(0)
})
