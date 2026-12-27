// The tools that judge the economy, held to a few plain truths. What they find of the game itself is no test: see `npm run economy:quick`.
import { expect, test } from 'vitest'
import { climb, founding } from '../src/sim/economy'
import { acquisitions, ladder } from './economy/candidates'
import type { Point } from './economy/course'
import { company, minutesADay, payback, saving } from './economy/metrics'
import { TARGETS } from './economy/targets'

// A port that makes more by the hour of play, up to a point.
const points: Point[] = Array.from({ length: 80 }, (_, n) => {
  const takes = 1000 * Math.min(60, n + 1)
  return { played: n / 4, day: 0, keeps: takes * 0.9, takes, clears: takes * 0.95, away: 0.5, trust: 100, money: 0, permits: 0, spent: 0, quay: 0, goods: 0, town: 0, lines: 1 }
})

test('a day is worth the hours open and half of those closed, as far as they are paid for', () => {
  // Two hours, five shut, an hour and a half, fifteen and a half shut of which eight count.
  expect(minutesADay('day 3.5h')).toBeCloseTo(60 * (3.5 + 0.5 * (5 + 8)))
  expect(minutesADay('always')).toBe(1440)
})

test('saving goes by the whole income of the purse that pays and what is in it, payback by what is added and nothing else', () => {
  const price = 600 * minutesADay('day 3.5h')
  expect(saving(price, 0, 100, 'day 3.5h')).toBeCloseTo(6)
  expect(saving(price, price / 2, 100, 'day 3.5h')).toBeCloseTo(3)
  expect(saving(price, price, 100, 'day 3.5h')).toBe(0)
  expect(payback(6000, 100)).toBeCloseTo(1)
  expect(payback(6000, 0)).toBe(Infinity)
})

test('a proposed ladder takes as long to save for at its foot and its top as was put in, whatever a port makes', () => {
  for (const rich of [1, 7]) {
    const list = points.map((one) => ({ ...one, keeps: one.keeps * rich }))
    const row = ladder({ row: 'cars', steps: 8, first: { played: 1, saving: 0.5 }, last: { played: 10, saving: 3 } }, list)
    expect(climb(row, 0) / (list[4].keeps * 60)).toBeCloseTo(0.5)
    expect(climb(row, 7) / (list[40].keeps * 60)).toBeCloseTo(3)
  }
})

test('proposed ports cost what makes the company wait as long as was put in, for as many ports as are asked for', () => {
  const waits = Array.from({ length: 24 }, (_, n) => 1 + n / 4)
  const sizes = waits.map((_, n) => (n % 3 ? 1 : 1.5))
  const made = acquisitions(points, waits, sizes, 'always')
  expect(made).toHaveLength(24)
  // Prices are looked at every ten minutes.
  for (const [n, { wait }] of made.entries()) expect(Math.abs(wait - waits[n])).toBeLessThan(0.01)
  // Asked for as plain prices they are paid on the same days, and today's are what the game asks.
  const again = company(points, sizes, 'always', (count) => made[count - 1].price * (1 - 1e-9))
  expect(again.map(({ day }) => day)).toEqual(made.map(({ day }) => day))
  for (const [n, { price }] of company(points, [1, 1, 1], 'always').entries()) expect(price).toBe(founding(n + 1, 1))
})

test('every aim says how firmly it is meant, and only those not decided have no figure', () => {
  for (const { says, status, from, to } of TARGETS) expect(from === undefined && to === undefined, says).toBe(status === 'undecided')
})
