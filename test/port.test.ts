// The port of the new game (`src/sim/port.ts`). It was worked out in a mockup first, which lies in `docs/planner/` as it was: what one makes the other has to make.
import { createRequire } from 'node:module'
import { expect, test } from 'vitest'
import { GOODS } from '../src/sim/balance/goods'
import { HERE, REGION, WORLD } from '../src/sim/balance/news'
import { MALAGA } from '../src/sim/balance/world'
import { news, teller } from '../src/sim/news'
import { deal } from '../src/sim/plan'
import { HOUR, RULES, adopt, newPort, regrow, step, type Line, type News, type Plan, type PortState } from '../src/sim/port'
import { seeded } from '../src/sim/random'

const load = createRequire(import.meta.url)
const MODEL = load('../docs/planner/model.js'), MOCK = load('../docs/planner/world.js'), PRICES = load('../docs/planner/prices.json')
MODEL.setPrices(PRICES.price)
MODEL.setGas(PRICES.gas)

const DAY = 24 * HOUR
const PAIRS = GOODS.map((_, kind) => GOODS.map((__, good) => good).filter((good) => GOODS[good].ship === kind)).filter((goods) => goods.length)
// A plan somebody might have: some kinds of ship with goods that fit them, and points about where they are needed.
function somePlan(roll: () => number, points: number): Plan {
  const kinds = PAIRS.map((goods) => [roll(), goods] as const).sort((a, b) => a[0] - b[0]).slice(0, 1 + Math.floor(roll() * Math.min(5, points / 6))).map(([, goods]) => goods)
  const lines = kinds.map((goods): Line => {
    const comesIn = roll() < 0.1 ? -1 : goods[Math.floor(roll() * goods.length)], rest = goods.filter((good) => good !== comesIn)
    return [comesIn, comesIn >= 0 && roll() < 0.1 ? -1 : rest[Math.floor(roll() * rest.length)], 1 + Math.floor(roll() * points / kinds.length / 1.5)]
  })
  return { lines, points: deal(MALAGA, news([]), lines, points) }
}
const someNews = (roll: () => number): News => news([WORLD, REGION, HERE].map(({ list }) => list[Math.floor(roll() * list.length)]))
// What came to the port, less what left it and what is there: nothing, good by good.
const balance = ({ log, wait, free, ready }: PortState): number[] =>
  GOODS.map((_, good) => log.landed[good] - log.left[good] + log.came[good] - log.sent[good] - wait[good] - free[good] - ready[good])

test('it makes what the mockup makes, to the cent, whatever the plan, the news and the changes', () => {
  const { book, berths } = RULES
  Object.assign(RULES, { book: MODEL.RULES.book, berths: 99 })
  try {
    let money = 0
    for (let game = 0; game < 24; game++) {
      const roll = seeded(game * 101 + 7), points = 8 + Math.floor(roll() * 43), ours = newPort(game), mock = MODEL.newPort(game)
      let plan = somePlan(roll, points), days = someNews(roll), theirs = { l: plan.lines, lv: plan.points }
      adopt(ours, plan)
      for (let day = 0; day < 6; day++) {
        if (day && roll() < 0.4) {
          const next = somePlan(roll, points)
          MODEL.turn(mock, plan.points)
          adopt(ours, next, plan.points)
          plan = next
          theirs = { l: plan.lines, lv: plan.points }
        }
        if (roll() < 0.5) days = someNews(roll)
        for (let k = 0; k < DAY; k++) {
          MODEL.step(mock, MALAGA, theirs, { ...days, wait: 1 })
          MODEL.turned(mock, theirs)
          step(ours, MALAGA, days)
        }
        expect(ours.cash, `game ${game}, day ${day}`).toBeCloseTo(mock.cash, 3)
        expect([ours.run, ours.stamps, ours.log.calls, ours.log.perfect, ours.log.gone]).toEqual([mock.run, mock.stamp, mock.log.calls, mock.log.perfect, mock.log.gone])
      }
      money += ours.cash
    }
    expect(money).toBeGreaterThan(1e6)
  } finally {
    Object.assign(RULES, { book, berths })
  }
})

test('the news of Málaga is the news of the mockup', () => {
  for (const [ours, theirs, seed] of [[WORLD, MOCK.WORLD, 5], [REGION, MOCK.REGION, 6], [HERE, MOCK.HERE, 7]] as const) {
    const [a, b] = [teller(seed, ours), MOCK.teller(seed, theirs, 30)]
    for (let hour = 0; hour < 3000; hour += 7) {
      expect([a(hour).story.name, a(hour).ends]).toEqual([b(hour).e.name, b(hour).end])
      const { wait: _, ...rest } = MOCK.news([b(hour).e])
      expect(news([a(hour).story])).toEqual(rest)
    }
  }
  const place = MOCK.ports()[0]
  for (const key of ['buys', 'sells', 'need', 'big'] as const) MALAGA[key].forEach((value, k) => expect(value).toBeCloseTo(place[key][k], 3))
})

test('no load is made or lost between ship, land and gate, and nothing gets stuck or stops being a number', () => {
  for (let game = 0; game < 14; game++) {
    const roll = seeded(game + 900), port = newPort(game)
    let plan = somePlan(roll, 8 + Math.floor(roll() * 43)), days = someNews(roll)
    adopt(port, plan)
    for (let k = 0; k < 5 * DAY; k++) {
      if (roll() < 1 / 400) {
        const next = somePlan(roll, 8 + Math.floor(roll() * 43))
        adopt(port, next, plan.points)
        plan = next
      }
      if (roll() < 1 / 2000) days = someNews(roll)
      const before = port.cash
      step(port, MALAGA, days)
      expect(port.cash).toBeGreaterThanOrEqual(before)
      if (k % 97) continue
      balance(port).forEach((off, good) => expect(Math.abs(off), GOODS[good].name).toBeLessThan(1e-6))
      // JSON writes what is no number as null, and only `turn` may be that.
      expect(JSON.stringify({ ...port, turn: 0 })).not.toContain('null')
      expect(port.berth.length).toBeLessThanOrEqual(RULES.berths)
      for (const ship of [...port.queue, ...port.berth]) expect(port.t - ship.at).toBeLessThan(ship.due * 2 + 50)
      expect(port.run).toBeLessThanOrEqual(100)
    }
  }
})

test('when ships grow, what is on the ground and at sea stays what it was', () => {
  const port = newPort(3), plan = somePlan(seeded(4), 20)
  adopt(port, plan)
  for (let k = 0; k < DAY; k++) step(port, MALAGA, news([]))
  const goods = ({ wait, free, ready, berth }: PortState) => GOODS.map((_, good) => wait[good] + free[good] + ready[good] + berth.reduce((sum, ship) => sum + (ship.in === good ? ship.left : 0), 0))
  const before = goods(port)
  regrow(port, 2)
  goods(port).forEach((load, good) => expect(load * 2).toBeCloseTo(before[good], 9))
})

test('a saved port goes on exactly as it would have', () => {
  const roll = seeded(77), port = newPort(8), plan = somePlan(roll, 30)
  adopt(port, plan)
  for (let k = 0; k < DAY; k++) step(port, MALAGA, news([]))
  adopt(port, somePlan(roll, 30), plan.points)
  for (let k = 0; k < 20; k++) step(port, MALAGA, news([]))
  const again = JSON.parse(JSON.stringify(port)) as PortState
  for (let k = 0; k < 2 * DAY; k++) for (const one of [port, again]) step(one, MALAGA, news([]))
  expect(again).toEqual(port)
})
