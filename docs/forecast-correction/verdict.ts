// Holds both forecasts to what the ports kept back really did, by the marks set down in CRITERIA.md. node verdict.mjs <file.jsonl> [again.jsonl]
import { port } from './ports'
import { read, says, outlook, before, mean, stored } from './data'
declare const process: { argv: string[] }
const rows = read(process.argv[2]), again = process.argv[3] ? read(process.argv[3]) : []
const key = (r: any) => `${r.plan.n} ${r.plan.buy || '-'}`
const facts = (r: any) => { const at = r.warm / 5, [a, b] = [r.bins[at], r.bins.at(-1)], ships = r.ships.filter((s: any) => s[1] >= r.warm * 60), away = b[1] - a[1], good = ships.filter((s: any) => s[5] <= 1).length
  return { keeps: (b[0] - a[0]) / r.count, parts: [0, 1, 2].map((k) => (r.bins[at + 3 * k + 3][0] - r.bins[at + 3 * k][0]) / 15), boxes: (b[2] + b[3] - a[2] - a[3]) / r.count / 60, ships: ships.length * 60 / r.count, away: away * 60 / r.count, good: good / (ships.length + away), rush: r.sums['yard busy'] / r.blocks } }
// `came`: asked about the ships that were really due in that time, line by line, instead of what the timetable brings on average.
const told = (r: any, how: any, came: boolean) => { const g = port(r.plan)!, p = g.port, every = p.every.bind(p); if (came) p.every = (c) => (r.calls[c.id] ? r.count * 60 / r.calls[c.id] : 1e9); void every; return says(g, how) }
const HOW = { old: before, new: outlook } as Record<string, any>
const F = new Map(rows.map((r) => [key(r), { r, real: facts(r), said: Object.fromEntries(Object.entries(HOW).flatMap(([n, how]) => [[n, told(r, how, true)], [`${n} raw`, told(r, how, false)]])) as Record<string, ReturnType<typeof says>> }]))
const pct = (x: number) => (100 * (Math.exp(x) - 1))
const pairs = rows.filter((r) => r.plan.buy).map((r) => { const b = F.get(`${r.plan.n} -`)!, x = F.get(key(r))!, d = x.real.parts.map((p, k) => Math.log(p / b.real.parts[k]))
  return { name: key(r), stage: r.plan.stage, buy: r.plan.buy, real: Math.log(x.real.keeps / b.real.keeps), d, said: Object.fromEntries(Object.keys(x.said).map((n) => [n, Math.log(x.said[n].keeps / b.said[n].keeps)])) as Record<string, number> } })
// How far luck takes a comparison: the spread of its three quarters of an hour's thirds, taken together for all ports of a stage.
const noise = Object.fromEntries(['healthy', 'late'].map((stage) => { const l = pairs.filter((p) => p.stage === stage); return [stage, Math.sqrt(mean(l.map(({ d }) => d.reduce((a, x) => a + (x - mean(d)) ** 2, 0) / 2)) / 3)] }))
console.log(`luck in one comparison, one standard error: healthy ${pct(noise.healthy).toFixed(1)}%, late ${pct(noise.late).toFixed(1)}%`)
console.log('\nPORT AND PURCHASE'.padEnd(20), 'income played | old, new / played | in time played old new | yard cranes played old new | boxes old, new / played')
for (const [k, { real, said }] of F) console.log(k.padEnd(20), `${real.keeps.toFixed(0).padStart(7)} | ${(said.old.keeps / real.keeps).toFixed(2)} ${(said.new.keeps / real.keeps).toFixed(2)} | ${[real, said.old, said.new].map((x) => (x.good * 100).toFixed(0).padStart(3)).join(' ')} | ${[real, said.old, said.new].map((x) => (x.rush * 100).toFixed(0).padStart(3)).join(' ')} | ${(said.old.boxes / real.boxes).toFixed(2)} ${(said.new.boxes / real.boxes).toFixed(2)}${said.old.piling || said.new.piling ? ' PILING' : ''}`)
const kind = (x: number, edge: number) => (x > edge ? 'good' : x < -edge ? 'bad' : 'even')
const tally: Record<string, any> = {}
console.log('\nPURCHASE'.padEnd(20), 'played  old  new (% of income)')
for (const p of pairs) { const edge = Math.max(Math.log(1.02), 2 * noise[p.stage]), is = kind(p.real, edge)
  const calls = ['old', 'new'].map((n) => { const t = (tally[n] ??= { off: [], right: 0, clear: 0, clearRight: 0, trap: 0 }), says$ = kind(p.said[n], Math.log(1.02)); t.off.push(Math.abs(p.said[n] - p.real)); if (says$ === is) t.right++; if (is !== 'even') { t.clear++; if (says$ === is) t.clearRight++ } if (is === 'bad' && says$ === 'good') t.trap++; return says$ })
  console.log(p.name.padEnd(20), `${pct(p.real).toFixed(1).padStart(6)} ${pct(p.said.old).toFixed(1).padStart(6)} ${pct(p.said.new).toFixed(1).padStart(6)}   ${is}: ${calls.join(', ')}   (asked about the usual timetable ${pct(p.said['old raw']).toFixed(1)}, ${pct(p.said['new raw']).toFixed(1)})`) }
