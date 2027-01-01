// What closing and opening the game must never do. Each of these once went wrong, or would have without anyone hearing of it.
import { afterEach, expect, test, vi } from 'vitest'
import { hourAt } from '../src/sim/clock'
import { Game } from '../src/sim/game'
import { callOf } from '../src/sim/quiet'
import type { Call } from '../src/sim/ship'
import { SCENARIOS, start } from '../bench/scenarios'
import { World } from './world'

const SAVE = 'harbor-jelly-save-v2'
afterEach(() => void vi.restoreAllMocks())

const GOOD = 'harbor-jelly-save-good'
const SPOILT = 'harbor-jelly-save-spoilt'
const everySpoilt = () => [SPOILT, ...Array.from({ length: 8 }, (_, n) => `${SPOILT}-${n + 2}`)].map((key) => localStorage.getItem(key)).filter((one) => one !== null)

// A company with something to lose, and its save.
const rich = (money = 123_456) => {
  const game = new Game()
  game.begun = true
  game.ports[0].money = money
  game.save()
  return localStorage.getItem(SAVE)!
}
const changed = (text: string, change: (data: Record<string, any>) => void) => { // oxlint-disable-line typescript/no-explicit-any
  const data = JSON.parse(text)
  change(data)
  return JSON.stringify(data)
}
// Every way a save has been known, or can be thought, to go bad. The last few are read without a murmur and are wrong all the same.
const SPOILS: Record<string, (text: string) => string> = {
  'cut off in the middle': (text) => text.slice(0, text.length / 2),
  empty: () => '',
  'nothing at all': () => 'null',
  'no save': () => '{}',
  'some other text': () => '\u0000\u0001 not a save',
  'a list that is none': (text) => changed(text, (data) => (data.ports.malaga.contracts = 5)),
  'money that is no number': (text) => changed(text, (data) => (data.ports.sound.money = null)),
  'levels that are words': (text) => changed(text, (data) => (data.ports.sound.levels.crane = 'two')),
  'no ports': (text) => changed(text, (data) => delete data.ports),
}

test('a save that cannot be read is put aside whole, and the last good one takes its place', () => {
  const heard = vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const [name, spoil] of Object.entries(SPOILS)) {
    localStorage.removeItem(SPOILT)
    const bad = spoil(rich())
    localStorage.setItem(SAVE, bad)
    const game = Game.load()
    expect(everySpoilt(), name).toEqual([bad])
    expect(game.ports[0].money, name).toBe(123_456)
    expect(game.awayNote, name).toContain('could not be read')
  }
  expect(heard).toHaveBeenCalledTimes(Object.keys(SPOILS).length)
})

test('with no good save left the game begins anew, and says so', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const [name, spoil] of Object.entries(SPOILS)) {
    localStorage.removeItem(SPOILT)
    const bad = spoil(rich())
    localStorage.removeItem(GOOD)
    localStorage.setItem(SAVE, bad)
    const game = Game.load()
    expect(everySpoilt(), name).toEqual([bad])
    expect([game.company, game.begun, game.ports[0].money], name).toEqual([0, false, new Game().ports[0].money])
    expect(game.awayNote, name).toContain('nothing in it is lost')
  }
})

test('nothing the game saves afterwards touches what was put aside, however often that happens', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const aside: string[] = []
  const ends: string[] = []
  for (let n = 1; n <= 4; n++) {
    const whole = rich(1000 * n)
    // As after an update that cannot read what the one before it wrote: neither copy is of any use to it, and both are the player's.
    for (const key of [SAVE, GOOD]) localStorage.setItem(key, whole.slice(0, -n))
    aside.push(whole.slice(0, -n))
    ends.push(whole.slice(-n))
    const world = new World(Game.load())
    world.run(25)
    world.save()
    world.reopen(4000)
    world.run(25)
    world.save()
    expect(everySpoilt()).toEqual(aside)
  }
  // Put back once the fault is mended, it is all there.
  localStorage.setItem(SAVE, aside[2] + ends[2])
  expect(Game.load().ports[0].money).toBe(3000)
})

test('a save that there is no room to put aside is never written over', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const bad = rich().slice(0, 500)
  localStorage.removeItem(GOOD)
  localStorage.setItem(SAVE, bad)
  const write = localStorage.setItem.bind(localStorage)
  const full = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError') })
  const game = Game.load()
  full.mockRestore()
  write('unrelated', 'there is room again')
  game.save()
  expect(localStorage.getItem(SAVE)).toBe(bad)
  expect(game.trouble).toContain('no room')
})

