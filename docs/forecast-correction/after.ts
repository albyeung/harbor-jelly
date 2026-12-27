// Looked at after the verdict and no part of it: how much of the gain hangs on single ports, and what a finer edge would have said.
import { port } from './ports'
import { read, says, outlook, before, mean } from './data'
const rows = read('held.jsonl'), k = (r: any) => (r.bins.at(-1)[0] - r.bins[4][0]) / r.count
const told = (r: any, how: any) => { const g = port(r.plan)!; g.port.every = (c: any) => (r.calls[c.id] ? r.count * 60 / r.calls[c.id] : 1e9); return says(g, how).keeps }
const L = rows.map((r) => ({ n: r.plan.n, buy: r.plan.buy, late: r.plan.stage === 'late', real: k(r), old: told(r, before), neu: told(r, outlook) }))
const e = (l: typeof L, w: 'old' | 'neu') => (100 * mean(l.map((x) => Math.exp(Math.abs(Math.log(x[w] / x.real))) - 1))).toFixed(1)
for (const [name, l] of [['late', L.filter((x) => x.late)], ['late without 219', L.filter((x) => x.late && x.n !== 219)], ['late without 219 and 226', L.filter((x) => x.late && x.n !== 219 && x.n !== 226)]] as const) console.log(name, 'income error old', e(l, 'old'), 'new', e(l, 'neu'), 'n', l.length)
const P = L.filter((x) => x.buy).map((x) => { const b = L.find((y) => y.n === x.n && !y.buy)!; return { name: `${x.n} ${x.buy}`, r: Math.log(x.real / b.real), o: Math.log(x.old / b.old), w: Math.log(x.neu / b.neu) } })
const q = (l: typeof P, w: 'o' | 'w') => (100 * mean(l.map((p) => Math.abs(p[w] - p.r)))).toFixed(1)
console.log('purchases', q(P, 'o'), q(P, 'w'), 'without 219 truckLoad', q(P.filter((p) => p.name !== '219 truckLoad'), 'o'), q(P.filter((p) => p.name !== '219 truckLoad'), 'w'))
for (const edge of [0.02, 0.03, 0.05]) { const c = (x: number, d = edge) => (x > d ? 1 : x < -d ? -1 : 0); console.log(`edge ${edge}: played good ${P.filter((p) => c(p.r) > 0).length} bad ${P.filter((p) => c(p.r) < 0).length}; right old ${P.filter((p) => c(p.o) === c(p.r)).length} new ${P.filter((p) => c(p.w) === c(p.r)).length} of ${P.length}`) }
