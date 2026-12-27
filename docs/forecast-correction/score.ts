import { type Case, says, outlook, before, played, diagnosis, stored, mean, FIT } from './data'
export const cases = (): (Case & { boxes?: number })[] => [...diagnosis(), ...played('fit.jsonl', 'fit'), ...stored(0)]
const cap = (x: number, most: number) => Math.min(Math.abs(x), most)
export function rate(list: (Case & { boxes?: number })[], how: typeof outlook) {
  const rows = list.map((c) => { const gross = c.set.startsWith('stored'), s = says(c.game, how, gross); return { c, s, k: Math.log(s.keeps / c.keeps), b: c.boxes ? Math.log(s.boxes / c.boxes) : 0 } })
  const sets = [...new Set(list.map((c) => c.set))]
  const pairs = [...new Set(list.map((c) => c.pair).filter(Boolean))].flatMap((p) => { const l = rows.filter((r) => r.c.pair === p && !r.c.name.startsWith('#')); const [b, ...rest] = [l.find((r) => / -$/.test(r.c.name) || r.c.name === 'F')!, ...l.filter((r) => !(/ -$/.test(r.c.name) || r.c.name === 'F'))]; return b ? rest.map((r) => ({ name: r.c.name, real: Math.log(r.c.keeps / b.c.keeps), said: Math.log(r.s.keeps / b.s.keeps) })) : [] })
  // Every set counts alike, however many ports it has; what is bought counts beside what is taken.
  const loss = mean(sets.map((set) => mean(rows.filter((r) => r.c.set === set).map((r) => cap(r.k, 0.4) + (r.c.boxes ? cap(r.b, 0.3) : 0.3 * Math.abs(r.s.good - r.c.good!) + 0.3 * cap(Math.log(r.s.stay / r.c.stay!), 0.4) + 0.3 * Math.abs(r.s.rush - r.c.rush!)))))) + 0.5 * mean(pairs.map((p) => cap(p.real - p.said, 0.3)))
  return { rows, sets, pairs, loss }
}
export function tell(name: string, r: ReturnType<typeof rate>) {
  console.log(`${name}: loss ${r.loss.toFixed(4)}`)
  for (const set of r.sets) { const l = r.rows.filter((x) => x.c.set === set), k = l.map((x) => Math.exp(Math.abs(x.k)) - 1).sort((a, b) => a - b); console.log(`  ${set.padEnd(14)} n ${l.length} income off ${(100 * mean(k)).toFixed(1)}% median ${(100 * k[k.length >> 1]).toFixed(1)}% bias ${(100 * mean(l.map((x) => x.k))).toFixed(1)}%${l[0].c.boxes ? ` boxes off ${(100 * mean(l.map((x) => Math.abs(x.b)))).toFixed(1)}%  within 5% ${k.filter((x) => x <= 0.05).length} fifth ${k.filter((x) => x <= 0.25).length}` : ` in time ${(100 * mean(l.map((x) => Math.abs(x.s.good - x.c.good!)))).toFixed(0)} pts, busy ${(100 * mean(l.map((x) => Math.abs(x.s.rush - x.c.rush!)))).toFixed(0)} pts, stay ${(100 * mean(l.map((x) => Math.abs(Math.log(x.s.stay / x.c.stay!))))).toFixed(0)}%, ships ${(100 * mean(l.map((x) => Math.abs(Math.log(x.s.ships / x.c.ships!))))).toFixed(0)}%`}`) }
  console.log(`  purchases off by ${(100 * mean(r.pairs.map((p) => Math.abs(p.real - p.said)))).toFixed(1)}: ${r.pairs.map((p) => `${p.name} ${(100 * p.real).toFixed(0)}/${(100 * p.said).toFixed(0)}`).join(', ')}`)
}
export { outlook, before, FIT }