test('a number that has become nonsense is not saved over what was good, and the player hears of it', () => {
  const heard = vi.spyOn(console, 'error').mockImplementation(() => {})
  const world = new World(start(SCENARIOS.young))
  const good = world.save()
  const { port } = world.game
  for (const bad of [NaN, Infinity]) {
    port.money = bad
    world.save()
    world.save()
    expect(localStorage.getItem(SAVE)).toBe(good)
  }
  world.step()
  expect(world.events.lastOutcome).toContain('cannot be saved')
  expect(heard).toHaveBeenCalledTimes(1)
})

test('the second copy follows about once an hour, and starting over takes it away', () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1e12)
  const game = new Game()
  game.begun = true
  const saved = (money: number) => {
    game.port.money = money
    game.save()
    return [SAVE, GOOD].map((key) => (JSON.parse(localStorage.getItem(key)!) as { ports: { sound: { money: number } } }).ports.sound.money)
  }
  expect(saved(1)).toEqual([1, 1])
  now.mockReturnValue(1e12 + 1_800_000)
  expect(saved(2)).toEqual([2, 1])
  now.mockReturnValue(1e12 + 3_700_000)
  expect(saved(3)).toEqual([3, 3])
  Game.reset()
  expect(Game.load().begun).toBe(false)
})

test('the hour, the tide and the wait for the next decision go on where they stood, however often the game is closed', () => {
  const played = (sessions: number, away: number) => {
    const world = new World(start({ ...SCENARIOS.young, port: 'rotterdam' }))
    const { next } = world.game.deciding
    let asked = 0
    for (let n = 0; n < sessions && !asked; n++) {
      world.run(60, () => { if (world.events.current) asked ||= world.game.time })
      world.reopen(away)
    }
    return { next, asked, hour: hourAt(world.game.time), tide: world.terminal.tide, played: world.game.time }
  }
  // Minutes at a time, which once meant never being asked anything and never seeing the evening.
  const often = played(20, 5)
  expect(often.asked).toBeGreaterThan(0)
  expect(Math.abs(often.asked - often.next!)).toBeLessThan(0.1)
  expect(often.hour).toBeCloseTo(hourAt(often.played), 6)
  expect(often.played % 60).toBeCloseTo(0, 3)
  // Time away is paid for and not played: neither the day nor the wait goes on in it.
  expect(played(20, 100_000)).toEqual(often)
})

test('a decision the game was closed on comes up again, at its price and with the time it had left', () => {
  // Closing was a way out of it.
  for (const kind of ['storm', 'charter', 'wages', 'customs', 'hearing']) {
    const world = new World(start(SCENARIOS.middling))
    const { game } = world
    game.port.money = 100_000
    game.deciding.open = { kind, port: 'sound', purse: 100_000, until: game.time + 60 }
    world.run(20)
    const { title, choices } = world.events.current!
    world.reopen(4000)
    world.game.port.money *= 7
    world.step()
    const again = world.events.current!
    expect([again.title, again.choices.map(({ label }) => label)]).toEqual([title, choices.map(({ label }) => label)])
    expect(world.events.expires - world.game.time).toBeCloseTo(40, 0)
    world.run(41)
    expect(world.events.current).toBe(null)
    expect(world.game.deciding.next).toBeGreaterThan(world.game.time + 1700)
    world.reopen(0)
    world.run(1)
    expect(world.events.current, 'answered once and for all').toBe(null)
  }
})

test('a decision at a port the player has left comes up again there, and its ship goes there', () => {
  const game = start(SCENARIOS.middling)
  const [here, there] = game.ports
  there.owned = true
  const world = new World(game)
  world.visit(there)
  game.deciding.open = { kind: 'charter', port: here.def.id, purse: 0, until: game.time + 60 }
  world.reopen(0)
  world.step()
  expect(world.events.current!.port).toBe(world.game.ports[0])
  const sent = vi.spyOn(world.quiet.get(world.game.ports[0])!, 'enqueue')
  world.events.choose(0)
  expect(sent.mock.calls.map(([{ name }]) => name)).toEqual(['STORMPETREL'])
})

