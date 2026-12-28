// Is a dollar in the quay worth as much as one in the goods yard or the town? Worked out with the game's own averages; nothing is played.
import '../../test/playtest/browser'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
const chain = UPGRADES.map((u) => u.id).filter((i) => i !== 'gang' && i !== 'tools')
const goods = GOODS.map((g) => g.id) as UpgradeId[], town = TOWN.map((t) => t.id) as UpgradeId[]
const fresh = (): [Game, Port] => { const g = new Game(); g.save = () => {}; const p = g.ports.find((q) => q.def.id === 'portland')!; for (const q of g.ports) q.owned = q === p; g.active = g.ports.indexOf(p); p.reliability = 99; return [g, p] }
const rich = (p: Port) => { p.money = 1e15; p.permits = 1e6 }
// Buys every step no dearer than `most`, and says what it cost.
function fill(g: Game, p: Port, ids: UpgradeId[], most = Infinity): number {
  let spent = 0
  for (let go = true; go;) { go = false; for (const id of ids) { rich(p); const { cash } = g.price(p, id); if (cash <= most && g.canBuy(p, id)) { g.buy(p, id); spent += cash; go = true } } }
  return spent
}
function lines(g: Game, p: Port): number {
  p.contracts = [p.def.contracts[0].id]; p.sailings = {}
  for (let n = 0; n < 40; n++) {
    let b = outlook(g, p).pays * 1.001, pick: null | (() => void) = null
    const was = p.contracts, s = { ...p.sailings }
    for (const c of p.def.contracts) {
      if (!was.includes(c.id)) { if (!p.canSign(c.id)) continue; const k = [...was, c.id]; p.contracts = k; const v = outlook(g, p).pays; if (v > b) { b = v; pick = () => { p.contracts = k } } p.contracts = was }
      else for (const l of [0, 1, 2]) { if ((s[c.id] ?? 1) === l) continue; const k = { ...s, [c.id]: l }; p.sailings = k; const v = outlook(g, p).pays; if (v > b) { b = v; pick = () => { p.sailings = k } } p.sailings = s }
    }
    if (!pick) break
    pick()
  }
  return outlook(g, p).pays * 60
}
console.log('income $/min by how much quay (every quay step up to a price) and with what beside it; lines and sailings best for each')
console.log('quay steps up to | quay cost | quay alone | + goods | + town | + both || the quay is worth, alone -> beside goods and town')
let prev: number[] | null = null
for (const most of [0, 5e3, 2e4, 1e5, 3e5, 1e6, 3e6, 1e7, 3e7, 1e8, 1e9]) {
  const row: number[] = []; let cost = 0
  for (const side of [[], goods, town, [...goods, ...town]] as UpgradeId[][]) { const [g, p] = fresh(); cost = fill(g, p, chain, most); fill(g, p, side); row.push(lines(g, p)) }
  console.log(`$${most.toExponential(0)} | $${(cost / 1e6).toFixed(2)}M | ${row.map((v) => (v / 1e3).toFixed(1) + 'k').join(' | ')} || ${prev ? `payback of this slice alone ${((cost - prev[4]) / Math.max(1e-9, row[0] - prev[0]) / 60).toFixed(1)} h, beside both ${((cost - prev[4]) / Math.max(1e-9, row[3] - prev[3]) / 60).toFixed(1)} h` : ''}`)
  prev = [...row, cost]
}
// The averages against what the archived ports with goods and town really took in, in the last hour of day 3's play.
const near: { player: string; ratio: number; kind: string }[] = []
for (const r of gunzipSync(readFileSync('docs/economy-audit-2/runs/v4/workday.jsonl.gz')).toString().trim().split('\n').map((l) => JSON.parse(l))) {
  const [g, p0] = fresh(); void p0
  const p = g.ports.find((q) => q.def.id === 'sound')!; p.owned = true; p.reliability = 99
  for (const { kind, what, port } of r.log) {
    if (port !== 'sound') continue
    rich(p)
    if (kind === 'buy') { if (!what.startsWith('city')) g.buy(p, what) } else if (kind === 'sign') { const [l] = what.split(' '); if (!p.contracts.includes(l)) p.contracts.push(l) } else if (kind === 'drop') g.cancel(p, what)
    else if (kind === 'sail') { const [l, by] = what.split(' '); g.setSailings(p, l, (p.sailings[l] ?? 1) + (by === '+' ? 1 : -1)) }
  }
  const last = r.samples.slice(-12), rate = last.reduce((s: number, z: { rate: number; payroll: number }) => s + z.rate + z.payroll, 0) / last.length
  near.push({ player: r.plan.player, ratio: rate / (outlook(g, p).pays * 60), kind: p.levels.cars ? 'goods' : 'plain' })
}
for (const pl of ['advice', 'careful', 'enthusiast', 'optimizer']) console.log('real pace over the calculated, first port, last hour of day 3:', pl, near.filter((n) => n.player === pl).map((n) => n.ratio.toFixed(2)).sort().join(' '))
