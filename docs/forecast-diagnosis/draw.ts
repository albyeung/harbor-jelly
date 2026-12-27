// Grown ports made up by chance, and what both models say of them. Nothing is played here.
import './game/test/playtest/browser'
import { start } from './game/bench/scenarios'
import { GOODS, TOWN, UPGRADES, type Game } from './game/src/sim/game'
import { outlook, TRY } from './game/src/sim/outlook'
import { keeps } from './game/src/sim/economy'
import { seeded } from './game/src/sim/random'
export function draw(n: number, change: Record<string, number> = {}): { game: Game; about: string } {
  const roll = seeded(n * 7919), whole = (a: number, b: number) => a + Math.floor(roll() * (b - a + 1))
  const id = ['sound', 'amber', 'portland', 'bergen', 'gulfport', 'rotterdam', 'yokohama', 'losangeles', 'shanghai'][whole(0, 8)]
  const trailer = whole(1, 3)
  const want: Record<string, number> = { berth: 3, dredge: whole(3, 5), tug: whole(3, 6), crane: whole(8, 11), craneSpeed: whole(6, 12), carrier: whole(12, 22), carrierSpeed: whole(4, 9), yardBlock: 10, stackHeight: whole(1, 3), yardCrane: whole(3, 8), gate: whole(3, 7), trailer, spreader: whole(0, Math.min(2, trailer)), yardSpreader: whole(1, 2), truckSpeed: whole(2, 7), truckLoad: whole(1, 3), dispatch: 1, ...change }
  const lines = whole(8, 13), game = start({ about: '', port: id, prepare: (p) => {
    for (const [k, v] of Object.entries(want)) (p.levels as any)[k] = Math.min(v, p.maxLevel(k as never))
    for (const { id: g, max } of GOODS) p.levels[g] = max
    if (!p.city) for (const { id: g, max } of TOWN) p.levels[g] = Math.round(max / 2)
    p.settle(); p.reliability = 100; p.contracts = p.def.contracts.map((c) => c.id).filter((c) => p.canSign(c)).slice(-lines) } }, 1000 + n)
  const l = game.port.levels; void UPGRADES
  return { game, about: `${id} lines ${game.port.contracts.length} lorry ${l.truckLoad + 1} lift ${l.yardSpreader + 1} tractor ${l.trailer + 1} hook ${l.spreader + 1} gate ${l.gate + 1}` }
}
export const NONE = { visit: 0, outLorry: 0, inLorry: 0, outTractor: 0, inTractor: 0 }
export const OLD: any = { ...NONE, ceil: false, trips: false, single: false, piles: false }, NEW: any = { ...NONE, ceil: true, trips: true, single: true, piles: true }
export const says = (game: Game, how: typeof OLD) => { Object.assign(TRY, how); let v = outlook(game, game.port); const piling = v.piling > 1e-9; if (piling) v = outlook(game, game.port, Infinity); return { keeps: keeps(v.pays, game.payroll(game.port)) * 60, onTime: v.prompt / (v.prompt + v.late + v.diverted), stay: v.trips.reduce((a, t) => a + t.often * t.stay, 0) / v.trips.reduce((a, t) => a + t.often, 0), rush: v.inner.rush, away: v.diverted * 3600, piling } }
