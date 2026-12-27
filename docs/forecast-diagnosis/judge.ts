import { readFileSync } from 'node:fs'
import { draw, says, OLD, NEW } from './draw'
declare const process: { argv: string[] }
const off = (r: number) => Math.max(r, 1 / r), A: number[] = [], B: number[] = []
for (const r of process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))).sort((x, y) => +x.kind.slice(1) - +y.kind.slice(1))) {
  const { game, about } = draw(+r.kind.slice(1)), a = says(game, OLD), b = says(game, NEW), real = r.real, ships = real.ships
  // Ships turned away count as not in time, as they do in the forecasts.
  const onTime = ships.filter((s: any) => s.used <= 1).length / (ships.length + real.diverted), wages = real.wages
  A.push(a.keeps / real.keeps); B.push(b.keeps / real.keeps)
  console.log(`${r.kind.padStart(3)} ${about}\n     keeps ${Math.round(real.keeps)}  old ${Math.round(a.keeps)} ${(a.keeps / real.keeps).toFixed(2)}  new ${Math.round(b.keeps)} ${(b.keeps / real.keeps).toFixed(2)}   in time ${(onTime * 100).toFixed(0)}%  ${(a.onTime * 100).toFixed(0)}%  ${(b.onTime * 100).toFixed(0)}%   yard cranes ${(real.sums['yard busy'] / r.blocks * 100).toFixed(0)}%  ${(a.rush * 100).toFixed(0)}%  ${(b.rush * 100).toFixed(0)}%   stay ${(real.sums.taken * r.span / ships.length).toFixed(0)}  ${a.stay.toFixed(0)}  ${b.stay.toFixed(0)}   away/h ${(real.diverted * 3600 / r.span).toFixed(0)}  ${a.away.toFixed(0)}  ${b.away.toFixed(0)}`)
}
for (const [k, l] of [['old', A], ['new', B]] as const) { const o = l.map(off).sort((x, y) => x - y); console.log(k, `within 5% ${o.filter((x) => x <= 1.05).length}, 10% ${o.filter((x) => x <= 1.1).length}, a fifth ${o.filter((x) => x <= 1.25).length} of ${o.length}; median ${o[o.length >> 1].toFixed(2)}, worst ${o.at(-1)!.toFixed(2)}; mean ratio ${(l.reduce((x, y) => x + y, 0) / l.length).toFixed(2)}`) }
