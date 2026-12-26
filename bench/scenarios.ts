// The ports everything is measured at. They are the same every time: change one and nothing measured before can be compared with it.
import { Game, GOODS, TOWN, UPGRADES, type Port } from '../src/sim/game'
import { reseed } from '../src/sim/random'

export interface Scenario { about: string; port: string; prepare: (port: Port) => void }

const everything = (port: Port): void => {
  port.levels.berth = 1
  for (const { id } of UPGRADES) port.levels[id] = port.maxLevel(id)
  for (const { id, max } of [...GOODS, ...TOWN]) port.levels[id] = max
}
export const SCENARIOS: Record<string, Scenario> = {
  young: { about: 'A port of the first ten minutes', port: 'sound', prepare: () => {} },
  middling: {
    about: 'Two berths and five lines, some hours in', port: 'sound', prepare: (port) => {
      Object.assign(port.levels, { berth: 1, dredge: 1, crane: 3, craneSpeed: 4, carrier: 8, carrierSpeed: 4, yardBlock: 3, stackHeight: 2, yardCrane: 3, gate: 2, tug: 1 })
      port.contracts = port.def.contracts.slice(0, 5).map(({ id }) => id)
    },
  },
  finished: {
    about: 'Everything built and all thirteen lines', port: 'malaga', prepare: (port) => {
      everything(port)
      port.contracts = port.def.contracts.map(({ id }) => id)
    },
  },
  crowded: {
    about: 'Everything built but the machines slow and few: queues everywhere', port: 'sound', prepare: (port) => {
      everything(port)
      Object.assign(port.levels, { craneSpeed: 0, carrierSpeed: 0, trailer: 0, spreader: 0, yardCrane: 0, yardSpreader: 0, truckSpeed: 0, truckLoad: 0, gate: 2 })
      port.contracts = port.def.contracts.map(({ id }) => id)
    },
  },
}

export function start({ port: id, prepare }: Scenario, seed = 1): Game {
  reseed(seed)
  const game = new Game()
  game.persist = false
  game.begun = true
  const port = game.ports.find(({ def }) => def.id === id)!
  for (const one of game.ports) one.owned = one === port
  game.active = game.ports.indexOf(port)
  port.reliability = 100
  prepare(port)
  port.settle()
  return game
}
