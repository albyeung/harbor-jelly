// The company of the new game: its clock, its money, its plan and its save (`src/sim/company.ts`).
import { expect, test } from 'vitest'
import { GOODS } from '../src/sim/balance/goods'
import { MOST_POINTS, PURSE, SHARE, SIZES, pointPrice, sizeOf } from '../src/sim/balance/growth'
import { HERE, REGION, WORLD } from '../src/sim/balance/news'
import { PARTS } from '../src/sim/balance/parts'
import { SHIPS } from '../src/sim/balance/ships'
import { BEAT, Company, FLEETS } from '../src/sim/company'
import { CARRIES, deal } from '../src/sim/plan'
import { CALM, type Line } from '../src/sim/port'
import { seeded } from '../src/sim/random'
import { STINTS, shipsOf } from '../src/sim/stint'

const HOUR = 3600_000
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
// Anything a player can do, by chance.
function fiddle(company: Company, roll: () => number): void {
  const any = (many: number) => Math.floor(roll() * many), line = any(company.lines.length)
  const moves = [
    () => company.buyPoint(), () => company.move(any(PARTS.length), 1), () => company.move(any(PARTS.length), -1), () => company.send(line, roll() < 0.6 ? 1 : -1),
    () => company.carry(line, roll() < 0.5 ? 0 : 1, any(GOODS.length + 1) - 1), () => company.addFleet(any(SHIPS.length)), () => company.dropFleet(line), () => company.split(line), () => company.undo(),
    () => company.buyVoucher(), () => company.useVoucher(), () => company.moveVoucher(any(3), any(GOODS.length)), () => company.takeBack(any(3)), () => company.looked(),
  ]
  moves[any(moves.length)]()
}
// The same, and now and then the plan is started or thrown away.
function play(company: Company, roll: () => number): void {
  fiddle(company, roll)
  if (roll() < 0.3) company.startPlan()
  else if (roll() < 0.05) company.revert()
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
      play(company, roll)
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
      expect(company.lines.length).toBeLessThanOrEqual(FLEETS)
      for (const [comesIn, goesOut, ships] of company.lines) {
        expect(comesIn !== goesOut && ships > 0 && Number.isInteger(ships * 4)).toBe(true)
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
    play(company, roll)
    company.advance(now += roll() * HOUR)
  }
  const again = Company.read(JSON.stringify(company))
  expect(JSON.stringify(again)).toBe(JSON.stringify(company))
  for (const one of [company, again]) one.advance(now + 80 * HOUR)
  expect(JSON.stringify(again)).toBe(JSON.stringify(company))
})

test('one kind of ship can come in several fleets, each with goods of its own', () => {
  const company = new Company(6, 0), kind = 3
  company.free = true
  while (company.points < MOST_POINTS) company.buyPoint()
  PARTS.forEach((_, part) => { while (company.placed[part] < 4 && company.spare) company.move(part, 1) })
  while (company.lines.length > 1) company.dropFleet(0)
  company.addFleet(kind)
  company.dropFleet(0)
  while (company.lines[0][2] < 6) company.send(0, 1)
  const whole = company.lines[0].slice()
  expect(company.split(0)).toBe(true)
  // Half of them carry something else now, both ways, and no more ships come than before.
  const [a, b] = company.lines
  expect([a[2], b[2]]).toEqual([3, 3])
  expect([a[0], a[1]]).toEqual([whole[0], whole[1]])
  expect(new Set([a[0], a[1], b[0], b[1]]).size).toBe(4)
  company.startPlan()
  company.advance(24 * HOUR)
  const { landed, sent } = company.port.log
  for (const [comesIn, goesOut] of [a, b]) {
    expect(landed[comesIn], GOODS[comesIn].name).toBeGreaterThan(40)
    expect(sent[goesOut], GOODS[goesOut].name).toBeGreaterThan(40)
  }
})

