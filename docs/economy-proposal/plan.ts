import { P } from './patch'
import '../../test/playtest/browser'
import { Game, GOODS, TOWN, UPGRADES, type Port } from '../../src/sim/game'
import { keeps } from '../../src/sim/economy'
import { outlook } from '../../src/sim/outlook'
import { minutesADay } from '../../test/economy/metrics'
import { readFileSync, writeFileSync } from 'node:fs'
declare const process: any, console: any
const [, , , out] = process.argv
// The port as it stood after its first day of play by the advice at today's prices, bought again from the course's own list.
const base = JSON.parse(readFileSync(P.base, 'utf8')); const start = P.start ?? 'sound'
const game = new Game(); game.persist = false; game.begun = true
const port = game.ports.find((p) => p.def.id === start)! as any; port.owned = true
const lv = port.levels as Record<string, number>
const first = base.points[start].filter((p: any) => p.day < 1).at(-1)
for (const b of base.buys) if (b.day < 0.99) { const [a, l] = b.what.split(' '); if (a === 'sign') port.contracts.push(l); else if (a === 'drop') port.contracts = port.contracts.filter((x: string) => x !== l); else if (a === 'sail') port.sailings[l] = 2; else { port.build({ id: a }); port.settle() } }
port.contracts = [...new Set(port.contracts)]
port.reliability = 100; port.streak = 10
// The averages once for each quay: what is in the boxes and what the town adds only multiply, so two looks (boxes worth nothing, boxes worth one) say all.
const QUAY = UPGRADES.map(({ id }) => id); const seen = new Map<string, any>(); let looks = 0
const see = () => { const key = QUAY.map((i) => lv[i]).join() + '|' + port.cranes + '|' + [...port.contracts].sort() + '|' + Object.entries(port.sailings).filter(([, v]) => v !== 1).sort()
  let one = seen.get(key)
  if (!one) { const ask = (w: number) => { Object.defineProperty(port, 'worth', { value: w, configurable: true }); Object.defineProperty(port, 'appeal', { value: 1, configurable: true }); const o = outlook(game, port as Port); delete port.worth; delete port.appeal; looks++; return o }
    const b = ask(0), a = ask(1); seen.set(key, (one = { A: a.pays - b.pays, B: b.pays, prompt: a.prompt, late: a.late, diverted: a.diverted })) }
  return { ...one, pays: port.appeal * (port.worth * one.A + one.B) } }
const inc = (o = see()) => keeps(o.pays, game.payroll(port)) * 60
const PERDAY = minutesADay('day 3.5h') / 60
let h = PERDAY, money = base.points[start].find((p: any) => p.day >= 1).money, permits = first.permits
const all = port.def.contracts.map((c: any) => c.id); const DEEP: Record<string, number> = Object.fromEntries(port.def.contracts.map((c: any) => [c.id, ({ coaster: 0, feeder: 0, panamax: 1, neo: 2, mega: 3, malacca: 4, titan: 5 } as any)[c.ship]]))
// What costs nothing: lines and sailings, taken while they pay by a thousandth and nine ships in ten leave in time.
const ok = (o: any) => o.prompt / (o.prompt + o.late + o.diverted) >= 0.9
function free() { let top = inc(); for (let again = true; again;) { again = false; let pick: any = null
  for (const l of all) if (!port.contracts.includes(l) && DEEP[l] <= lv.dredge) { port.contracts.push(l); const o = see(), k = inc(o); if (ok(o) && k > top * 1.001 && (!pick || k > pick.k)) pick = { k, l, s: false }; port.contracts.pop() }
  for (const l of port.contracts) if ((port.sailings[l] ?? 1) < 2) { const was = port.sailings[l]; port.sailings[l] = 2; const o = see(), k = inc(o); if (ok(o) && k > top * 1.001 && (!pick || k > pick.k)) pick = { k, l, s: true }; if (was === undefined) delete port.sailings[l]; else port.sailings[l] = was }
  if (pick) { if (pick.s) port.sailings[pick.l] = 2; else port.contracts.push(pick.l); top = pick.k; again = true } } return top }
