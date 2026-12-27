// Ports made up by chance at two stages of growth, and what is bought at them. Everything follows from the numbers given, so anything played can be set up again.
import './game/test/playtest/browser'
import { start } from './game/bench/scenarios'
import { GOODS, TOWN, type Game } from './game/src/sim/game'
import { seeded } from './game/src/sim/random'
export type Stage = 'ordinary' | 'healthy' | 'late'
export interface Plan { n: number; stage: Stage; at: string; buy: string }
const HARBOURS = ['sound', 'amber', 'portland', 'bergen', 'gulfport', 'rotterdam', 'yokohama', 'losangeles', 'shanghai']
// How much of each is bought at once: a step of a load, two of a speed, and a line that has not signed yet.
export const BUYS: Record<string, number> = { truckLoad: 1, yardSpreader: 1, trailer: 1, gate: 1, yardCrane: 2, craneSpeed: 2, carrierSpeed: 2, line: 1 }
export function port({ n, stage, at, buy }: Plan, seed = 1): Game | null {
  const roll = seeded(n * 7919), whole = (a: number, b: number) => a + Math.floor(roll() * (b - a + 1))
  const id = at || HARBOURS[whole(0, HARBOURS.length - 1)]
  const berth = stage === 'late' ? 3 : whole(1, 2), trailer = stage === 'late' ? whole(1, 3) : whole(0, 1)
  const want: Record<string, number> = stage === 'late'
    ? { berth, dredge: whole(3, 5), tug: whole(3, 6), crane: whole(8, 11), craneSpeed: whole(6, 12), carrier: whole(12, 22), carrierSpeed: whole(4, 9), yardBlock: 10, stackHeight: whole(1, 3), yardCrane: whole(3, 8), gate: whole(3, 5), trailer, spreader: whole(0, Math.min(2, trailer)), yardSpreader: whole(0, 2), truckSpeed: whole(2, 7), truckLoad: whole(0, 3), dispatch: 1 }
    : { berth, dredge: whole(1, 3), tug: whole(1, 3), crane: (berth + 1) * 2 - 1 + whole(0, berth), craneSpeed: whole(3, 6), carrier: whole(4, 5) * (berth + 1), carrierSpeed: whole(2, 5), yardBlock: whole(2, 3) + berth * 2, stackHeight: whole(1, 2), yardCrane: whole(2, 5), gate: whole(2, 4), trailer, spreader: 0, yardSpreader: whole(0, 1), truckSpeed: whole(1, 4), truckLoad: whole(0, 1), dispatch: whole(0, 1) }
  const lines = stage === 'late' ? whole(8, 12) : stage === 'healthy' ? berth + 2 + whole(0, 1) : (berth + 1) * 2 + whole(0, 2), goods = stage === 'late' ? 1 : whole(0, 5) / 10
  let fine = true
  const game = start({ about: '', port: id, prepare: (p) => {
    const levels = p.levels as Record<string, number>
    for (const [k, v] of Object.entries(want)) levels[k] = Math.min(v, p.maxLevel(k as never))
    for (const { id: g, max } of GOODS) levels[g] = Math.round(max * goods)
    if (!p.city) for (const { id: g, max } of TOWN) levels[g] = Math.round(max * (stage === 'late' ? 0.5 : 0.2))
    p.settle(); p.reliability = 100
    const open = p.def.contracts.map((c) => c.id).filter((c) => p.canSign(c))
    p.contracts = stage === 'late' ? open.slice(-lines) : open.slice(0, lines)
    if (buy === 'line') { const next = open.filter((c) => !p.contracts.includes(c)); if (next.length) p.contracts = [...p.contracts, stage === 'late' ? next.at(-1)! : next[0]]; else fine = false }
    else if (buy) { const was = levels[buy]; levels[buy] = Math.min(was + BUYS[buy], p.maxLevel(buy as never)); if (levels[buy] === was) fine = false; p.settle() }
  } }, seed)
  // Boxes count for what they are worth on average: the averages foretell that, and luck with dear ones would drown what is looked for.
  const one = game.port; one.worthOf = () => one.worth
  return fine ? game : null
}
export const about = (game: Game) => { const l = game.port.levels; return `${game.port.def.id} berths ${l.berth + 1} blocks ${game.port.blocks.length} lines ${game.port.contracts.length} lorry ${l.truckLoad + 1} lift ${l.yardSpreader + 1} tractor ${l.trailer + 1} hook ${l.spreader + 1} gate ${l.gate + 1} yardCrane ${l.yardCrane} stack ${l.stackHeight + 2}` }
