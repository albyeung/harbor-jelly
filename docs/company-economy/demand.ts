// Is it ships or machines that the late quay is short of? One small port with goods yard and town complete, at three stages of its quay: how busy it is,
// how many lines it has, and what it would bring in if every line sent ships oftener than it does. That last is a question and not a proposal: nothing
// in the game is changed. Worked out with the averages; nothing is played.   node demand.mjs [port]
import '../../test/playtest/browser'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
const chain = UPGRADES.map((u) => u.id).filter((i) => i !== 'gang' && i !== 'tools')
const side = [...GOODS.map((g) => g.id), ...TOWN.map((t) => t.id)] as UpgradeId[]
const rich = (p: Port) => { p.money = 1e15; p.permits = 1e6 }
const fresh = (): [Game, Port] => { const g = new Game(); g.save = () => {}; const p = g.ports.find((q) => q.def.id === (process.argv[2] ?? 'portland'))!; for (const q of g.ports) q.owned = q === p; g.active = g.ports.indexOf(p); p.reliability = 99; return [g, p] }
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

// Prices follow a port's trade, so what counts as an early step is measured by the port's own prices: 10 million where a small port's is.
const dearer = (() => { const cost = (id: string) => { const g = new Game(); return g.cost(g.ports.find((q) => q.def.id === id)!, 'crane') }; return cost(process.argv[2] ?? 'portland') / cost('portland') })()
const early = (g: Game, p: Port) => fill(g, p, chain, 1e7 * dearer)
// Dredging to the bottom, however many steps that still is.
const deep = (g: Game, p: Port) => fill(g, p, ['dredge'])
// Each says what it costs.
const stages: [string, (g: Game, p: Port) => number][] = [
  ['where the late steps begin', early],
  ['with the last dredging', (g, p) => early(g, p) + deep(g, p)],
  ['everything bought', (g, p) => fill(g, p, chain)],
]
console.log('stage | ships | a minute | lines | at most sailings | in time | berths taken | hands busy | boxes a minute')
const table: number[][] = []
const spent: number[] = []
for (const [name, build] of stages) {
  const row: number[] = []
  for (const often of [1, 1.25, 1.5, 2]) {
    const [g, p] = fresh()
    spent[table.length] = build(g, p)
    fill(g, p, side)
    if (often === 1) console.log(`  (prices x${dearer.toFixed(2)}, dredged ${p.levels.dredge} of ${p.maxLevel('dredge')})`)
    const real = p.every.bind(p)
    p.every = (c) => real(c) / often
    const income = lines(g, p, true), o = outlook(g, p)
    row.push(income)
    console.log([name, `x${often}`, `$${(income / 1e3).toFixed(1)}k`, `${p.contracts.length} of ${p.def.contracts.length}`, p.contracts.filter((id) => p.sailings[id] === 2).length,
      `${((100 * o.prompt) / (o.prompt + o.late + o.diverted)).toFixed(0)}%`, `${((100 * o.berths) / p.quays.length).toFixed(0)}%`, `${(100 * o.busy).toFixed(0)}%`, (o.boxes * 60).toFixed(0)].join(' | '))
  }
  table.push(row)
}
console.log(`quay so far: ${spent.map((cash) => `$${(cash / 1e6).toFixed(0)}M`).join(', ')}`)
console.log('what everything after the last dredging adds, and when it pays back:', [1, 1.25, 1.5, 2].map((x, k) => {
  const more = table[2][k] - table[1][k]
  return `x${x} $${(more / 1e3).toFixed(1)}k (${((100 * more) / table[1][k]).toFixed(0)}%), ${((spent[2] - spent[1]) / more / 60).toFixed(0)} h`
}).join('; '))