// Drawn up anew: every line the depth takes at its usual sailings, then on from there, or as it was, whichever pays more.
const drawn = new Map<string, any>()
function anew() { const key = QUAY.map((i) => lv[i]).join() + port.cranes; const known = drawn.get(key)
  if (known) { const now = inc(), c = port.contracts, t = port.sailings; port.contracts = [...known.c]; port.sailings = { ...known.s }; const k = inc(); if (k >= now) return k; port.contracts = c; port.sailings = t; return now }
  const k = draw(); drawn.set(key, { c: [...port.contracts], s: { ...port.sailings } }); return k }
function draw() { const old = { c: [...port.contracts], s: { ...port.sailings } }; const stay = free(); const kept = { c: [...port.contracts], s: { ...port.sailings } }
  port.sailings = {}; port.contracts = all.filter((l: string) => DEEP[l] <= lv.dredge); 
  while (!ok(see()) && port.contracts.length > 1) { let pick: any = null; for (const l of port.contracts) { const c = port.contracts; port.contracts = c.filter((x: string) => x !== l); const o = see(), v = inc(o) + (ok(o) ? 1e9 : 0); if (!pick || v > pick.v) pick = { v, l }; port.contracts = c } port.contracts = port.contracts.filter((x: string) => x !== pick.l) }
  const fresh = free(); void old; if (fresh > stay) return fresh; port.contracts = kept.c; port.sailings = kept.s; return stay }
// The same for something that is only being weighed: one line more, or one of the two best paid lines not yet sailing oftener.
const WORTHY = [...port.def.contracts].sort((a: any, b: any) => (b.unload + b.load) * b.fee / b.every - (a.unload + a.load) * a.fee / a.every).map((c: any) => c.id)
function hint() { let top = inc()
  const tries: [string, boolean][] = [...WORTHY.filter((l: string) => !port.contracts.includes(l) && DEEP[l] <= lv.dredge).slice(0, 2).map((l: string) => [l, false] as [string, boolean]), ...WORTHY.filter((l: string) => port.contracts.includes(l) && (port.sailings[l] ?? 1) < 2).slice(0, 2).map((l: string) => [l, true] as [string, boolean])]
  let best = top
  for (const [l, s] of tries) { const was = port.sailings[l]; if (s) port.sailings[l] = 2; else port.contracts.push(l); const o = see(), k = inc(o); if (ok(o) && k > best) best = k; if (!s) port.contracts.pop(); else if (was === undefined) delete port.sailings[l]; else port.sailings[l] = was }
  return best }
const DULL = ['carrierSpeed', 'truckSpeed', 'stackHeight', 'gate', 'carrier', 'crane', 'yardBlock', 'berth', 'dispatch']
const list = [...UPGRADES, ...GOODS, ...TOWN].filter((u) => !['gang', 'tools', 'cats', ...DULL].includes(u.id))
const log: any[] = []; let taken = 0, idle = 0
let income = free(); const curve: [number, number, number][] = [[h, income, taken]]
const pass = (dt: number) => { const p = see().prompt * 3600 / 10; h += dt; money += income * 60 * dt; permits += p * dt; taken += (income * 60 * dt) / 0.95 }
// The gain of some steps with the free things they open, without leaving a mark.
function gain(ids: string[]) { const was = { ...lv }, c = [...port.contracts], s = { ...port.sailings }, cr = [...port.cranes], bl = [...port.blocks]
  let cash = 0, perm = 0, fine = true
  for (const id of ids) { if (lv[id] >= port.maxLevel(id) || port.needs({ id }) !== null) { fine = false; break } const p = game.price(port, id as any); cash += p.cash; perm += p.permits; port.build({ id }); port.settle() }
  const multi = GOODS.some((g) => g.id === ids[0]) || TOWN.some((g) => g.id === ids[0])
  const k = fine ? (multi ? inc() : ids.includes('dredge') || ids.length > 2 ? anew() : hint()) : 0
  Object.assign(lv, was); port.contracts = c; port.sailings = s; port.cranes = cr; port.blocks = bl; port.settle()
  return fine ? { cash, perm, more: k - income } : null }
