import { readFileSync } from 'node:fs'
import { make } from './ports'
import { says, OLD } from './draw'
const R = ['runs1.jsonl', 'runs2.jsonl'].flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)))
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, sd = (l: number[]) => Math.sqrt(l.reduce((a, b) => a + (b - mean(l)) ** 2, 0) / (l.length - 1))
const V: Record<string, any> = { old: {}, ceil: { ceil: true }, lifts: { single: true, piles: true, ceil: true }, all: { trips: true, single: true, piles: true, ceil: true } }
const base: any = {}
for (const k of ['F', 'E-load', 'F+load', 'E', 'E+lift']) {
  const l = R.filter((r) => r.kind === k).map((r) => r.real.keeps), g = make(k, 1)
  const row = Object.fromEntries(Object.entries(V).map(([n, v]) => [n, says(g, { ...OLD, ...v }).keeps])); if (k === 'F') Object.assign(base, row, { real: mean(l) })
  console.log(k.padEnd(7), `played ${mean(l).toFixed(0)} sd ${sd(l).toFixed(0)} se ${(sd(l) / Math.sqrt(l.length)).toFixed(0)} n ${l.length} | change from F: ${(mean(l) - base.real).toFixed(0)} |`, Object.entries(row).map(([n, v]) => `${n} ${(v as number).toFixed(0)} (${((v as number) - base[n]).toFixed(0)})`).join('  '))
}
