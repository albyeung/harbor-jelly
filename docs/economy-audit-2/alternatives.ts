// What a port that is held up could have done instead. No game is played here: each port is put together again from the record of a run (what was bought and signed,
// and the purse at that moment), and the game's own averages (`outlook`) say what every step it could pay for there and then would bring in the long run.
// From the top of the checkout:  npx rolldown docs/economy-audit-2/alternatives.ts --platform node --format esm --file /tmp/alternatives.mjs && node /tmp/alternatives.mjs <results> [out.json]
import '../../test/playtest/browser'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
import { PUNCTUAL } from '../../src/sim/terminal'

type Entry = { at: number; visit: number; port: string; kind: string; what: string }
type Stand = { cash: number; permits: number; trust: number; able: number; hold: string; lines: number; elapsed: number; played: number; ports: number }
type Run = { plan: { player: string; hours: string; seed: number }; log: Entry[]; checks: { from: Stand; to: Stand }[]; samples: { played: number; cash: number; permits: number; trust: number; ports: number; hold: Record<string, number> }[] }
const WORKS = ['shipyard', 'repair', 'navy', 'ferry'] as const
const load = (file: string): Run[] => (existsSync(file) ? readFileSync(file, 'utf8') : gunzipSync(readFileSync(`${file}.gz`)).toString()).trim().split('\n').map((line) => JSON.parse(line))
const able = (game: Game, port: Port) => outlook(game, port).pays * 60

function redo(game: Game, port: Port, { kind, what }: Entry): void {
  port.money = 1e12
  port.permits = 999
  if (kind === 'buy') {
    if (WORKS.includes(what as never)) game.found(port, what as (typeof WORKS)[number])
    else if (!what.startsWith('city')) game.buy(port, what as UpgradeId, what === 'gang' || what === 'tools' ? port.works[0] : undefined)
  } else if (kind === 'sign') {
    const [line] = what.split(' ')
    if (!port.contracts.includes(line)) port.contracts.push(line)
  } else if (kind === 'drop') game.cancel(port, what)
  else if (kind === 'sail') { const [line, by] = what.split(' '); game.setSailings(port, line, (port.sailings[line] ?? 1) + (by === '+' ? 1 : -1)) }
}
function begin(): [Game, Port] {
  const game = new Game()
  game.save = () => {}
  game.begin(game.ports.find(({ def }) => def.id === 'sound')!)
  return [game, game.port]
}
// Tries a step and takes it back.
function gain(game: Game, port: Port, step: () => void): number {
  const before = JSON.stringify(port.toJSON())
  const base = able(game, port)
  step()
  const after = able(game, port)
  port.restore(JSON.parse(before))
  return after - base
}
interface Option { what: string; sort: 'chain' | 'goods' | 'town' | 'yard' | 'line'; cash: number; gain: number; fine?: boolean }
function options(game: Game, port: Port, purse: { cash: number; permits: number; trust: number }): Option[] {
  const set = () => { port.money = purse.cash; port.permits = purse.permits; port.reliability = purse.trust }
  set()
  const list: Option[] = []
  const add = (what: string, sort: Option['sort'], cash: number, step: () => void) => { set(); list.push({ what, sort, cash, gain: gain(game, port, step) }) }
  for (const [ids, sort] of [[UPGRADES, 'chain'], [GOODS, 'goods'], [TOWN, 'town']] as const) for (const { id } of ids) {
    set()
    if (id !== 'gang' && id !== 'tools' && game.canBuy(port, id)) add(id, sort, game.price(port, id).cash, () => game.buy(port, id))
  }
  for (const works of WORKS) { set(); if (game.canFound(port, works)) add(works, 'yard', game.foundPrice(port, works).cash, () => void game.found(port, works)) }
  for (const { id } of port.def.contracts) { set(); if (!port.canSign(id)) continue
    // Whether its card would warn of ships leaving late.
    let fine = false
    add(id, 'line', 0, () => { port.contracts.push(id); const { prompt, late, diverted } = outlook(game, port); fine = prompt / Math.max(1e-9, prompt + late + diverted) >= PUNCTUAL })
    list.at(-1)!.fine = fine
  }
  return list
}

