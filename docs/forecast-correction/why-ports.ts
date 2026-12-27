import './game/test/playtest/browser'
import { start } from './game/bench/scenarios'
import { GOODS, TOWN, type Game } from './game/src/sim/game'
export const F = { berth: 3, dredge: 5, tug: 6, crane: 11, craneSpeed: 10, carrier: 16, carrierSpeed: 5, yardBlock: 10, stackHeight: 2, yardCrane: 5, gate: 4, spreader: 1, trailer: 1, yardSpreader: 1, truckSpeed: 4, truckLoad: 1, dispatch: 1 }
export const KINDS: Record<string, Record<string, number>> = {
  F, 'F+speed': { ...F, carrierSpeed: 6 }, 'F+gate': { ...F, gate: 5 }, 'F+load': { ...F, truckLoad: 2 },
  E: { ...F, carrierSpeed: 6, gate: 5, truckLoad: 2 }, 'E-load': { ...F, carrierSpeed: 6, gate: 5 }, 'E+lift': { ...F, carrierSpeed: 6, gate: 5, truckLoad: 2, yardSpreader: 2 }, 'E+hook': { ...F, carrierSpeed: 6, gate: 5, truckLoad: 2, yardSpreader: 2, trailer: 2 },
}
// Every line but the feeder: the same ships at every one of them.
export function make(kind: string, seed: number, gone = ['feeder']): Game {
  return start({ about: '', port: 'sound', prepare: (p) => {
    Object.assign(p.levels, KINDS[kind]); for (const { id, max } of [...GOODS, ...TOWN]) p.levels[id] = max
    p.contracts = p.def.contracts.map(({ id }) => id).filter((id) => !gone.includes(id)); p.reliability = 100 } }, seed)
}
