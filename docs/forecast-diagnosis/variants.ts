import { readFileSync } from 'node:fs'
import { make } from './ports'
import { draw, says, OLD } from './draw'
declare const process: { argv: string[] }
const read = (f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const V: Record<string, any> = { old: {}, trips: { trips: 1 }, single: { single: 1 }, piles: { piles: 1 }, ceil: { ceil: 1 }, 'lifts (single+piles+ceil)': { single: 1, piles: 1, ceil: 1 }, all: { trips: 1, single: 1, piles: 1, ceil: 1 } }
const cases: { name: string; game: any; keeps: number; onTime: number; rush: number; set: string }[] = []
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
const own = [...read('runs1.jsonl'), ...read('runs2.jsonl')]
const fold = (name: string, game: any, list: any[], set: string) => cases.push({ name, game, set, keeps: mean(list.map((r) => r.real.keeps)), onTime: mean(list.map((r) => r.real.ships.filter((s: any) => s.used <= 1).length / (r.real.ships.length + r.real.diverted))), rush: mean(list.map((r) => r.real.sums['yard busy'] / r.blocks)) })
for (const k of ['F', 'F+load', 'E-load', 'E', 'E+lift']) fold(k, make(k, 1), own.filter((r) => r.kind === k), 'own')
for (const f of process.argv.slice(2)) for (const r of read(f)) { const d = draw(+r.kind.slice(1)); fold(`${r.kind} ${d.about.split(' ')[0]}`, d.game, [r], r.blocks < 10 ? 'yokohama' : f === 'runs3.jsonl' ? 'others' : 'fresh') }
const off = (r: number) => Math.max(r, 1 / r)
console.log(''.padEnd(16), Object.keys(V).map((v) => v.slice(0, 7).padStart(8)).join(''))
const got = cases.map((c) => Object.values(V).map((v) => says(c.game, { ...OLD, ...v })))
cases.forEach((c, n) => console.log(c.name.padEnd(16), got[n].map((s) => (s.keeps / c.keeps).toFixed(2).padStart(8)).join('')))
for (const set of [...new Set(cases.map((c) => c.set)), 'every']) { const pick = cases.map((c, n) => [c, got[n]] as const).filter(([c]) => set === 'every' || c.set === set)
  Object.keys(V).forEach((v, k) => { const o = pick.map(([c, g]) => off(g[k].keeps / c.keeps)).sort((a, b) => a - b); console.log(set.padEnd(9), v.padEnd(28), `off by ${((mean(o) - 1) * 100).toFixed(1)}% on average, worst ${((o.at(-1)! - 1) * 100).toFixed(0)}%   in time off by ${(100 * mean(pick.map(([c, g]) => Math.abs(g[k].onTime - c.onTime)))).toFixed(0)} points   yard cranes by ${(100 * mean(pick.map(([c, g]) => Math.abs(g[k].rush - c.rush)))).toFixed(0)}`) }) }
