// PROPOSALS, and nothing the game knows of: prices as they would be if they followed from how long somebody is meant to save. No file of `src/` can reach this one.
// Two purses are never mixed. What is built at a port is paid by that port, out of what it keeps (after the company's share and wages). A new port is paid by the
// company, out of its share of what every port takes in at that stage. `prices.mjs` sets them beside today's.
//
// Only what these fit is priced by them. A ladder stays a first price and a growth a step (`Climb`), as today: only its two numbers are worked out. The
// first ladders of the quay are left as they are: they are paid back within hours and bought within minutes, and nothing measured speaks against them.
import type { Climb } from '../../src/sim/balance/prices'
import type { CITY_PRICES, GOODS_PRICES, TOWN_PRICES } from '../../src/sim/balance/prices'
import { company, type Founded } from './metrics'
import type { Point } from './course'

// Meant to be bought after so many hours of play, with so many hours of the port's own income saved for it. Hours of income come in while the game is open, and at
// its share while it is not (`minutesADay` in `metrics.ts` turns them into days).
export interface Aim { played: number; saving: number }
export interface Intent { row: keyof typeof GOODS_PRICES | keyof typeof TOWN_PRICES | keyof typeof CITY_PRICES; steps: number; first: Aim; last: Aim }

export const keepsAt = (points: Point[], played: number): number => points.reduce((at, one) => (one.played <= played + 1e-9 ? one : at)).keeps

// The ladder that takes so long to save for at its foot and at its top, at a port of size 1 that grows as `points` says.
export function ladder({ steps, first, last }: Intent, points: Point[]): Climb {
  const cost = ({ played, saving }: Aim) => saving * 60 * keepsAt(points, played)
  return { first: cost(first), step: steps > 1 ? (cost(last) / cost(first)) ** (1 / (steps - 1)) : 1 }
}

// Prices of ports that make the company wait so many days for each, by what all the ports it has by then bring it. As many waits as there are to be ports: nothing
// here takes ten for the end.
export const acquisitions = (points: Point[], waits: number[], sizes: number[], hours: string): Founded[] =>
  company(points, sizes, hours, (count, _size, purse, days) => (days + 1e-9 >= waits[count - 1] ? purse : Infinity))

// ---- What is put in for now. TODAY'S PACE, rounded, read off a course by the averages: so whatever differs from today's prices comes of the formula and is no new
// balance. To propose another pace change these, and nothing else. ----

const goods = (row: Intent['row'], first: Aim, last: Aim): Intent => ({ row, steps: 8, first, last })
export const INTENTS: Intent[] = [
  goods('cars', { played: 2.5, saving: 0.03 }, { played: 4.2, saving: 0.2 }),
  goods('medicine', { played: 3.5, saving: 0.15 }, { played: 5, saving: 0.35 }),
  goods('electronics', { played: 4.6, saving: 0.35 }, { played: 7, saving: 0.7 }),
  goods('luxury', { played: 6.5, saving: 0.7 }, { played: 10.7, saving: 1.4 }),
]
// Days of waiting for ports 2, 3, 4…: rising all the way to the seven that are aimed at, without today's jump at the seventh. PROVISIONAL.
export const WAITS = [1, 1.25, 1.75, 2.5, 3.5, 4.5, 5.5, 6.25, 7]