// Spends the whole purse on one sort of thing, the cheapest step first, and says what that would bring and cost, and in how many steps.
function spree(game: Game, port: Port, purse: { cash: number; permits: number; trust: number }, ids: UpgradeId[]) {
  let steps = 0
  const share = () => {
    for (;;) {
      const next = ids.filter((id) => game.canBuy(port, id)).sort((a, b) => game.cost(port, a) - game.cost(port, b))[0]
      if (!next) return
      game.buy(port, next)
      steps++
    }
  }
  port.money = purse.cash
  port.permits = purse.permits
  port.reliability = purse.trust
  const now = able(game, port)
  let left = 0
  const more = gain(game, port, () => { share(); left = port.money })
  return { share: more / now, steps, cash: Math.round(purse.cash - left) }
}
const CHAIN = UPGRADES.map(({ id }) => id).filter((id) => id !== 'gang' && id !== 'tools')

const [dir, out] = process.argv.slice(2)
const rows: object[] = []
const near: number[] = []
for (const hours of ['glances', 'visits', 'always', 'workday']) {
  let runs: Run[]
  try { runs = load(`${dir}/v4/${hours}.jsonl`) } catch { continue }
  for (const run of runs.filter(({ plan }) => ['advice', 'careful', 'spectator'].includes(plan.player))) {
    const [game, port] = begin()
    // The ends of its check-ins, or with the game left open every half hour.
    const long = hours === 'always' || hours === 'workday'
    const moments = long
      ? run.samples.filter(({ played }) => played % 1800 === 0).map((s) => ({ until: (e: Entry) => e.at <= s.played, purse: s, hold: Object.entries(s.hold).sort((a, b) => b[1] - a[1])[0][0], able: null as number | null, played: s.played, day: 0 }))
      : run.checks.map(({ to }, k) => ({ until: (e: Entry) => e.visit <= k + 1, purse: to, hold: to.hold, able: to.able, played: to.played, day: Math.floor(to.elapsed / 86400) + 1 }))
    const mine = run.log.filter((e) => e.port === 'sound')
    let next = 0
    for (const m of moments) {
      while (next < mine.length && m.until(mine[next])) redo(game, port, mine[next++])
      port.money = m.purse.cash
      port.permits = m.purse.permits
      port.reliability = m.purse.trust
      const now = able(game, port)
      if (m.able) near.push(now / m.able - 1)
      if (m.hold === 'elsewhere') continue
      const list = options(game, port, m.purse).map((o) => ({ ...o, share: o.gain / now, hours: o.gain > 0 ? o.cash / o.gain / 60 : null }))
      const best = (is: (o: (typeof list)[number]) => boolean) => list.filter(is).sort((a, b) => b.gain - a.gain)[0] ?? null
      rows.push({ player: run.plan.player, hours, seed: run.plan.seed, played: m.played, day: m.day, hold: m.hold, cash: m.purse.cash, able: Math.round(now), can: list.length,
        best: best(() => true), chain: best((o) => o.sort === 'chain'), goods: best((o) => o.sort === 'goods'), town: best((o) => o.sort === 'town'), yard: best((o) => o.sort === 'yard'), line: best((o) => o.sort === 'line'), fineLine: best((o) => o.sort === 'line' && !!o.fine),
        allTown: spree(game, port, m.purse, TOWN.map(({ id }) => id)), allChain: spree(game, port, m.purse, CHAIN), allGoods: spree(game, port, m.purse, GOODS.map(({ id }) => id)) })
    }
  }
}
if (out) writeFileSync(out, JSON.stringify(rows))
near.sort((a, b) => a - b)
console.log(`${near.length} ports put together again; against the figure written down as they were played: middle ${(100 * near[near.length >> 1]).toFixed(2)}%, ${near.filter((x) => Math.abs(x) < 0.01).length} within 1%, worst ${(100 * near[0]).toFixed(1)}% and ${(100 * near.at(-1)!).toFixed(1)}%`)
