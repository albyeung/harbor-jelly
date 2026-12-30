// The sums behind the planner: what a plan would bring in if every ship were served, and how many points it takes. It says what would be, never what is best: that is for
// the player to find. (`docs/planner/plan.js` can search for the best plan. Only the tests and the balance work use it.)
import { GOODS } from './balance/goods'
import { PARTS } from './balance/parts'
import { SHIPS } from './balance/ships'
import type { Place } from './balance/world'
import { can, gasOf, kindOf, loadOf, pays, takes, trade, type Line, type News } from './port'

export const CARRIES = SHIPS.map((_, kind) => GOODS.map((__, good) => good).filter((good) => GOODS[good].ship === kind))

// Points of work for each part.
export function load(place: Place, news: News, lines: Line[]): number[] {
  return PARTS.map((_, part) => lines.reduce((sum, line) => {
    const kind = kindOf(line)
    return sum + line[2] * takes(kind, line[0], line[1], loadOf(place, news, kind), part) * place.need[part] * news.need[part]
  }, 0))
}
// What one fleet brings in an hour beside the others: both ways, the gas, and what is left. One that does not bring its gas earns nothing.
export function earns(place: Place, news: News, line: Line, lines: Line[]): { ways: [number, number], gas: number, net: number } {
  const kind = kindOf(line), big = loadOf(place, news, kind), way = (which: 0 | 1) => line[which] >= 0 ? line[2] * big * pays(place, news, which, line[which], trade(lines, which, line[which])) : 0
  const ways: [number, number] = [way(0), way(1)], gas = line[2] * gasOf(place, news, kind)
  return { ways, gas, net: Math.max(0, ways[0] + ways[1] - gas) }
}
export const takings = (place: Place, news: News, lines: Line[]): number => lines.reduce((sum, line) => sum + earns(place, news, line, lines).net, 0)
// Points put where they are needed, and what is left over to the fullest part. Never more than there are: if they do not reach, the emptiest parts go short.
export function deal(place: Place, news: News, lines: Line[], total: number): number[] {
  const work = load(place, news, lines), points = work.map((need) => {
    let own = 0
    while (can(own) * 1.02 < need) own++
    return own
  })
  const share = (part: number) => points[part] ? work[part] / can(points[part]) : work[part] ? 1e9 : 0
  let left = total - points.reduce((a, b) => a + b, 0)
  for (; left < 0; left++) points[points.reduce((least, own, part) => own > 0 && (least < 0 || share(part) < share(least)) ? part : least, -1)]--
  for (; left > 0; left--) points[points.reduce((most, _, part) => share(part) > share(most) ? part : most, 0)]++
  return points
}
// Parts that a ship of this plan cannot do without and that have no point at all: the good that needs it (-1: the ship herself) and the part.
export function missing(lines: Line[], points: number[]): [good: number, part: number][] {
  const found: [number, number][] = []
  for (const [comesIn, goesOut] of lines) {
    const kind = kindOf([comesIn, goesOut])
    PARTS.forEach((_, part) => {
      if (points[part] || takes(kind, comesIn, goesOut, 1, part) <= 0 || found.some((one) => one[1] === part)) return
      found.push([part === 0 ? -1 : takes(kind, comesIn, -1, 1, part) > 0 ? comesIn : goesOut, part])
    })
  }
  return found
}
