// What closing and opening the game must never do. Each of these once went wrong, or would have without anyone hearing of it.
import { afterEach, expect, test, vi } from 'vitest'
import { Game } from '../src/sim/game'
import { SCENARIOS, start } from '../bench/scenarios'
import { World } from './world'

const SAVE = 'harbor-jelly-save-v2'
afterEach(() => void vi.restoreAllMocks())

test('a save that cannot be read is put aside whole, and the game begins anew', () => {
  // It was thrown away, and the game went on with whatever had been read by then.
  const heard = vi.spyOn(console, 'error').mockImplementation(() => {})
  const old = new Game()
  old.ports[0].money = 123_456
  old.begun = true
  old.save()
  const whole = JSON.parse(localStorage.getItem(SAVE)!) as { ports: Record<string, object> }
  for (const bad of ['{"company": 5, "por', JSON.stringify({ ...whole, company: 777, ports: { ...whole.ports, malaga: { contracts: 5 } } })]) {
    localStorage.removeItem('harbor-jelly-save-spoilt')
    localStorage.setItem(SAVE, bad)
    const game = Game.load()
    expect(localStorage.getItem('harbor-jelly-save-spoilt')).toBe(bad)
    expect(heard).toHaveBeenCalled()
    expect(game.awayNote).toContain('could not be read')
    expect([game.company, game.begun, game.ports[0].money]).toEqual([0, false, new Game().ports[0].money])
  }
})

test('closing and opening neither saves the wages nor puts off what is due', () => {
  const played = (sessions: number) => {
    const world = new World(start(SCENARIOS.middling))
    for (let n = 0; n < sessions; n++) {
      world.run(910 / sessions)
      if (n < sessions - 1) world.reopen(0)
    }
    return world.game.port.stats.wages / world.game.payroll(world.game.port)
  }
  // A little over fifteen minutes in one go, and in twenty sessions of three quarters of a minute, which once cost no wages at all.
  expect([played(1), played(20)]).toEqual([15, 15])
})

test('a strike, a storm and a typhoon are not got rid of by closing the game, but do go by in time', () => {
  const left = (away: number) => {
    const world = new World(start({ ...SCENARIOS.young, port: 'shanghai' }))
    const { game } = world
    world.run(5)
    game.port.holdUntil = game.time + 90
    game.port.gateSlowUntil = game.time + 300
    game.port.due.typhoon = game.time + 200
    const ask = game.port.due.ask! - game.time
    world.reopen(away)
    const { port, time } = world.game
    return { strike: port.holdUntil - time, gate: port.gateSlowUntil - time, typhoon: port.due.typhoon! - time, ask: port.due.ask! - time, before: ask }
  }
  const soon = left(0)
  expect(soon.strike).toBeCloseTo(90, 0)
  expect(soon.gate).toBeCloseTo(300, 0)
  expect(soon.typhoon).toBeCloseTo(200, 0)
  expect(soon.ask).toBeCloseTo(soon.before, 0)
  const later = left(150)
  expect(later.strike).toBeLessThanOrEqual(0)
  expect(later.typhoon).toBeCloseTo(50, 0)
  // One that came and went while the game was closed was no trouble to anyone. The next is as far off as after any other.
  expect(left(4000).typhoon).toBeGreaterThan(200)
})

const owned = (world: World) => {
  const ship = world.game.commission(world.game.port, { name: 'ADA', hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' })
  ship.due = world.game.time + 5
  return ship
}

test('one of the player\'s own ships is paid for each box once, however often the game is closed while she is worked', () => {
  // She came in again with everything she had had aboard, and all of it was landed and paid for a second time.
  const voyage = (every: number) => {
    const world = new World(start(SCENARIOS.middling))
    // With the quay to herself.
    world.game.port.contracts = []
    owned(world)
    let halfway = 0
    for (let n = 0; n < 60 && !world.game.fleet[0].voyages; n++) {
      world.run(30)
      if ((n + 1) % every) continue
      if (world.game.fleet[0].handled) halfway++
      world.reopen(0)
    }
    expect(world.game.fleet[0].voyages, `closed every ${every * 30} seconds`).toBe(1)
    if (every < 100) expect(halfway, 'the game was never closed on her half-way').toBeGreaterThan(0)
    return world.game.fleet[0].earned
  }
  const [once, often] = [voyage(100), voyage(3)]
  expect(once).toBeGreaterThan(0)
  expect(Math.abs(often - once)).toBeLessThanOrEqual(1)
})
