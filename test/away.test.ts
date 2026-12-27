// What time away pays: half of what a port steadily makes, with its bonuses in it and with nothing in it that comes only once.
import { describe, expect, test } from 'vitest'
import { GOODS, Game, type Port } from '../src/sim/game'
import { steady } from '../src/sim/outlook'
import { Quiet } from '../src/sim/quiet'
import { reseed } from '../src/sim/random'
import { firstMachines, sim, type Sim } from './harness'

const HOUR = 3600
const grown = (port: Port) => {
  firstMachines(port)
  Object.assign(port.levels, { berth: 3, crane: 11, carrier: 20, yardBlock: 10, gate: 5, truckSpeed: 5, craneSpeed: 7, dispatch: 1, dredge: 3 })
  port.contracts = port.def.contracts.slice(0, 11).map((c) => c.id)
  port.reliability = 99
}
const rich = (port: Port) => {
  grown(port)
  for (const { id } of GOODS) port.levels[id] = 5
}
function working(build: (port: Port, game: Game) => void, seconds = 1200): Sim {
  reseed(7)
  const s = sim((game) => build(game.ports[0], game))
  s.terminal.hasty = true
  s.run(seconds)
  return s
}
const clears = (port: Port) => port.stats.earned - port.stats.wages
// What closing the game for so long brings in, after the usual save.
function away({ game, port, terminal }: Sim, seconds: number): number {
  terminal.snapshot()
  const before = port.stats.earned
  game.absence(seconds)
  return port.stats.earned - before
}

describe('time away', () => {
  for (const [name, build] of [['a grown quay, most of whose income is bonuses', grown], ['one with a goods yard', rich]] as const) {
    test(`pays half of what the port makes when it is played: ${name}`, () => {
      const s = working(build)
      const before = clears(s.port)
      s.run(HOUR)
      const made = clears(s.port) - before
      // The averages are promised to a fifth or so (`docs/invariants.md`).
      const share = away(s, HOUR) / made
      expect(share).toBeGreaterThan(0.5 * 0.8)
      expect(share).toBeLessThan(0.5 * 1.25)
    }, 60000)
  }

  test('is not moved by a windfall, a rush job or a bad minute just before closing', () => {
    const s = working(grown)
    const usual = away(s, 8 * HOUR)
    for (const sum of [5e6, -2e5]) {
      s.game.earn(sum, s.port)
      s.port.gauge(10)
      expect(away(s, 8 * HOUR)).toBe(usual)
    }
    s.port.rate = 1e9
    expect(away(s, 8 * HOUR)).toBe(usual)
  })

  test('is the same at whatever moment the game is closed', () => {
    const s = working(grown)
    const paid: number[] = []
    for (let k = 0; k < 15; k++) {
      s.run(47)
      paid.push(away(s, HOUR))
    }
    expect(Math.max(...paid) / Math.min(...paid)).toBeLessThan(1.05)
  })

  test('counts bonuses only where ships leave in time', () => {
    const punctual = working(grown, 60)
    const crowded = working((port) => {
      grown(port)
      Object.assign(port.levels, { berth: 0, crane: 0, carrier: 2 })
    }, 60)
    const fees = (port: Port) => port.contracts.reduce((sum, id) => { const c = port.contract(id); return sum + ((c.unload + c.load) * c.fee) / port.every(c) }, 0)
    expect(steady(punctual.game, punctual.port)).toBeGreaterThan(1.5 * fees(punctual.port))
    expect(steady(crowded.game, crowded.port)).toBeLessThan(fees(crowded.port))
  })

  test('is paid for eight hours at most, not at all for a moment, and as much in two parts as in one', () => {
    const s = working(grown)
    expect(away(s, 119)).toBe(0)
    expect(away(s, 48 * HOUR)).toBe(away(s, 8 * HOUR))
    expect(Math.abs(away(s, HOUR) + away(s, HOUR) - away(s, 2 * HOUR))).toBeLessThan(2)
  })

  // Whatever a port out of sight is paid for in the long run belongs in the steady pace, and nothing else does.
  const setups: Record<string, (port: Port, game: Game) => void> = {
    'ordinary lines': () => {},
    'wages three times the usual': (_, game) => (game.wageLevel = 3),
    'a ship of its own': (port, game) => {
      port.contracts = port.contracts.slice(0, 3)
      game.commission(port, { size: 'panamax', engine: 1, fit: 'goods', hull: 'navy', name: 'OWN' })
    },
    'a naval base that is paid for standing by': (port) => {
      port.levels.berth = 3
      port.yards[3] = 'navy'
      port.settle()
    },
    'coffee, whose price swings': (port) => {
      port.levels.cars = 8
      port.trade = { owned: ['coffee'], in: ['coffee'], out: ['coffee'], clock: 0 }
    },
    'a gate that cannot keep up': (port) => Object.assign(port.levels, { gate: 0, truckSpeed: 0 }),
  }
  for (const [name, change] of Object.entries(setups)) {
    test(`goes by what the port makes in the long run out of sight: ${name}`, () => {
      reseed(3)
      const game = new Game()
      game.persist = false
      const [port] = game.ports
      grown(port)
      change(port, game)
      port.stats.boxes = 1000
      const quiet = new Quiet(game, port)
      const run = (seconds: number) => { for (let t = 0; t < seconds; t++) { game.tick(1); quiet.tick(1) } }
      // What is said at the very beginning, and again and again after that: neither a yard still empty nor the price of the moment may count.
      const said = [port.steady]
      for (let k = 0; k < 40; k++) {
        run(HOUR / 10)
        said.push(port.steady)
      }
      const before = clears(port)
      run(8 * HOUR)
      const makes = (clears(port) - before) / (8 * HOUR)
      for (const one of said) expect(Math.abs(one / makes - 1)).toBeLessThan(0.05)
    })
  }

  test('a save from before there was a steady pace is paid as it then was, once', () => {
    const { game, port, terminal } = working(grown, 120)
    terminal.snapshot()
    port.rate = 1e6
    game.persist = true
    game.save()
    const key = 'harbor-jelly-save-v2'
    const data = JSON.parse(localStorage.getItem(key)!)
    delete data.ports[port.def.id].steady
    localStorage.setItem(key, JSON.stringify({ ...data, savedAt: Date.now() - HOUR * 1000 }))
    const [again] = Game.load().ports
    const paid = again.stats.earned - data.ports[port.def.id].stats.earned
    expect(paid).toBeGreaterThan(0)
    expect(paid).toBeLessThanOrEqual((160 / 60) * port.fee * HOUR * 0.5 + 10)
  })
})