const all = [...F.values()], late = all.filter(({ r }) => r.plan.stage === 'late'), healthy = all.filter(({ r }) => r.plan.stage === 'healthy')
const off = (l: typeof all, n: string, f: (x: any) => number, log = true) => 100 * mean(l.map(({ real, said }) => (log ? Math.exp(Math.abs(Math.log(f(said[n]) / f(real)))) - 1 : Math.abs(f(said[n]) - f(real)))))
const M: Record<string, number[]> = {}
for (const n of ['old', 'new', 'old raw', 'new raw']) { (M['income late'] ??= []).push(off(late, n, (x) => x.keeps)); (M['income healthy'] ??= []).push(off(healthy, n, (x) => x.keeps)); (M['boxes, all'] ??= []).push(off(all, n, (x) => x.boxes)); (M['in time, points'] ??= []).push(off(all, n, (x) => x.good, false)); (M['yard cranes, points'] ??= []).push(off(all, n, (x) => x.rush, false)); (M['purchases, points'] ??= []).push(100 * mean(pairs.map((p) => Math.abs(p.said[n] - p.real)))) }
const kept = stored(1), S = (how: any, w: 'keeps' | 'boxes') => { const o = kept.map((c) => Math.exp(Math.abs(Math.log(says(c.game, how, true)[w] / c[w]))) - 1).sort((a, b) => a - b); return [100 * mean(o), 100 * o[o.length >> 1], o.filter((x) => x <= 0.25).length, o.length] }
const [so, sn, bo, bn] = [S(before, 'keeps'), S(outlook, 'keeps'), S(before, 'boxes'), S(outlook, 'boxes')]
console.log(`\nMEAN ERROR`.padEnd(24), 'old   new   (against the usual timetable: old  new)'); for (const [k, v] of Object.entries(M)) console.log(k.padEnd(23), v.map((x) => x.toFixed(1).padStart(5)).join(' '))
console.log(`stored ports kept back (${so[3]}): income ${so[0].toFixed(1)} > ${sn[0].toFixed(1)}, median ${so[1].toFixed(1)} > ${sn[1].toFixed(1)}, within a fifth ${so[2]} > ${sn[2]}; boxes ${bo[0].toFixed(1)} > ${bn[0].toFixed(1)}`)
for (const n of ['old', 'new']) { const t = tally[n]; console.log(`${n}: placed right ${t.right} of ${pairs.length}; of the ${t.clear} that clearly did good or harm ${t.clearRight}; harmful ones praised ${t.trap}`) }
for (const r of again) { const a = facts(r), b = F.get(key(r))!.real; console.log(`played again with other luck, same ships due: ${key(r)} income ${b.keeps.toFixed(0)} and ${a.keeps.toFixed(0)} (${pct(Math.log(a.keeps / b.keeps)).toFixed(1)}%), in time ${(b.good * 100).toFixed(0)} and ${(a.good * 100).toFixed(0)}`) }
const o = tally.old, w = tally.new, marks: [string, boolean][] = [
  ['1a purchases: mean error at least a fifth smaller', M['purchases, points'][1] <= 0.8 * M['purchases, points'][0]],
  ['1b purchases: at least as many placed right', w.right >= o.right],
  ['1c purchases: four in five of the clear ones right', w.clearRight >= 0.8 * w.clear],
  ['1d purchases: no more harmful ones praised', w.trap <= o.trap],
  ['2  income at late ports: smaller error', M['income late'][1] < M['income late'][0]],
  ['3a ordinary ports played: income no more than 1 point worse', M['income healthy'][1] <= M['income healthy'][0] + 1],
  ['3b ordinary ports stored: income and boxes no more than 1 point worse', sn[0] <= so[0] + 1 && bn[0] <= bo[0] + 1],
  ['4a yard cranes: smaller error', M['yard cranes, points'][1] < M['yard cranes, points'][0]],
  ['4b in time: no more than 1 point worse', M['in time, points'][1] <= M['in time, points'][0] + 1],
  ['4c boxes: no more than 1 point worse', M['boxes, all'][1] <= M['boxes, all'][0] + 1]]
console.log(''); for (const [name, ok] of marks) console.log(ok ? 'PASS' : 'FAIL', name)
