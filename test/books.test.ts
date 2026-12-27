// Everything a player can press, in any order, against books kept from the prices on the buttons. No port is at work here, so hundreds of
// companies are tried in a second or two. `play.test.ts` does the same with the clock running.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { COMPANY_SHARE, Game, PORTS, type Port } from '../src/sim/game'
import { decisions, designs, founded, quote, setups, tries, type Move } from './ports'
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

// What a company and its ports hold that is not in the save, and why. Whatever else a field may be called, it has to come back: a new one that
// is forgotten in `toJSON` fails here. (What `toJSON` writes is no measure, for it would leave the field out on both sides.)
const UNSAVED: Record<string, string> = {
  due: 'by `Port.clocks`, below', holdUntil: 'the same', stormUntil: 'the same', gateSlowUntil: 'the same', pardonAt: 'the same',
  busy: 'kept by the terminal', carry: 'less than one ship', earnedMark: 'the pace is taken up again', refunded: 'only for telling the player',
  speed: 'every session starts at 1', seen: 'a port opens on a likely picture, not on the ships that were seen', awayNote: 'only for telling the player', keptAt: 'when the second copy was made', trouble: 'only for telling the player', clock: 'when to save next', persist: 'for tests',
}
const held = (game: Game): unknown => {
  const kept = (thing: object) => Object.fromEntries(Object.entries(thing).filter(([key]) => !(key in UNSAVED)))
  return JSON.parse(JSON.stringify({ ...kept(game), ports: game.ports.map(kept), fleet: game.fleet.map(({ due: _due, ...ship }) => ship) }))
}

test('a company comes out of its save as it went in, whatever has been decided', async () => {
  await fc.assert(fc.property(setups(), days, (setup, list) => {
    const game = founded(setup)
    for (const move of list) quote(game, move)?.press()
    game.persist = true
    game.save()
    const again = Game.load()
    expect(held(again)).toEqual(held(game))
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
    // To the dollar: the pace, held to what 160 of its boxes a minute would bring, for the share of it the port keeps up alone.
    const { port } = founded(setup)
    const pace = Math.max(0, Math.min(rate, (160 / 60) * port.fee * port.worth * port.appeal))
    expect(Math.abs(paid(1000) - pace * 1000 * port.unwatched)).toBeLessThanOrEqual(1)
  }), tries(150))
})

test('a voyage is paid for by the port she leaves, and she makes for the other end of her trade with what is aboard', async () => {
  const trade = fc.record({ far: fc.boolean(), handled: fc.nat(60), loaded: fc.nat(20) })
  await fc.assert(fc.property(setups(), designs, trade, (setup, design, { far, handled, loaded }) => {
    const game = founded({ ...setup, ships: [] })
    const { port } = game
    const other = game.ports.find((one) => one !== port)!
    other.owned = true
    const ship = game.commission(port, design)
    if (!far) ship.away = other.def.id
    const hold = ship.aboard
    // Half-way through a call she has only the rest to do, and all of it is one hold landed and one taken on.
    ship.handled = Math.min(handled, 2 * hold)
    const call = game.hail(ship, port)
    expect([call.unload, call.load].every((boxes) => boxes >= 0 && boxes <= hold)).toBe(true)
    expect(call.unload + call.load).toBe(2 * hold - ship.handled)
    expect(call.load === hold || call.unload === 0, 'she lands everything before she loads').toBe(true)
    expect(call.window).toBeGreaterThan(call.unload + call.load)

    const [here, there, company] = [port.money, other.money, game.company]
    const cost = game.putToSea(ship, port, loaded)
    expect(cost).toBeGreaterThan(0)
    expect(near(port.money, here - cost)).toBe(true)
    expect([other.money, game.company, ship.earned, ship.voyages, ship.handled, ship.calling]).toEqual([there, company, -cost, 1, 0, false])
    expect([ship.at, ship.aboard]).toEqual(far ? [port.def.id, hold] : [other.def.id, loaded])
    expect(ship.due).toBeGreaterThan(game.time)
    if (far) return
    game.putToSea(ship, other, loaded)
    expect(ship.at).toBe(port.def.id)
  }), tries(150))
})
