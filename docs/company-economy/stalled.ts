// What the stalled second ports could have done, by the game's own averages. Nothing is played. Reads the plans of the stall test.
import '../../test/playtest/browser'
import { readFileSync } from 'node:fs'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
const plans = JSON.parse(readFileSync(process.argv[2], 'utf8')).filter((p: { seed: number; stay: number }) => p.seed === 1 && p.stay === 1)
const chain = UPGRADES.map((u) => u.id).filter((i) => i !== 'gang' && i !== 'tools')
const pays = (g: Game, p: Port) => outlook(g, p).pays * 60
for (const plan of plans) for (const at of [1, 0]) {
  const g = new Game(); g.save = () => {}
  const kept = plan.ports[at], p = g.ports.find((q) => q.def.id === kept.id)!
  for (const q of g.ports) q.owned = q === p
  g.active = g.ports.indexOf(p)
  for (const { kind, what, port } of plan.log) {
    if (port !== kept.id) continue
    p.money = 1e12; p.permits = 999
    const [l, by] = what.split(' ')
    if (kind === 'buy') g.buy(p, what); else if (kind === 'sign') { if (!p.contracts.includes(l)) p.contracts.push(l) } else if (kind === 'drop') g.cancel(p, what)
    else if (kind === 'sail') g.setSailings(p, l, (p.sailings[l] ?? 1) + (by === '+' ? 1 : -1))
  }
  const purse = () => { p.money = kept.money; p.permits = kept.permits; p.reliability = kept.trust }
  purse()
  const base = pays(g, p), snap = JSON.stringify(p.toJSON())
  const back = () => { p.restore(JSON.parse(snap)); p.owned = true; purse() }
  const list: { what: string; cash: number; gain: number }[] = []
  // A step, and the best line that could then be signed beside it.
  const weigh = (what: string, cash: number, act: () => void) => {
    act(); let v = pays(g, p), line = ''
    const was = p.contracts
    for (const c of p.def.contracts) if (!was.includes(c.id) && p.canSign(c.id)) { p.contracts = [...was, c.id]; const w = pays(g, p); if (w > v * 1.02) { v = w; line = ` + ${c.id}` } }
    list.push({ what: what + line, cash, gain: v - base }); back()
  }
  weigh('nothing', 0, () => {})
  for (const id of [...chain, ...GOODS.map((x) => x.id), ...TOWN.map((x) => x.id)] as UpgradeId[]) if (g.canBuy(p, id)) weigh(id, g.price(p, id).cash, () => g.buy(p, id))
  const top = list.sort((a, b) => b.gain - a.gain).slice(0, 5)
  const dear = chain.filter((id) => !p.needs({ id }) && p.levels[id] < p.maxLevel(id)).map((id) => `${id} ${(g.price(p, id).cash / 1e3).toFixed(0)}k`)
  console.log(`run ${plan.from} ${kept.id}: $${(base / 1e3).toFixed(1)}k/min, ${p.contracts.length} lines, purse $${(kept.money / 1e6).toFixed(1)}M, ${kept.permits} permits, berths ${p.levels.berth + 1} dredge ${p.levels.dredge}\n   best it could pay for: ${top.map((o) => `${o.what} $${(o.cash / 1e3).toFixed(0)}k +${((100 * o.gain) / base).toFixed(0)}%`).join('; ')}\n   next quay steps cost: ${dear.join(', ')}`)
}
