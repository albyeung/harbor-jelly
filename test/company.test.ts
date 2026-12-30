// The company of the new game: its clock, its money, its plan and its save (`src/sim/company.ts`).
import { expect, test } from 'vitest'
import { GOODS } from '../src/sim/balance/goods'
import { MOST_POINTS, PURSE, SHARE, SIZES, pointPrice, sizeOf } from '../src/sim/balance/growth'
import { HERE, REGION, WORLD } from '../src/sim/balance/news'
import { PARTS } from '../src/sim/balance/parts'
import { SHIPS } from '../src/sim/balance/ships'
import { BEAT, Company } from '../src/sim/company'
import { deal } from '../src/sim/plan'
import { CALM } from '../src/sim/port'
import { seeded } from '../src/sim/random'

const HOUR = 3600_000
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
// Anything a player can do, by chance.
function fiddle(company: Company, roll: () => number): void {
  const any = (many: number) => Math.floor(roll() * many), line = any(company.lines.length)
  const moves = [
    () => company.buyPoint(), () => company.place1(any(PARTS.length), 1), () => company.place1(any(PARTS.length), -1), () => company.send(line, roll() < 0.6 ? 1 : -1),
    () => company.carry(line, roll() < 0.5 ? 0 : 1, any(GOODS.length + 1) - 1), () => company.addKind(any(SHIPS.length)), () => company.dropKind(line), () => company.undo(),
    () => company.buyVoucher(), () => company.useVoucher(), () => company.moveVoucher(any(3), any(GOODS.length)), () => company.takeBack(any(3)), () => company.looked(),
  ]
  moves[any(moves.length)]()
}

test('a day away is a day played: closed or open, looked at often or never, it comes to the same', () => {
  const at = (slices: (roll: () => number) => number) => {
    const company = new Company(5, 0), roll = seeded(9)
    for (let now = 0; now < 72 * HOUR;) {
      now = Math.min(72 * HOUR, now + slices(roll))
      company.advance(now)
    }
    return JSON.stringify(company)
  }
  const once = at(() => 72 * HOUR)
  expect(at((roll) => roll() * 40_000)).toBe(once)
  expect(at((roll) => roll() * 9 * HOUR)).toBe(once)
})

test('no second is lost, and a clock that is put back gives nothing', () => {
  const company = new Company(1, 1000)
  const begun = company.beats
  company.advance(1000 + 10.9 * BEAT)
  expect(company.beats).toBe(begun + 10)
  company.advance(1000 + 11.1 * BEAT)
  expect(company.beats).toBe(begun + 11)
  company.advance(500)
  company.advance(500 + 0.5 * BEAT)
  expect(company.beats).toBe(begun + 11)
  company.advance(500 + 1.5 * BEAT)
  expect(company.beats).toBe(begun + 12)
})

test('whatever a player does, money is never made, lost or owed, and the plan can always be', () => {
  for (let game = 0; game < 8; game++) {
    const company = new Company(game, 0), roll = seeded(game * 13 + 1)
    let spent = 0, now = 0
    if (game % 3 === 0) company.money = 9e6
    const begun = company.money
    for (let k = 0; k < 700; k++) {
      const price = company.pointPrice, dear = company.voucherPrice, { points } = company, { bought } = company.vouchers
      fiddle(company, roll)
      if (company.points > points) spent += price
      if (company.vouchers.bought > bought) spent += dear
      now += roll() < 0.7 ? roll() * 30_000 : roll() * 6 * HOUR
      const { made } = company
      company.advance(now)
      expect(company.made).toBeGreaterThanOrEqual(made)
      // A port that has been left alone for days buys points by itself, so only what can be counted here is.
      if (company.did?.parts.length) {
        spent = company.made + PURSE + begun - company.purse - company.money
        company.did = null
      }
      expect(Math.abs(company.purse + company.money + spent - company.made - PURSE - begun)).toBeLessThan(1e-3 * (1 + company.made * 1e-6))
      expect(Math.min(company.purse, company.money, company.spare, ...company.placed, company.vouchers.spare)).toBeGreaterThanOrEqual(0)
      expect(company.points).toBeLessThanOrEqual(MOST_POINTS)
      expect(new Set(company.lines.map(([a, b]) => GOODS[Math.max(a, b)].ship)).size).toBe(company.lines.length)
      for (const [comesIn, goesOut, ships] of company.lines) {
        expect(comesIn !== goesOut && ships >= 1 && Number.isInteger(ships)).toBe(true)
        if (comesIn >= 0 && goesOut >= 0) expect(GOODS[comesIn].ship).toBe(GOODS[goesOut].ship)
      }
    }
  }
})

test('the company gets its tenth of all the port makes, and that is all that leaves the port', () => {
  const company = new Company(3, 0)
  company.advance(30 * HOUR)
  expect(company.money).toBeCloseTo(company.made * SHARE, 6)
  expect(company.purse).toBeCloseTo(PURSE + company.made * (1 - SHARE), 6)
})