test('a good pays by all the ships that carry it: two fleets with the same goods make what one of both would', () => {
  const one = new Company(6, 0), two = new Company(6, 0)
  one.lines = [[CARRIES[3][0], CARRIES[3][1], 6]]
  two.lines = [[CARRIES[3][0], CARRIES[3][1], 4], [CARRIES[3][0], CARRIES[3][1], 2]]
  expect(two.expected).toBeCloseTo(one.expected, 9)
  // Other goods for some of them are worth more than more of the same.
  two.carry(1, 0, CARRIES[3][2])
  expect(two.pays(0, CARRIES[3][0], two.trade(0, CARRIES[3][0]))).toBeGreaterThan(one.pays(0, CARRIES[3][0], one.trade(0, CARRIES[3][0])))
})

test('a save from before there were fleets goes on as it would have', () => {
  const company = new Company(8, 0)
  company.advance(9 * HOUR)
  const old = JSON.parse(JSON.stringify(company)) as { version: number, port: { next: number[], plan: { lines: Line[] } } }, kinds = SHIPS.map((_, kind) => old.port.plan.lines.findIndex(([a, b]) => GOODS[Math.max(a, b)].ship === kind))
  old.version = 1
  old.port.next = kinds.map((line) => (line < 0 ? -1 : company.port.next[line]))
  const again = Company.read(JSON.stringify(old))
  for (const one of [company, again]) one.advance(40 * HOUR)
  expect(again.toJSON()).toEqual(company.toJSON())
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
      const loads = company.loads(), before = company.expected
      company.buyPoint()
      expect(company.size).toBe(sizeOf(from).size)
      // As much goes in and out as before, to the last crate.
      expect([company.loads(), company.expected]).toEqual([loads, before])
      // One more or one fewer comes to a whole number of ships again.
      company.lines.forEach((line, k) => {
        const [, , ships] = line
        if (company.send(k, 1)) expect(line[2]).toBe(Math.floor(ships) + 1)
        line[2] = ships
        if (company.send(k, -1)) expect(line[2]).toBe(Math.ceil(ships) - 1)
      })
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
      company.move(1, -1)
      company.startPlan()
      company.advance(6 * HOUR + k * 12_000)
      company.undo()
      company.startPlan()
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

test('a changed plan does nothing until it is started, and is still there after the game was closed', () => {
  const change = (company: Company) => {
    company.move(10, -1)
    company.move(1, 1)
    company.send(0, 3)
    company.addFleet(3)
  }
  const idle = new Company(4, 0), busy = new Company(4, 0)
  change(busy)
  const { lines, placed } = busy
  for (const one of [idle, busy]) one.advance(30 * HOUR)
  expect(JSON.stringify(busy.port)).toBe(JSON.stringify(idle.port))
  expect(busy.stint).toEqual(idle.stint)
  const again = Company.read(JSON.stringify(busy))
  expect([again.changed, again.lines, again.placed]).toEqual([true, lines, placed])
  again.startPlan()
  expect(again.changed).toBe(false)
  again.advance(31 * HOUR)
  expect(again.port.plan).toEqual({ lines: again.loads(), points: placed })
  // Or it is thrown away, and even that can be undone.
  busy.revert()
  expect([busy.changed, busy.lines]).toEqual([false, idle.lines])
  busy.undo()
  expect(busy.lines).toEqual(lines)
})

test('a plan is judged by the ships that were sent for under it, and by no others', () => {
  const company = new Company(9, 0), paid = new Map<number, number>(), roll = seeded(3)
  company.onShip = (ship) => { paid.set(ship.id, ship.paid) }
  let now = 0
  for (let k = 0; k < 25; k++) {
    for (let n = 0; n < 4 || !company.changed; n++) fiddle(company, roll)
    company.startPlan()
    company.advance(now += (0.02 + roll() * 9) * HOUR)
  }
  const all = [...company.stints, company.stint], { live } = company
  expect(company.stints.length).toBe(STINTS)
  for (const [k, stint] of all.entries()) {
    // Those of the next plan, and those that were still on their way when it was started, are left out.
    const own = [...paid].filter(([id]) => id > stint.last && (k === STINTS || id <= all[k + 1].last)).map(([, money]) => money), counted = stint.fleets.reduce((made, fleet) => made + fleet[4], 0)
    expect(shipsOf(stint)).toBeLessThanOrEqual(own.length)
    expect(stint.made).toBeLessThanOrEqual(sum(own) + 1e-6)
    if (k === STINTS) expect([shipsOf(stint), stint.made]).toEqual([own.length, expect.closeTo(sum(own), 6)])
    expect(counted).toBeCloseTo(stint.made, 6)
    expect(shipsOf(stint)).toBe(stint.perfect + sum(stint.faults.map(sum)))
    expect(shipsOf(stint)).toBeGreaterThan(0)
    PARTS.forEach((_, part) => expect(company.filled(stint, part)).toBeLessThan(1.6))
  }
  expect(live.ships).toBeLessThanOrEqual(shipsOf(company.stint))
})

test('a plan can be counted from now on without being changed, and one that no ship came under is forgotten', () => {
  const company = new Company(4, 0)
  company.advance(5 * HOUR)
  const { port, stint } = company, before = JSON.stringify(port)
  company.startPlan()
  expect(JSON.stringify(port)).toBe(before)
  expect(company.stints).toEqual([{ ...stint, to: company.beats }])
  expect(shipsOf(company.stint)).toBe(0)
  company.advance(6 * HOUR)
  expect(company.ran(company.stint)).toBeCloseTo(1, 2)
  expect(shipsOf(company.stint)).toBeGreaterThan(10)
  for (let k = 0; k < 5; k++) {
    company.send(0, 1)
    company.startPlan()
    company.advance(6 * HOUR + (k + 1) * 6000)
  }
  // Only the two that had ships.
  expect(company.stints.length).toBe(2)
})

test('a port that runs itself has one record for all that time, and leaves the plan on the table alone', () => {
  const company = new Company(4, 0)
  company.send(0, 2)
  const { lines, placed } = company
  company.advance(20 * 24 * HOUR)
  expect([company.stint.self, company.stints.length, company.stints[0].self]).toEqual([true, 1, false])
  expect(company.ran(company.stint)).toBeGreaterThan(17 * 24)
  expect(sum(company.stint.plan.placed)).toBe(company.points)
  expect(company.changed).toBe(true)
  // Bigger ships come by now, so fewer of them. Nothing else about it is another.
  expect(company.placed).toEqual(placed)
  expect(company.lines.map((line) => line.slice(0, 2))).toEqual(lines.map((line) => line.slice(0, 2)))
})

test('a save from before a plan had to be started goes on as it would have, and its plan is counted from there', () => {
  const company = new Company(8, 0)
  company.advance(9 * HOUR)
  const { stint: _, stints: __, lately: ___, ...old } = JSON.parse(JSON.stringify(company)) as ReturnType<Company['toJSON']>, again = Company.read(JSON.stringify({ ...old, version: 2 }))
  expect(again.changed).toBe(false)
  for (const one of [company, again]) one.advance(20 * HOUR)
  expect([again.made, JSON.stringify(again.port)]).toEqual([company.made, JSON.stringify(company.port)])
  expect(again.ran(again.stint)).toBeCloseTo(11, 2)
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
  expect(report.log.calls).toBe(company.port.log.calls - calls)
  // At 30 hours the first news day came, and another two days later is still to come.
  expect(report.began.length).toBeGreaterThan(0)
  for (const { ago } of report.began) expect(ago).toBe(30)
})

test('every good, part and ship the news speaks of is there', () => {
  for (const { list } of [WORLD, REGION, HERE]) for (const story of list) for (const way of ['in', 'out', 'deep'] as const) for (const id of Object.keys(story[way] ?? {})) {
    expect(GOODS.some((good) => good.id === id), `${story.name}: ${id}`).toBe(true)
  }
})
