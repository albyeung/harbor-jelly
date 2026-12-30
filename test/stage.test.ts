import { expect, test } from 'vitest'
import { Stage } from '../src/planner/stage'
import { Company } from '../src/sim/company'
import { can, kindOf, takes, type Line } from '../src/sim/port'
import { Vehicle } from '../src/sim/vehicles'
import type { Water } from '../src/water'

// Plans with every kind of ship in them, from a small port to a finished one. How many of each fleet, as against the others.
const PLANS: [points: number, lines: Line[]][] = [
  [12, [[11, 13, 1]]], [20, [[11, 13, 2], [6, 4, 1], [8, 7, 1]]], [34, [[11, 13, 2], [12, 15, 1], [0, 2, 1], [6, 4, 1], [19, 20, 1]]],
  [50, [[11, 13, 2], [12, 15, 2], [0, 2, 1], [3, 5, 1], [8, 7, 1], [18, 16, 1], [19, 21, 1], [22, 24, 1]]],
]
// Points where they are needed, and as many ships as those can take with a little to spare.
function planned(points: number, lines: Line[]): Company {
  const c = new Company(7, 0)
  c.free = true
  while (c.points < points && c.buyPoint());
  c.free = false
  const need = c.placed.map((_, part) => lines.reduce((sum, [a, b, ships]) => sum + ships * takes(kindOf([a, b, ships]), a, b, c.holds(kindOf([a, b, ships])) / c.size, part), 0)), placed: number[] = need.map((one) => (one > 0 ? 1 : 0))
  const share = (part: number) => (need[part] > 0 ? can(placed[part]) / need[part] : Infinity), least = () => need.reduce((worst, _, part) => (share(part) < share(worst) ? part : worst), 0)
  while (placed.reduce((sum, one) => sum + one, 0) < points) placed[least()]++
  for (const [part, own] of c.placed.entries()) for (let n: number = own; n > 0; n--) c.move(part, -1)
  for (const [part, own] of placed.entries()) for (let n: number = own; n > 0; n--) c.move(part, 1)
  const most = share(least()) * 0.85
  c.lines = lines.map(([a, b, ships]) => [a, b, Math.max(1, Math.round((ships * most) / c.size))])
  c.startPlan()
  c.skip(20)
  while (c.owed(0)) c.advance(0, 500)
  return c
}
const water = { height: () => 0, disturb: () => {}, level: 0 } as unknown as Water
const STEP = 0.1, SECONDS = 1200

test.each(PLANS)('the port in the strip acts out the numbers and never touches them: %i points', (points, lines) => {
  const c = planned(points, lines), alone = planned(points, lines), stage = new Stage(water), called = new Set<number>(), hulls = new Set<object>(), { knots } = Vehicle
  let paid = 0, seen = 0, overlaps = 0, longest = 0, most = 0, apart = 0, looks = 0
  c.onShip = (ship) => {
    paid += ship.paid
    stage.leave(ship.id, ship.fate, ship.paid)
  }
  stage.onPaid = (_, sum) => { seen += sum }
  stage.show(c)
  for (let n = 1; n <= SECONDS / STEP; n++) {
    const now = n * STEP * 1000, { beats } = c
    c.advance(now)
    if (c.beats !== beats) stage.show(c)
    stage.update(STEP)
    if (n % 3 === 0) stage.draw(STEP * 3)
    for (const { id } of [...c.port.sheet, ...c.port.queue, ...c.port.berth]) called.add(id)
    if (n % 10) continue
    overlaps += stage.traffic.overlaps
    most = Math.max(most, stage.ships.length)
    for (const ship of stage.ships) {
      expect(called.has(ship.id), 'a ship nobody sent for').toBe(true)
      expect(ship.good < 0 || ship.good === ship.brings || ship.good === ship.takes, 'something on her that she never carried').toBe(true)
      expect(ship.aboard).toBeLessThanOrEqual(ship.room)
      hulls.add(ship)
      if (ship.way !== 'go') longest = Math.max(longest, ship.leaving)
    }
    for (const { id } of c.port.berth) {
      looks++
      if (stage.ships.find((ship) => ship.id === id)?.way !== 'work') apart++
    }
  }
  alone.advance(SECONDS * 1000)
  expect(JSON.stringify(c)).toBe(JSON.stringify(alone))
  expect(called.size).toBeGreaterThan(3)
  expect(overlaps, 'vehicles on the same ground').toBe(0)
  expect(Vehicle.knots - knots).toBeLessThan(3)
  expect(longest, 'a ship that stays long after the port has let her go').toBeLessThan(200)
  expect(most).toBeLessThan(12)
  // Each hull is used again. What is made for one is dear, and a port has hundreds of ships a day.
  expect(hulls.size).toBeLessThanOrEqual(lines.length + most)
  expect(called.size).toBeGreaterThan(hulls.size)
  expect(apart / looks, 'ships that ought to be alongside').toBeLessThan(0.3)
  // What is owed for a ship that was never in sight is no part of the picture.
  expect(seen).toBeLessThanOrEqual(paid + 1e-6)
  expect(seen).toBeGreaterThan(paid * 0.8)
})

test('after hours away the port in the strip stands as the numbers do', () => {
  const c = planned(...PLANS[1]), stage = new Stage(water)
  stage.show(c)
  c.skip(9)
  while (c.owed(0)) c.advance(0, 500)
  stage.jump()
  stage.show(c)
  stage.update(STEP)
  const { berth } = c.port
  expect(stage.ships.filter(({ way }) => way === 'work').map(({ id }) => id).sort((a, b) => a - b)).toEqual(berth.map(({ id }) => id).sort((a, b) => a - b))
})

// The tractors kept their rest but lost their places, and the first crane to want one of them stopped every picture from then on.
test.each(PLANS)('the port in the strip works on after hours away, time and again: %i points', (points, lines) => {
  const c = planned(points, lines), stage = new Stage(water)
  let paid = 0, now = 0
  c.onShip = (ship) => stage.leave(ship.id, ship.fate, ship.paid)
  stage.onPaid = (_, sum) => { paid += sum }
  stage.show(c)
  for (let round = 0; round < 4; round++) {
    paid = 0
    for (let n = 0; n < 240 / STEP; n++) {
      now += STEP * 1000
      const { beats } = c
      c.advance(now)
      if (c.beats !== beats) stage.show(c)
      stage.update(STEP)
    }
    expect(paid, `after ${round} times away`).toBeGreaterThan(0)
    c.skip(2)
    while (c.owed(now)) c.advance(now, 500)
    stage.jump()
  }
})