test('a game that is saved and opened again goes on exactly as it would have', () => {
  const company = new Company(8, 0), roll = seeded(4)
  let now = 0
  for (let k = 0; k < 60; k++) {
    fiddle(company, roll)
    company.advance(now += roll() * HOUR)
  }
  const again = Company.read(JSON.stringify(company))
  expect(JSON.stringify(again)).toBe(JSON.stringify(company))
  for (const one of [company, again]) one.advance(now + 80 * HOUR)
  expect(JSON.stringify(again)).toBe(JSON.stringify(company))
})

test('a save with something wrong in it is not opened', () => {
  const good = JSON.parse(JSON.stringify(new Company(2, 0)))
  for (const bad of [{ version: 9 }, { purse: null }, { points: 'ten' }, { lines: [] }, { placed: [1, 2] }, { placed: PARTS.map(() => 9) }, { port: { ...good.port, wait: 3 } }]) {
    expect(() => Company.read(JSON.stringify({ ...good, ...bad })), JSON.stringify(bad)).toThrow()
  }
})

test('when everything is free nothing is spent, and nothing else changes', () => {
  const company = new Company(2, 0)
  company.free = true
  const { purse, money } = company
  for (let k = 0; k < 60; k++) company.buyPoint()
  expect(company.points).toBe(MOST_POINTS)
  expect(company.buyVoucher()).toBe(true)
  expect([company.purse, company.money]).toEqual([purse, money])
})

test('a point never makes a port poorer, not even the one that brings bigger ships', () => {
  for (const { from } of SIZES.slice(1)) {
    for (let game = 0; game < 40; game++) {
      const company = new Company(game, 0), roll = seeded(game)
      company.free = true
      while (company.points < from - 1) company.buyPoint()
      for (let k = 0; k < 40; k++) fiddle(company, roll)
      if (company.points !== from - 1) continue
      const loads = sum(company.lines.map((line) => line[2])) * company.size, before = company.expected
      company.buyPoint()
      expect(company.size).toBe(sizeOf(from).size)
      expect(sum(company.lines.map((line) => line[2])) * company.size).toBeGreaterThan(loads * 0.8 - company.lines.length * company.size / 2)
      if (company.lines.every((line) => line[2] > 4)) expect(company.expected).toBeGreaterThan(before * 0.93)
    }
  }
})

test('each point costs more than the last, and there is something to buy at once', () => {
  for (let points = 9; points < MOST_POINTS; points++) expect(pointPrice(points)).toBeGreaterThan(pointPrice(points - 1))
  expect(new Company(1, 0).affords).toBe(2)
})

test('a new company opens with a plan its points can carry, and the first ship pays within five minutes', () => {
  for (let seed = 0; seed < 20; seed++) {
    const company = new Company(seed, 0)
    expect(sum(company.placed)).toBe(company.points)
    expect(company.missing).toEqual([])
    expect(company.placed).toEqual(deal(company.place, CALM, company.loads(), company.points))
    company.advance(5 * 60_000)
    expect(company.made).toBeGreaterThan(0)
  }
})

test('changing the plan over and over costs no more than changing it once', () => {
  const made = (changes: number) => {
    const company = new Company(6, 0)
    company.advance(6 * HOUR)
    const before = company.made
    for (let k = 0; k < changes; k++) {
      company.place1(1, -1)
      company.advance(6 * HOUR + k * 12_000)
      company.undo()
      company.advance(6 * HOUR + k * 12_000 + 6000)
    }
    company.advance(9 * HOUR)
    return company.made - before
  }
  expect(made(4)).toBeGreaterThan(made(1) * 0.93)
})

test('a port left alone looks after itself after two days, buys points and grows, and is the player’s again at a touch', () => {
  const company = new Company(4, 0)
  company.advance(40 * HOUR)
  expect([company.points, company.alone]).toEqual([8, false])
  company.advance(20 * 24 * HOUR)
  expect(company.alone).toBe(true)
  expect(company.points).toBeGreaterThan(20)
  expect(company.did!.parts.length).toBe(company.points - 8)
  expect(sum(company.placed)).toBe(company.points)
  company.send(0, 1)
  expect(company.alone).toBe(false)
})

test('what the player is told on coming back is what went on', () => {
  const company = new Company(4, 0)
  company.advance(10 * HOUR)
  company.looked()
  expect(company.report()).toBe(null)
  const { made } = company, { calls } = company.port.log
  company.advance(60 * HOUR)
  const report = company.report()!
  expect(report.hours).toBeCloseTo(50, 1)
  expect(report.made).toBeCloseTo(company.made - made, 6)
  expect(report.calls).toBe(company.port.log.calls - calls)
  // At 30 hours the first news day came, and another two days later is still to come.
  expect(report.began.length).toBeGreaterThan(0)
  for (const { ago } of report.began) expect(ago).toBe(30)
})

test('every good, part and ship the news speaks of is there', () => {
  for (const { list } of [WORLD, REGION, HERE]) for (const story of list) for (const way of ['in', 'out', 'deep'] as const) for (const id of Object.keys(story[way] ?? {})) {
    expect(GOODS.some((good) => good.id === id), `${story.name}: ${id}`).toBe(true)
  }
})
