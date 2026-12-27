import { readFileSync } from 'node:fs'
for (const r of readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse)) {
  const f = (x, d = 1) => x.toFixed(d), at = r.warm / 5, end = r.bins.at(-1), from = r.bins[at], h = r.count / 60
  const five = r.bins.slice(1).map((b, k) => (b[0] - r.bins[k][0]) / 5000)
  const ships = r.ships.filter((s) => s[1] >= r.warm * 60), lifts = Object.values(r.visits).reduce((a, v) => a + v[1], 0), B = r.blocks
  const s = r.sums['yard busy'] * r.count * 60 / lifts
  console.log(`${r.plan.n} ${r.plan.buy || 'as it is'} | ${r.about}\n   keeps ${f((end[0] - from[0]) / r.count / 1000)}k; by 5 min ${five.map((x) => f(x, 0)).join(' ')}; imports ${r.bins.map((b) => b[6]).join(' ')}`)
  console.log(`   ships/h ${f(ships.length / h)} away/h ${f((end[1] - from[1]) / h)} in time ${f(100 * ships.filter((x) => x[5] <= 1).length / ships.length, 0)}% taken ${f(r.sums.taken, 2)} queue ${f(r.sums.queue, 2)} busy ${f(r.sums['yard busy'] / B * 100, 0)}% s ${f(s, 2)} knots ${r.knots}  bays/block lorries ${f(r.sums['bays lorries'] / B, 2)} tractors ${f(r.sums['bays tractors'] / B, 2)}`)
  console.log('   ' + Object.entries(r.visits).map(([k, [n, l, b, w, d]]) => `${k}: ${f(b / n, 2)} a visit, ${f(b / l, 2)} a lift, first lift after ${f(w / n)} s`).join(' | '))
}