test('closing and opening neither saves the wages nor puts off what is due', () => {
  const played = (sessions: number) => {
    const world = new World(start(SCENARIOS.middling))
    // No decision comes up: one of them raises what everybody is paid.
    world.game.deciding.next = 1e9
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
  const voyage = (every: number, sight: boolean, older = false) => {
    const world = new World(start(SCENARIOS.middling))
    // With the quay to herself.
    world.game.port.contracts = []
    owned(world)
    if (!sight) {
      const other = world.game.ports.find((port) => port !== world.game.port)!
      other.owned = true
      world.visit(other)
    }
    let halfway = 0
    for (let n = 0; n < 60 && !world.game.fleet[0].voyages; n++) {
      world.run(30)
      if ((n + 1) % every) continue
      if (world.game.fleet[0].handled) halfway++
      // Until 2027 a save did not say which ships were in port, and only how many boxes of hers had been handled.
      world.reopen(0, ({ ports }) => older && Object.values(ports).forEach((port) => delete port.accounts))
    }
    expect(world.game.fleet[0].voyages, `closed every ${every * 30} seconds`).toBe(1)
    if (every < 100) expect(halfway, 'the game was never closed on her half-way').toBeGreaterThan(0)
    return world.game.fleet[0].earned
  }
  for (const sight of [true, false]) {
    const once = voyage(100, sight)
    expect(once).toBeGreaterThan(0)
    for (const older of [false, true]) expect(Math.abs(voyage(3, sight, older) - once), `${sight ? 'in' : 'out of'} sight, ${older ? 'older' : 'newer'} saves`).toBeLessThanOrEqual(1)
  }
})

test('a ship off the timetable and pay that waits for a ship to leave are still there when the game is opened again', () => {
  // Both were gone: the ship with all her cargo, and what the fruit would have paid.
  const world = new World(start(SCENARIOS.middling))
  const { game } = world
  const { port } = game
  const { earnBy } = game
  let paid = 0
  const listen = (one: Game) => {
    one.earnBy = (call, amount, at, boxes = 0) => {
      if (call.contract === null) paid += boxes
      earnBy.call(one, call, amount, at, boxes)
    }
  }
  listen(game)
  world.terminal.enqueue({ ...callOf(port.def.contracts[0], game.time), name: 'STRAY', contract: null, unload: 14, load: 10, window: 1e6, bonus: 0 })
  const ships = () => (world.terminal as unknown as { ships: { call: Call | null; held: number }[] }).ships
  for (let n = 0; n < 200 && !ships().some(({ call }) => call?.contract); n++) world.run(5)
  // Some of a line's cargo is fruit.
  const line = ships().find(({ call }) => call?.contract)!
  const { name, arrivedAt } = line.call!
  line.held = 7000
  for (let n = 0; n < 40; n++) {
    world.reopen(0)
    listen(world.game)
    if (!n) expect(ships().find(({ call }) => call?.name === name && call.arrivedAt === arrivedAt)?.held).toBe(7000)
    world.run(30)
  }
  expect(paid).toBe(24)
}, 60000)

test('a save taken at any moment has as much of a ship\'s work in it as she has been paid for', () => {
  // Buying something saves the game there and then, seconds after the port last said how its ships stood.
  const world = new World(start(SCENARIOS.middling))
  world.game.port.contracts = []
  world.game.port.money = 1e6
  const ship = owned(world)
  for (let n = 0; n < 2000 && ship.handled < 10; n++) world.run(1)
  world.save()
  const { handled } = ship
  for (let n = 0; n < 200 && ship.handled < handled + 3; n++) world.step()
  world.game.buy(world.game.port, 'craneSpeed')
  const again = Game.load()
  const [{ call, done }] = again.port.accounts
  expect(again.fleet[0].handled).toBe(ship.handled)
  expect(Math.round(done * (call.unload + call.load))).toBe(ship.handled)
})

test('no save has both the order for a ship and the ship, whoever is there as she is launched', () => {
  // The game is saved as she joins the fleet, and at that moment she was on the slip still: opened again from there, she was built twice.
  const launch = (sight: boolean) => {
    const world = new World(start(SCENARIOS.middling))
    const { game } = world
    const { port } = game
    port.money = 1e6
    port.permits = 50
    expect(game.found(port, 'shipyard')).toBe(true)
    expect(game.order(port, port.yards.indexOf('shipyard'), { name: 'ADA', hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' })).toBe(true)
    if (!sight) {
      const other = game.ports.find((one) => one !== port)!
      other.owned = true
      world.visit(other)
    }
    const ships = new Set<number>()
    const kept = vi.spyOn(localStorage, 'setItem').mockImplementation((key, text) => {
      if (key !== SAVE) return
      const { fleet, ports } = JSON.parse(text)
      ships.add(fleet.length + Object.keys(ports[port.def.id].keels).length)
    })
    for (let n = 0; n < 60 && !game.fleet.length; n++) world.run(60)
    kept.mockRestore()
    expect(game.fleet).toHaveLength(1)
    return [...ships]
  }
  expect(launch(true)).toEqual([1])
  expect(launch(false)).toEqual([1])
}, 60000)
