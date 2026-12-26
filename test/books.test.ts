// Everything a player can press, in any order, against books kept from the prices on the buttons. No port is at work here, so hundreds of
// companies are tried in a second or two. `play.test.ts` does the same with the clock running.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { COMPANY_SHARE, Game, PORTS, type Port } from '../src/sim/game'
import { decisions, founded, quote, setups, tries, type Move } from './ports'
import { faults } from './sound'

const purse = (port: Port) => ({ money: port.money, permits: port.permits })
const days = fc.array(decisions, { minLength: 1, maxLength: 30, size: 'max' })
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

test('a decision costs what its button said, once, at the port it was made at, and nothing if it could not be had', async () => {
  await fc.assert(fc.property(setups(), days, (setup, list) => {
    const game = founded(setup)
    expect(faults(game)).toEqual([])
    for (const move of list) {
      const asked = quote(game, move)
      if (!asked) continue
      const { port, god } = game
      const before = { company: game.company, purses: game.ports.map(purse), rank: port.townRank, save: JSON.stringify([game.ports, game.fleet]) }
      asked.press()
      const changed = JSON.stringify([game.ports, game.fleet]) !== before.save
      // A button that is dead does nothing, and a live one something, unless it was pressed to stay as it is.
      if (!asked.may) expect(changed, 'something came of what could not be had').toBe(false)
      if (asked.may && asked.from) expect(changed, 'it was paid for and nothing came of it').toBe(true)
      const paid = asked.may && !god ? asked : { cash: 0, permits: 0 }
      game.ports.forEach((one, k) => {
        const { money, permits } = before.purses[k]
        const here = asked.from === one
        // A new name for the town brings a permit, and so does the founding of a port bring a few.
        const gift = one === port && one.townRank > before.rank ? 1 : move.do === 'expand' && asked.may && one === game.ports[move.port] ? one.permits - permits : 0
        expect(gift).toBeGreaterThanOrEqual(0)
        const due = money - (here ? paid.cash : 0) + (asked.to === one && asked.may ? asked.gives ?? 0 : 0)
        expect(near(one.money, due), `${one.def.id} has ${one.money} and should have ${due}`).toBe(true)
        expect(one.permits).toBe(permits - (here ? paid.permits : 0) + gift)
        if (one.money < money) expect(one.money, 'buying put the port in debt').toBeGreaterThanOrEqual(0)
      })
      expect(near(game.company, before.company - (asked.from === 'company' ? paid.cash : 0))).toBe(true)
      expect(faults(game)).toEqual([])
    }
  }), tries(300))
})

test('those companies really do everything there is to do', async () => {
  // Without this the test above could one day hold for the simple reason that nothing in it ever goes through.
  const through: Partial<Record<Move['do'], number>> = {}
  await fc.assert(fc.property(setups(), days, (setup, list) => {
    const game = founded(setup)
    for (const move of list) {
      const asked = quote(game, move)
      if (asked?.may) through[move.do] = (through[move.do] ?? 0) + 1
      asked?.press()
    }
  }), tries(300))
  const kinds: Move['do'][] = ['buy', 'found', 'convert', 'sign', 'drop', 'sail', 'keep', 'first', 'crane', 'order', 'sell', 'trade', 'licence', 'deal', 'level', 'raise', 'adopt', 'expand', 'god']
  expect(kinds.filter((kind) => (through[kind] ?? 0) < 5), JSON.stringify(through)).toEqual([])
})

test('of everything taken in the company has its share, and a cost falls on the port alone', async () => {
  await fc.assert(fc.property(fc.array(fc.tuple(fc.nat(PORTS.length - 1), fc.double({ min: -1e6, max: 1e9, noNaN: true })), { maxLength: 40 }), (takings) => {
    const game = new Game()
    game.persist = false
    const start = game.ports.map(({ money }) => money)
    for (const [k, sum] of takings) game.earn(sum, game.ports[k])
    // Reckoned the other way about, over all of them at once.
    const cut = takings.reduce((sum, [, one]) => sum + (one > 0 ? one : 0), 0) * COMPANY_SHARE
    expect(Math.abs(game.company - cut)).toBeLessThan(1e-3)
    game.ports.forEach((port, k) => {
      const mine = takings.filter(([at]) => at === k).map(([, sum]) => sum)
      const kept = mine.reduce((sum, one) => sum + (one > 0 ? one * (1 - COMPANY_SHARE) : one), 0)
      expect(Math.abs(port.money - start[k] - kept)).toBeLessThan(1e-3)
      expect(Math.abs(port.net - kept)).toBeLessThan(1e-3)
    })
  }), tries(300))
})

test('a company comes out of its save as it went in, whatever has been decided', async () => {
  await fc.assert(fc.property(setups(), days, (setup, list) => {
    const game = founded(setup)
    for (const move of list) quote(game, move)?.press()
    game.persist = true
    game.save()
    const again = Game.load()
    const state = ({ company, wageLevel, god, active, ports, fleet }: Game) => JSON.parse(JSON.stringify({ company, wageLevel, god, active, ports, fleet: fleet.map(({ due, ...ship }) => ship) })) as unknown
    expect(state(again)).toEqual(state(game))
    again.fleet.forEach((ship, k) => expect(Math.abs(ship.due - again.time - (game.fleet[k].due - game.time))).toBeLessThan(1e-6))
    const clocks = ({ ports, time }: Game) => ports.map((port) => port.clocks(time))
    expect(clocks(again)).toEqual(clocks(game))
    expect(faults(again)).toEqual([])
  }), tries(200))
})

test('time away pays the pace of each port for as long as it counts, and no pace a full quay could not keep', async () => {
  await fc.assert(fc.property(setups(), fc.double({ min: -50, max: 1e6, noNaN: true }), fc.double({ min: 0, max: 1e6, noNaN: true }), fc.double({ min: 0, max: 1e6, noNaN: true }), (setup, rate, one, other) => {
    const paid = (seconds: number) => {
      const game = founded(setup)
      game.port.rate = rate
      const before = game.port.money + game.company
      game.absence(seconds)
      return game.port.money + game.company - before
    }
    const [short, long] = [Math.min(one, other), Math.max(one, other)]
    expect(paid(short)).toBeGreaterThanOrEqual(0)
    expect(paid(long)).toBeGreaterThanOrEqual(paid(short) - 1e-3)
    // Eight hours at the most, and nothing for a moment.
    expect(Math.abs(paid(8 * 3600) - paid(1e7))).toBeLessThan(1e-3)
    expect(paid(119)).toBe(0)
    expect(paid(long)).toBeLessThanOrEqual(Math.max(0, rate) * Math.min(long, 8 * 3600) + 1)
  }), tries(150))
})
