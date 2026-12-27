import { KINDS, make } from './ports'
import { readFileSync } from 'node:fs'
import { outlook, TRY } from './game/src/sim/outlook'
import { keeps } from './game/src/sim/economy'
const runs = ['runs1.jsonl', 'runs2.jsonl'].flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)))
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
const VARIANTS: Record<string, Partial<typeof TRY>> = { now: {}, ceil: { ceil: true }, trips: { trips: true }, single: { single: true }, piles: { piles: true }, all: { ceil: true, trips: true, single: true, piles: true } }
console.log('played'.padEnd(60))
for (const kind of ['F', 'F+load', 'E-load', 'E', 'E+lift']) {
  const mine = runs.filter((r) => r.kind === kind), ships = mine.flatMap((r) => r.real.ships)
  const cycle = mean(mine.map((r) => r.real.sums.taken * r.span / r.real.ships.length))
  console.log(`${kind}: played keeps ${Math.round(mean(mine.map((r) => r.real.keeps)))} (n ${mine.length}) in time ${(100 * mean(ships.map((s) => +(s.used <= 1)))).toFixed(0)}% stay ${cycle.toFixed(0)} yard cranes ${(100 * mean(mine.map((r) => r.real.sums['yard busy'] / r.blocks))).toFixed(0)}% away/h ${mean(mine.map((r) => r.real.diverted)).toFixed(1)}`)
  const game = make(kind, 1), { port } = game
  for (const [name, set] of Object.entries(VARIANTS)) {
    Object.assign(TRY, { ceil: false, trips: false, single: false, piles: false }, set)
    const v = outlook(game, port), w = v.trips.reduce((a, t) => a + t.often, 0)
    console.log(`   ${name.padEnd(7)} keeps ${Math.round(keeps(v.pays, game.payroll(port)) * 60)} in time ${(v.prompt / (v.prompt + v.late) * 100).toFixed(0)}% stay ${(v.trips.reduce((a, t) => a + t.often * t.stay, 0) / w).toFixed(0)} yard cranes ${(v.inner.rush * 100).toFixed(0)}% away/h ${(v.diverted * 3600).toFixed(1)}`)
  }
}
