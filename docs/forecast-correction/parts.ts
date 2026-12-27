// Each thing the new forecast works out on its way, beside what was measured of it.
import { port } from './ports'
import { read, says, outlook, mean, played, diagnosis, before } from './data'
for (const r of read('fit.jsonl')) { const g = port(r.plan)!, v = says(g, outlook), i = v.inner, t = g.port.contracts.map((id) => 1 / g.port.every(g.port.contract(id))), w = t.reduce((a, b) => a + b, 0)
  const avg = (f: (x: any) => number) => i.asks.reduce((a: number, x: any, n: number) => a + t[n] * f(x), 0) / w
  const V = Object.values(r.visits) as number[][], n = V.reduce((a, x) => a + x[0], 0), wait = V.reduce((a, x) => a + x[3], 0) / n
  console.log(`${r.plan.n} ${r.plan.buy || '-'}`.padEnd(18), `busy ${(i.rush * 100).toFixed(0)} / ${(r.sums['yard busy'] / r.blocks * 100).toFixed(0)}  wait ${avg((x) => x.queue).toFixed(1)} / ${wait.toFixed(1)}  visits/h ${(i.room * w * avg((x) => x.visits) * 3600).toFixed(0)} / ${(n / r.count * 60).toFixed(0)}  bays/block ${(i.room * w * avg((x) => x.held) / r.blocks).toFixed(2)} / ${((r.sums['bays lorries'] + r.sums['bays tractors']) / r.blocks).toFixed(2)}  tractors out ${(i.room * w * avg((x) => x.driven)).toFixed(1)} / ${r.sums['tractors busy'].toFixed(1)}`) }
for (const c of [...diagnosis(), ...played('fit.jsonl', 'fit')]) { const a = says(c.game, before), b = says(c.game, outlook); console.log(c.name.padEnd(18), `keeps old ${(a.keeps / c.keeps).toFixed(2)} new ${(b.keeps / c.keeps).toFixed(2)} | busy ${(c.rush! * 100).toFixed(0)}: ${(a.rush * 100).toFixed(0)} ${(b.rush * 100).toFixed(0)} | in time ${(c.good! * 100).toFixed(0)}: ${(a.good * 100).toFixed(0)} ${(b.good * 100).toFixed(0)} | stay ${c.stay!.toFixed(0)}: ${a.stay.toFixed(0)} ${b.stay.toFixed(0)}${a.piling || b.piling ? ' PILING' : ''}`) }
void mean
