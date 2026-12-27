// What is measured of a course of play, whatever anybody hopes it to be: the aims are in `targets.ts`.
import { AWAY } from '../../src/sim/balance/pay'
import { companyCut, founding, paidAway } from '../../src/sim/economy'
import { HOURS } from '../playtest/mind'
import type { Point, Result } from './course'

const HOUR = 3600
const DAY = 86400

// ---- Time to save, and time to pay back: two different things. ----

// Days until a sum is there, for a purse that takes in so much a minute while the game runs and is filled by time away as well. What is in it already counts.
export const saving = (price: number, purse: number, aMinute: number, hours: string): number => Math.max(0, price - purse) / Math.max(1e-9, aMinute * minutesADay(hours))
// Hours of the game running until a step has brought in what it cost. Never the same as the time it was saved for: that goes by the whole income, this by what is added.
export const payback = (price: number, more: number): number => (more > 0 ? price / more / 60 : Infinity)

// What a day comes to, in minutes of a port's running: those the game is open, and its share of those it is closed, as far as they are paid for.
export function minutesADay(hours: string, share = AWAY.share): number {
  const { turns } = HOURS[hours]
  if (!turns.length) return DAY / 60
  const [open, away, all] = turns.reduce(([a, b, c], [on, off]) => [a + on, b + paidAway(off), c + on + off], [0, 0, 0])
  return ((open + share * away) / 60) * (DAY / all)
}

// ---- One port ----

export interface Growth {
  // Day (counted from 1) and hours of play when goods yard and town were complete, if they were. A mark on the way, and no measure of a port being finished.
  complete: { day: number; played: number } | null
  // When something was last bought that pays for itself soon, and what is left in the purse at the end.
  last: { day: number; played: number }
  unspent: number
  ends: number
  halfway: Record<'income' | 'play' | 'money', { played: number; keeps: number; takes: number }> | null
  // The longest wait between two things bought, in hours of play, until the last of them.
  dry: number
}
export function growth({ points, buys, course: { start } }: Result): Growth {
  const list = points[start]
  const end = list.at(-1)!
  const full = Math.max(...list.map(({ goods }) => goods))
  const town = Math.max(...list.map((one) => one.town))
  const done = list.find((one) => one.goods === full && one.town === town && full >= 32)
  const own = buys.filter(({ port }) => port === start)
  const grown = own.filter(({ goal }) => goal === 'growth').at(-1) ?? own.at(-1)!
  const at = (test: (one: Point) => boolean) => {
    const { played, keeps: left, takes } = list.find(test)!
    return { played, keeps: left, takes }
  }
  return {
    complete: done ? { day: Math.floor(done.day) + 1, played: done.played } : null, last: { day: Math.floor(grown.day) + 1, played: grown.played }, unspent: end.money, ends: end.keeps,
    halfway: done ? {
      income: at((one) => one.takes >= done.takes / 2), play: at((one) => one.played >= done.played / 2), money: at((one) => one.spent >= done.spent / 2),
    } : null,
    dry: Math.max(0, ...own.slice(1).map((one, n) => one.played - own[n].played)),
  }
}

// ---- The company ----

// When a company could found its ports, if each grows as the one measured did, held at what that one made last. `sizes` are the sizes of the ports to come, in
// the order they are founded, as many as wanted; `price` is asked for each, so other prices can be tried without touching the game's. It is told as well what
// the purse holds and how many days it has been filling.
// It is a sum and not a course of play: past the days measured it is a guess, and says so by how far it goes.
export interface Founded { port: number; day: number; wait: number; price: number }
export function company(points: Point[], sizes: number[], hours: string, price: (count: number, size: number, purse: number, days: number) => number = founding, most = 200): Founded[] {
  const at = (since: number): Point => points[Math.min(points.length, points.findIndex(({ played: then }) => then > since + 1e-9) >>> 0) - 1] ?? points[0]
  const { turns } = HOURS[hours]
  const ports = [{ since: 0, size: 1 }]
  const out: Founded[] = []
  let [purse, played, elapsed, last] = [0, 0, 0, 0]
  const comes = (of: (one: Point) => number) => ports.reduce((sum, { since, size }) => sum + of(at((played - since) / HOUR)) * size, 0) / 60
  for (let turn = 0; out.length < sizes.length && elapsed < most * DAY; turn++) {
    const [open, shut] = turns.length ? turns[turn % turns.length] : [DAY, 0]
    for (let left = open; left > 0; left -= 600) {
      const next = sizes[out.length]
      const cost = next === undefined ? Infinity : price(ports.length, next, purse, (elapsed - last) / DAY)
      if (purse >= cost) {
        purse -= cost
        ports.push({ since: played, size: next })
        out.push({ port: ports.length, day: elapsed / DAY + 1, wait: (elapsed - last) / DAY, price: cost })
        last = elapsed
      }
      const span = Math.min(600, left)
      purse += companyCut(comes(({ takes }) => takes)) * span
      played += span
      elapsed += span
    }
    purse += companyCut(comes(({ clears, away }) => clears * away)) * paidAway(shut)
    elapsed += shut
  }
  return out
}