const take = (ids: string[], cash: number, perm: number, more: number) => { money -= cash; permits -= perm; for (const id of ids) { port.build({ id }); port.settle() }
  const was = income; income = ids.includes('dredge') || ids.length > 2 ? anew() : free(); log.push({ day: h / PERDAY, h, what: ids.join('+'), to: ids.map((i) => lv[i]), cash, more, before: was, now: income, pb: cash / (more * 60), lines: port.contracts.length }) ; curve.push([h, income, taken]) }
const END = (P.days ?? 21) * PERDAY
// The first part of every ladder of the quay, at today's prices: small money by the second day.
import { QUAY_PRICES } from '../../src/sim/balance/prices'
const fill = () => { for (let more = true; more;) { more = false; for (const id of QUAY) { const row = (QUAY_PRICES as any)[id]; if (['gang', 'tools', 'dredge', 'trailer', 'spreader', 'yardSpreader', 'truckLoad'].includes(id)) continue
  if (lv[id] >= (row.later?.from ?? 99) || lv[id] >= port.maxLevel(id) || port.needs({ id }) !== null) continue
  const c = game.price(port, id as any).cash; if (c > money) continue; money -= c; port.build({ id }); port.settle(); more = true } } income = free() }
if (P.law) { console.log('start', JSON.stringify(lv)); fill(); console.log('filled', Math.round(income), port.contracts.length, JSON.stringify(port.sailings), port.maxLevel('homes'), TOWN.map((t) => t.max).join())
  // Every step at the price that is paid back in `age / law` hours, in the order given: what the law asks for each step.
  for (const w of P.order as string[]) { const ids = w.split('+'); const g = gain(ids); if (!g) { console.log('cannot', w, port.needs({ id: ids[0] })); continue }
    let cash = Math.max(1, g.more) * 60 * (h / P.law); while (money < cash && h < END) { pass(0.1); cash = Math.max(1, g.more) * 60 * (h / P.law) }
    take(ids, g.more > 0 ? cash : 0, 0, g.more); fill() }
} else {
  const packs = [['trailer', 'spreader'], ['trailer', 'yardSpreader'], ['trailer', 'spreader', 'yardSpreader'], ['craneSpeed', 'craneSpeed'], ['craneSpeed', 'yardCrane'], ['craneSpeed', 'tug'], ['dredge', 'craneSpeed'], ['dredge', 'tug'], ['craneSpeed', 'craneSpeed', 'yardCrane', 'tug'], ['dredge', 'craneSpeed', 'craneSpeed'], ['dredge', 'trailer', 'spreader', 'yardSpreader'], ['dredge', 'trailer', 'spreader', 'yardSpreader', 'craneSpeed', 'craneSpeed'], ['trailer', 'spreader', 'yardSpreader', 'craneSpeed', 'craneSpeed']]
  fill(); const patience = P.patience ?? 100; let quiet = 0
  while (h < END) {
    let pick: any = null
    for (const ids of [...list.map((u) => [u.id as string]), ...packs]) { const g = gain(ids); if (!g || g.more <= income * 1e-4) continue
      const pb = g.cash / (g.more * 60); if (pb > patience) continue
      const wait = Math.max(0, (g.cash - money) / (income * 60), (g.perm - permits) / Math.max(1e-9, see().prompt * 360)); const due = wait + pb
      if (!pick || due < pick.due) pick = { ids, due, wait, ...g } }
    if (!pick) { if (!quiet) quiet = h; pass(5); curve.push([h, income, taken]); continue }
    if (pick.wait > 0) pass(pick.wait + 1e-6)
    take(pick.ids, pick.cash, pick.perm, pick.more); fill()
  }
  idle = quiet
}
const at = (d: number) => curve.filter(([x]) => x <= d * PERDAY + 1e-6).at(-1)![1]
writeFileSync(out, JSON.stringify({ log, curve, idle, PERDAY, money, levels: lv, sail: port.sailings }))
console.log(out.split('/').at(-1).padEnd(14), [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 17, 21].map((d) => `d${d} ${(at(d) / 1000).toFixed(0)}k`).join(' '), '| silent from day', idle ? (idle / PERDAY).toFixed(1) : '-', '| unspent', (money / 1e6).toFixed(0) + 'M', '| bought', log.length, 'looks', looks)
