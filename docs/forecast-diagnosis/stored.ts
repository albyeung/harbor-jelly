import './game/test/playtest/browser'
import { readFileSync } from 'node:fs'
import { founded } from './game/test/ports'
import { outlook, TRY } from './game/src/sim/outlook'
const all = JSON.parse(readFileSync('game/bench/accuracy.json', 'utf8'))
const off = (r: number) => Math.max(r, 1 / r); let same = 0
const sets: Record<string, { a: number[]; b: number[] }> = {}
for (const [name, list] of Object.entries(all) as any) for (const { setup, was, arranged } of list) {
  const game = founded({ ...setup, others: [], ships: [] }), { port } = game; if (arranged) Object.assign(port, arranged); port.reliability = 100
  Object.assign(TRY, { ceil: false, trips: false, single: false, piles: false }); const a = outlook(game, port)
  Object.assign(TRY, { ceil: true, trips: true, single: true, piles: true }); const b = outlook(game, port)
  const { truckLoad: l, yardSpreader: s, trailer: t } = port.levels, ratio = b.pays / a.pays, boxes = b.boxes / a.boxes
  for (const key of [name, l || s ? 'touched' : 'untouched']) { const g = (sets[key] ??= { a: [], b: [] }); g.a.push(was.pays); g.b.push(was.pays * ratio) }
  if (Math.abs(ratio - 1) < 1e-9 && Math.abs(boxes - 1) < 1e-9) same++
  else console.log(`${name} ${setup.port} lines ${port.contracts.length} lorry ${l + 1} lift ${s + 1} tractor ${t + 1} gate ${port.levels.gate + 1}: pays ${was.pays.toFixed(3)} > ${(was.pays * ratio).toFixed(3)}  boxes ${was.boxes.toFixed(3)} > ${(was.boxes * boxes).toFixed(3)}${a.piling > 1e-9 ? ' piling' : ''}`)
}
console.log('unchanged', same)
for (const [k, { a, b }] of Object.entries(sets)) { const say = (l: number[]) => { const o = l.map(off).sort((x, y) => x - y); return `within 5% ${o.filter((x) => x <= 1.05).length} fifth ${o.filter((x) => x <= 1.25).length} median ${o[o.length >> 1].toFixed(3)} worst ${o.at(-1)!.toFixed(2)}` }; console.log(k, a.length, '|', say(a), '|', say(b)) }
