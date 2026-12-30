// How the first hour, days and weeks of the new game go for two kinds of player, by the real rules: `npm run bench:planner`, or with
// VITE_PLAYER=sharp or plain before it for one of them.
// `sharp` makes the best plan there is on paper each time. `plain` puts points where the port looks full, and sends for more ships while there is room.
import { createRequire } from 'node:module'
import { test } from 'vitest'
import { MOST_POINTS } from '../src/sim/balance/growth'
import { BEAT, Company } from '../src/sim/company'
import { busy, kindOf, since, takes, type Line } from '../src/sim/port'
import { takings } from '../src/sim/plan'

const open = createRequire(import.meta.url), P = open('../docs/planner/plan.js'), M = open('../docs/planner/model.js'), J = open('../docs/planner/prices.json')
M.setPrices(J.price)
M.setGas(J.gas)
const HOUR = 3600_000, SEEDS = [1, 2, 3]
// One of the two by itself, or both.
const ONLY = import.meta.env.VITE_PLAYER as string | undefined
const middle = (list: number[]) => list.slice().sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)]

function sharp(c: Company): void {
  const best = P.most(P.ctx(c.site, c.days, { points: c.points }), { runs: 2, seed: c.points })
  c.lines = best.l.map((line: Line) => [line[0], line[1], Math.max(1, Math.round(line[2] / c.size))])
  c.placed = P.deal(P.ctx(c.site, c.days, { points: c.points }), best.l)
  c.startPlan()
}
let was = new Map<Company, ReturnType<Company['toJSON']>['told']>()
function plain(c: Company): void {
  const log = was.has(c) ? since(c.port.log, was.get(c)!) : c.port.log, use = busy(log, c.placed, c.site, c.days)
  was.set(c, structuredClone(c.port.log))
  const turned = log.turned.indexOf(Math.max(...log.turned)), fullest = use.indexOf(Math.max(...use))
  while (c.spare) c.move(log.gone > log.calls * 0.05 ? turned : fullest, 1)
  if (log.calls && log.perfect / log.calls < 0.93) {
    const part = log.gone ? turned : fullest, k = c.lines.map((line, i) => [line[2] * takes(kindOf(line), line[0], line[1], 1, part), i]).sort((a, b) => b[0] - a[0])[0][1]
    c.send(k, -1)
  } else if (use.every((share, part) => !c.placed[part] || share < 0.85)) {
    const makes = (lines: Line[]) => takings(c.site, c.days, lines.map((line): Line => [line[0], line[1], line[2] * c.size]))
    const gain = c.lines.map((line, i) => [makes(c.lines.map((one, j): Line => i === j ? [one[0], one[1], one[2] + 1] : one)) - makes(c.lines), i]).sort((a, b) => b[0] - a[0])[0]
    c.send(gain[1], 1)
  }
  c.startPlan()
}
// At it for the first two hours, then a look every five hours while awake.
const at = (minute: number) => minute < 120 || (minute % 1440 < 960 && minute % 300 === 0)

for (const [name, play, days] of ([['sharp', sharp, 7], ['plain', plain, 28]] as const).filter(([name]) => !ONLY || name === ONLY)) {
  test(name, () => {
    was = new Map()
    const games = SEEDS.map((seed) => {
      const c = new Company(seed, 0), bought: number[] = [], points: Record<string, number> = {}, first: Record<string, number> = {}, pay: Record<string, number> = {}
      let ships = 0, quiet = 0, last = 0
      c.onShip = ({ paid }) => {
        const minute = c.beats * BEAT / 60_000
        ships++
        if (minute < 120) quiet = Math.max(quiet, minute - last)
        last = minute
        if (paid) first.paid ??= minute
      }
      for (let minute = 0; minute <= days * 1440; minute++) {
        c.advance(minute * 60_000)
        if (at(minute)) {
          let more = 0
          while (c.points < MOST_POINTS && c.buyPoint()) {
            more++
            bought.push(minute)
          }
          if (more || (play === plain && minute % (minute < 120 ? 15 : 300) === 0)) play(c)
        }
        if (minute === 60) first.ships = ships
        for (const h of [1, 2, 8, 24, 48, 72, 168, 336, 672]) if (minute === h * 60) {
          points[h] = c.points
          pay[h] = c.hours.at(-1)!
        }
      }
      const waits = [0, ...bought.filter((m) => m <= 60), 60]
      return { points, pay, first, quiet, ten: bought.filter((m) => m <= 10).length, half: bought.filter((m) => m <= 30).length, hour: bought.filter((m) => m <= 60).length, wait: Math.max(...waits.slice(1).map((m, k) => m - waits[k])), run: c.port.run, happy: c.port.log.perfect / c.port.log.calls }
    })
    const mid = (of: (game: (typeof games)[number]) => number) => middle(games.map(of))
    console.log(`${name}: first money ${mid((g) => g.first.paid).toFixed(1)} min, ships in hour one ${mid((g) => g.first.ships)}, longest time without a ship in two hours ${mid((g) => g.quiet).toFixed(0)} min; points bought in 10 min ${mid((g) => g.ten)}, 30 min ${mid((g) => g.half)}, 1 h ${mid((g) => g.hour)}, longest wait for one ${mid((g) => g.wait)} min; perfect ships ${(mid((g) => g.happy) * 100).toFixed(0)}%`)
    console.log(`  points after ${Object.keys(games[0].points).map((h) => `${h} h ${mid((g) => g.points[h])}`).join(', ')}; made in that hour ${Object.keys(games[0].pay).map((h) => `$${(mid((g) => g.pay[h]) / 1000).toFixed(1)}M`).join(', ')}`)
  }, HOUR)
}
