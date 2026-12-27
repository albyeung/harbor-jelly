import { readFileSync } from 'node:fs'
import { make } from './ports'
import { draw, says, OLD } from './draw'
import { outlook, TRY } from './game/src/sim/outlook'
const read = (f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
const all = ['runs1.jsonl', 'runs2.jsonl', 'runs3.jsonl', 'runs4.jsonl'].flatMap(read)
const RULE = { ...OLD, single: true, piles: true, ceil: true }
const errs: Record<string, number[]> = {}
for (const k of [...new Set(all.map((r) => r.kind))] as string[]) {
  const l = all.filter((r) => r.kind === k), game = k.startsWith('#') ? draw(+k.slice(1)).game : make(k, 1)
  const lifts = mean(l.map((r) => Object.values(r.real.lifts).reduce((a: number, b: any) => a + b[0], 0))), span = l[0].span, B = l[0].blocks
  const busy = mean(l.map((r) => r.real.sums['yard busy'])), q = mean(l.map((r) => r.real.sums['yard waiting'])), rho = busy / B, s = busy * span / lifts, w = q * span / lifts
  const real = mean(l.map((r) => r.real.keeps)), a = says(game, OLD), b = says(game, RULE)
  Object.assign(TRY, RULE); const v = outlook(game, game.port), i = v.inner, tot = v.trips.reduce((x, t) => x + t.often, 0)
  const names = ['cranes', 'tractors', 'yardcranes', 'bays', 'room', 'lorries'], link = names.map((_, n) => v.trips.reduce((x, t, m) => x + t.often * i.final[m].links[n], 0) / tot)
  const time = v.trips.reduce((x, t, m) => x + t.often * i.final[m].time, 0) / tot
  if (k !== '#40') { const g = !k.startsWith('#') ? 'own' : l[0].seed && l[0].span < 2500 ? 'fresh' : 'first13'; for (const [n, x] of [['old', a], ['rule', b]] as const) { (errs[`${g} ${n} keeps%`] ??= []).push(100 * Math.abs(x.keeps / real - 1)); (errs[`${g} ${n} rush pts`] ??= []).push(100 * Math.abs(x.rush - rho)) } }
  console.log(k.padEnd(7), `blocks ${B} busy ${(rho * 100).toFixed(0)}% service ${s.toFixed(2)} wait real ${w.toFixed(1)} formula ${(Math.min(rho, .9) / (1 - Math.min(rho, .9)) / 2 * s).toFixed(1)} | rule says ${(b.rush * 100).toFixed(0)}% keeps ${(b.keeps / real).toFixed(2)} (old ${(a.keeps / real).toFixed(2)}) | work ${time.toFixed(0)} real ${mean(l.flatMap((r) => r.real.ships.map((x: any) => x.work))).toFixed(0)}: ${names.map((n, m) => `${n} ${link[m].toFixed(0)}`).join(' ')} | bays/block real ${l[l.length - 1].real.sums['bays lorries'] ? ((l[l.length - 1].real.sums['bays lorries'] + l[l.length - 1].real.sums['bays tractors']) / B).toFixed(2) : '-'}`)
}
for (const [k, l] of Object.entries(errs)) console.log(k.padEnd(24), mean(l).toFixed(1), `n ${l.length}`)
