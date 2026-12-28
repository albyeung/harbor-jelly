// The 770 hours taken apart: what each single quay step costs, what it adds, and in how many hours of running it pays for itself. Worked out with the
// game's own averages for a small port with the goods yard and the town complete; nothing is played.
//   node ladder.mjs [most]   starts from every quay step that costs no more than `most` (10 million, the start of the 770 hours)
import '../../test/playtest/browser'
import { writeFileSync } from 'node:fs'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
const chain = UPGRADES.map((u) => u.id).filter((i) => i !== 'gang' && i !== 'tools')
const side = [...GOODS.map((g) => g.id), ...TOWN.map((t) => t.id)] as UpgradeId[]
const rich = (p: Port) => { p.money = 1e15; p.permits = 1e6 }
const fresh = (): [Game, Port] => { const g = new Game(); g.save = () => {}; const p = g.ports.find((q) => q.def.id === 'portland')!; for (const q of g.ports) q.owned = q === p; g.active = g.ports.indexOf(p); p.reliability = 99; return [g, p] }
function fill(g: Game, p: Port, ids: UpgradeId[], most = Infinity): number {
  let spent = 0
  for (let go = true; go;) { go = false; for (const id of ids) { rich(p); const { cash } = g.price(p, id); if (cash <= most && g.canBuy(p, id)) { g.buy(p, id); spent += cash; go = true } } }
  return spent
}
const pays = (g: Game, p: Port) => outlook(g, p).pays * 60
// The best lines and sailings, from none (`cold`) or from those it has.
function lines(g: Game, p: Port, cold = false): number {
  if (cold) { p.contracts = [p.def.contracts[0].id]; p.sailings = {} }
  for (let n = 0; n < 40; n++) {
    let b = pays(g, p) * 1.0005, pick: null | (() => void) = null
    const was = p.contracts, s = { ...p.sailings }
    const look = (act: () => void) => { act(); const v = pays(g, p); if (v > b) { b = v; pick = act } p.contracts = was; p.sailings = s }
    for (const c of p.def.contracts) {
      if (!was.includes(c.id)) { if (p.canSign(c.id)) look(() => { p.contracts = [...was, c.id] }) }
      else { look(() => { p.contracts = was.filter((i) => i !== c.id) }); for (const l of [0, 1, 2]) if ((s[c.id] ?? 1) !== l) look(() => { p.sailings = { ...s, [c.id]: l } }) }
    }
    if (!pick) break
    ;(pick as () => void)()
  }
  return pays(g, p)
}
const most = Number(process.argv[2] ?? 1e7)
const [g, p] = fresh()
let spent = fill(g, p, chain, most); fill(g, p, side)
let base = Math.max(lines(g, p, true), 0)
const begin = { ...p.levels }, startIncome = base, startSpent = spent
const keep = () => ({ l: { ...p.levels }, c: p.contracts, s: { ...p.sailings }, text: JSON.stringify(p.toJSON()) })
const back = (k: ReturnType<typeof keep>) => { p.restore(JSON.parse(k.text)); p.owned = true; p.reliability = 99; rich(p) }
const value = (id: UpgradeId) => { const k = keep(); rich(p); const { cash } = g.price(p, id); g.buy(p, id); const fixed = pays(g, p), v = lines(g, p); back(k); return { cash, fixed, v } }
const rows: Record<string, unknown>[] = []
// Every step that is left, on its own, from where the 770 hours begin.
const first = new Map<string, number>()
for (const id of chain) { rich(p); if (g.canBuy(p, id)) first.set(id, value(id).v - base) }
// And in the order in which each next one pays back soonest.
for (let n = 1; ; n++) {
  let best: { id: UpgradeId; cash: number; v: number; fixed: number } | null = null, score = -Infinity
  for (const id of chain) { rich(p); if (!g.canBuy(p, id)) continue; const r = value(id); const s = (r.v - base) / r.cash > 1e-9 ? (r.v - base) / r.cash : -r.cash * 1e-12; if (s > score) { score = s; best = { id, ...r } } }
  if (!best) break
  rich(p); g.buy(p, best.id); const now = lines(g, p); spent += best.cash
  rows.push({ n, id: best.id, level: p.levels[best.id], of: p.maxLevel(best.id), cash: best.cash, alone: p.levels[best.id] === begin[best.id] + 1 ? first.get(best.id) ?? null : null, gain: now - base, income: now, spent, needs: null })
  base = now
}
console.log(`start: quay $${(startSpent / 1e6).toFixed(2)}M, income $${startIncome.toFixed(0)} a minute; levels ${JSON.stringify(begin)}`)
for (const r of rows as { n: number; id: string; level: number; of: number; cash: number; alone: number | null; gain: number; income: number; spent: number }[])
  console.log([r.n, `${r.id} ${r.level}/${r.of}`, `$${(r.cash / 1e6).toFixed(2)}M`, r.alone === null ? '-' : r.alone.toFixed(0), r.gain.toFixed(0), r.gain > 1 ? (r.cash / r.gain / 60).toFixed(0) + ' h' : 'never', `$${(r.income / 1e3).toFixed(1)}k`, `$${((r.spent - startSpent) / 1e6).toFixed(0)}M`].join(' | '))
// At the finished quay: what is lost without the last level of each.
writeFileSync(process.argv[3] ?? 'ladder.json', JSON.stringify({ begin, startIncome, startSpent, rows }))
// The same without an order: each ladder's late steps taken away from the finished quay, or added alone to where the 770 hours begin.
const full = () => { const [g2, p2] = fresh(); fill(g2, p2, chain); fill(g2, p2, side); return [g2, p2] as const }
const [g3, p3] = full()
const all = lines(g3, p3, true), o = outlook(g3, p3)
console.log(`finished: $${all.toFixed(0)} a minute, ${p3.contracts.length} of ${p3.def.contracts.length} lines, sailings ${JSON.stringify(p3.sailings)}, in time ${(o.prompt / (o.prompt + o.late + o.diverted)).toFixed(3)}`)
const start = fresh(); fill(start[0], start[1], chain, most); fill(start[0], start[1], side); const low = lines(start[0], start[1], true)
for (const id of chain) {
  if (begin[id] === p3.levels[id]) continue
  const [, q] = [g3, p3]; const k = { ...q.levels }; q.levels[id] = begin[id]; const without = lines(g3, q, true); q.levels = k
  const [h, r] = start, m = { ...r.levels }; r.levels[id] = p3.levels[id]; const only = lines(h, r, true); r.levels = m
  let cash = 0; { const [g4, p4] = fresh(); fill(g4, p4, chain, most); while (p4.levels[id] < p3.levels[id]) { rich(p4); cash += g4.price(p4, id).cash; p4.levels[id]++ } }
  console.log(`${id} ${begin[id]} to ${p3.levels[id]}: $${(cash / 1e6).toFixed(1)}M; finished quay without it loses ${(all - without).toFixed(0)}; alone it adds ${(only - low).toFixed(0)}`)
}
