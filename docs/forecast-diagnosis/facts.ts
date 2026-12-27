import { readFileSync } from 'node:fs'
import { make } from './ports'
import { draw, says, OLD } from './draw'
const read = (f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
const own = [...read('runs1.jsonl'), ...read('runs2.jsonl')], far = read('runs3.jsonl')
const cases = [...['F', 'E-load', 'F+load', 'E', 'E+lift'].map((k) => [k, make(k, 1), own.filter((r) => r.kind === k)] as const), ...far.map((r) => [r.kind, draw(+r.kind.slice(1)).game, [r]] as const)]
const off: Record<string, number[][]> = {}
for (const [k, game, l] of cases) {
  const per = (key: string, by: number) => { const t = l.map((r: any) => r.real.lifts[key]); return t.some((x) => !(x?.[by] > 0)) ? 0 : t.reduce((a, x) => a + x[1], 0) / t.reduce((a, x) => a + x[by], 0) }
  const lifts = { outLorry: per('fetch lorry', 0), inLorry: per('stow lorry', 0), outTractor: per('fetch tractor', 0), inTractor: per('stow tractor', 0) }
  // runs1 noted no visits; what the same kind of port did in runs2 stands in for them.
  const like = k === 'E-load' ? 'F' : k === 'F+load' ? 'E' : k, seen = k.startsWith('#') ? l : own.filter((r) => r.kind === like && r.real.lifts['fetch lorry'][2])
  const visit = seen.reduce((a, r) => a + r.real.lifts['fetch lorry'][1], 0) / seen.reduce((a, r) => a + r.real.lifts['fetch lorry'][2], 0)
  const real = mean(l.map((r: any) => r.real.keeps)), rush = mean(l.map((r: any) => r.real.sums['yard busy'] / r.blocks)), stay = mean(l.map((r: any) => r.real.sums.taken * r.span / r.real.ships.length))
  const V: Record<string, any> = { old: {}, rule: { single: true, piles: true, ceil: true }, 'measured lifts': lifts, 'measured lifts+visits': { ...lifts, visit } }
  console.log(k.padEnd(7), `${game.port.def.id.slice(0, 9)}`.padEnd(10), `visit ${visit.toFixed(2)} real stay ${stay.toFixed(0)} rush ${(rush * 100).toFixed(0)} |`, Object.entries(V).map(([n, v]) => { const s = says(game, { ...OLD, ...v }); if (k !== '#40') (off[n] ??= []).push([k.startsWith('#') ? 1 : 0, s.keeps / real]); return `${n} ${(s.keeps / real).toFixed(2)} stay ${s.stay.toFixed(0)} rush ${(s.rush * 100).toFixed(0)}${s.piling ? ' PILING' : ''}` }).join(' | '), k === '#40' ? `unforced old ${(l[0].says.keeps / real).toFixed(2)}` : '')
}
for (const g of [0, 1]) for (const [n, l] of Object.entries(off)) { const o = l.filter(([a]) => a === g).map(([, x]) => x); console.log(g ? 'other ports without #40' : 'own', n, `mean error ${(100 * mean(o.map((x) => Math.abs(x - 1)))).toFixed(1)}% bias ${(100 * (mean(o) - 1)).toFixed(1)}% worst ${(100 * Math.max(...o.map((x) => Math.abs(x - 1)))).toFixed(0)}%`) }
