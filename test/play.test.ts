// Whole games played by chance: ports at work, decisions, going from port to port, closing and opening. What must hold after every move is
// held to books and a clock of the test's own. A failure prints the shortest list of moves that still shows it, and the seed to play it again.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { COMPANY_SHARE, PAYDAY, PORTS, type Game, type Port } from '../src/sim/game'
import { TICK } from '../src/sim/clock'
import type { Quiet } from '../src/sim/quiet'
import type { Call } from '../src/sim/ship'
import { founded, moves, patience, quote, setups, tries, type Move, type Setup } from './ports'
import { faults } from './sound'
import { World } from './world'

// What a port ought to have. Every way money can move is written down as it happens, and how many paydays there should have been goes by a
// clock of the books' own.
class Books {
  private purses = new Map<Port, number>()
  private clocks = new Map<Port, number>()
  private paydays = new Map<Port, number>()
  private markets = new Map<Port, number>()
  private company: number
  constructor(private game: Game, private world: World) {
    this.company = game.company
    for (const port of game.ports) {
      this.purses.set(port, port.money)
      this.clocks.set(port, port.due.wages)
      this.paydays.set(port, 0)
      this.markets.set(port, port.trade.clock - port.due.wages)
    }
    const { earn, spend, wager, settleUp, payWages } = game
    game.payWages = (port) => {
      had.paydays++
      this.put(port, -game.payroll(port))
      this.paydays.set(port, this.paydays.get(port)! + 1)
      return payWages.call(game, port)
    }
    game.earn = (sum, port) => {
      this.put(port, sum > 0 ? sum * (1 - COMPANY_SHARE) : sum)
      this.company += sum > 0 ? sum * COMPANY_SHARE : 0
      earn.call(game, sum, port)
    }
    game.spend = (sum, port) => {
      this.put(port, -sum)
      spend.call(game, sum, port)
    }
    game.wager = (port, call) => {
      const done = wager.call(game, port, call)
      if (done && !game.god) this.put(port, -call.urgent!.stake)
      return done
    }
    game.settleUp = (port, call, onTime) => {
      had['rush jobs settled']++
      this.put(port, call.urgent!.stake)
      return settleUp.call(game, port, call, onTime)
    }
  }
  private put(port: Port, sum: number): void {
    this.purses.set(port, this.purses.get(port)! + sum)
  }

  step(): void {
    for (const port of this.game.owned) this.clocks.set(port, this.clocks.get(port)! + TICK)
  }
  paid(asked: NonNullable<ReturnType<typeof quote>>, god: boolean): void {
    if (!asked.may) return
    if (asked.from === 'company') this.company -= god ? 0 : asked.cash
    else if (asked.from && !god) this.put(asked.from, -asked.cash)
    if (asked.to && asked.gives) this.put(asked.to, asked.gives)
  }
  check(): void {
    const near = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))
    for (const port of this.game.owned) {
      expect(near(port.money, this.purses.get(port)!), `${port.def.id} has $${port.money}, and by the books $${this.purses.get(port)}`).toBe(true)
      // A payday comes within a step of the full minute, and within a second more out of sight, where a port reckons once a second.
      const slack = 1.5 * TICK + (this.world.quiet.has(port) ? 1 : 0)
      const clock = this.clocks.get(port)!
      expect(Math.abs(port.trade.clock - this.markets.get(port)! - clock), `seconds that went by at ${port.def.id} without its market noticing`).toBeLessThan(slack)
      const paydays = this.paydays.get(port)!
      expect(paydays, `paydays at ${port.def.id} after ${clock} seconds`).toBeGreaterThanOrEqual(Math.floor((clock - slack) / PAYDAY))
      expect(paydays, `paydays at ${port.def.id} after ${clock} seconds`).toBeLessThanOrEqual(Math.floor((clock + slack) / PAYDAY))
    }
    expect(near(this.game.company, this.company), `the company has $${this.game.company}, and by the books $${this.company}`).toBe(true)
  }
}

// Where the boxes of a port at work are. One may be on a hook, a tractor or a truck and so in neither yard nor ship, but no more of them than
// there is something to carry.
class Tally {
  private readonly at: Record<'imports' | 'exports', number>
  private readonly most: number
  constructor(private terminal: World['terminal'], port: Port) {
    this.at = this.stand()
    const { carrier, trailer, truckLoad, yardSpreader, spreader } = port.levels
    this.most = (1 + carrier) * (1 + trailer) + 30 * (1 + truckLoad) + port.blocks.length * (1 + yardSpreader) + 12 * (1 + spreader)
  }
  private stand() {
    const { yard, flow } = this.terminal
    return { imports: yard.count('import') + flow.gateOut - flow.landed, exports: yard.count('export') + flow.shipped - flow.gateIn }
  }
  check(port: Port): void {
    const now = this.stand()
    for (const way of ['imports', 'exports'] as const) expect(Math.abs(now[way] - this.at[way]), `${way} that came from nowhere or went there`).toBeLessThanOrEqual(this.most)
    expect(this.terminal.yardFill, port.def.id).toBeLessThanOrEqual(1)
  }
}

// Where each of the player's own ships is: at sea, or with one port, which has her on its list or at its quay until she has let go of it.
const listed = (quiet: Quiet): Call[] => {
  const { log, own } = quiet as unknown as { log: { ships: { call: Call }[]; queue: Call[] } | null; own: { call: Call }[] }
  return [...own, ...(log?.ships ?? [])].map(({ call }) => call).concat(log?.queue ?? [])
}
function astray({ game, terminal, quiet }: World): string[] {
  const alongside = (terminal as unknown as { ships: { stage: string; call: Call | null }[] }).ships.filter(({ stage }) => ['arrive', 'berth', 'work'].includes(stage)).map(({ call }) => call)
  const calls = [[game.port, [...terminal.queue, ...alongside]] as const, ...[...quiet].map(([port, rest]) => [port, listed(rest)] as const)]
  return game.fleet.flatMap(({ id, name, calling, at }) => {
    const places = calls.flatMap(([port, list]) => list.filter((call) => call?.own === id).map(() => port.def.id))
    return places.join() === (calling ? at : '') ? [] : [`${name} is ${calling ? `in port at ${at}` : 'at sea'}, and on the lists of: ${places.join() || 'nobody'}`]
  })
}

// What the games below have had in them, or they might one day hold because nothing happens in them.
const had = { boxes: 0, paydays: 0, 'ships off the timetable': 0, 'rush jobs': 0, 'rush jobs settled': 0, decisions: 0, 'voyages of own ships': 0, 'closed with a ship half-way': 0, visits: 0 }

function play(setup: Setup, list: Move[], check = true): World {
  const begun = founded(setup)
  // The player's ships are nearly in, and somebody is about to ask for a berth, so that something happens in the few minutes there are.
  begun.fleet.forEach((ship, k) => (ship.due = 5 + 20 * k))
  for (const port of begun.ports) port.due.ask = 1
  const world = new World(begun, true)
  let books = new Books(world.game, world)
  let tally = new Tally(world.terminal, world.game.port)
  let { terminal } = world
  for (const move of list) {
    const { game } = world
    if (move.do === 'wait') {
      for (let n = Math.round(move.seconds / TICK); n > 0; n--) {
        world.step()
        books.step()
      }
    } else if (move.do === 'visit') {
      had.visits += game.ports[move.port].owned && move.port !== game.active ? 1 : 0
      world.visit(game.ports[move.port])
    } else if (move.do === 'accept') world.terminal.requests.slice(0, 1).forEach(({ id }) => (had['ships off the timetable'] += world.terminal.accept(id) ? 1 : 0))
    else if (move.do === 'rush') {
      world.terminal.summonUrgent()
      had['rush jobs'] += world.terminal.hurryIn() ? 1 : 0
    } else if (move.do === 'answer') {
      const { current } = world.events
      if (current) had.decisions++
      if (current) world.events.choose(Math.min(move.choice, current.choices.length - 1))
    } else if (move.do === 'reopen') {
      const kept = ({ company, ports, fleet }: Game) => ports.map(({ def: { id }, money, permits, stamps, streak, reliability, stats, urgent, keels }) => ({
        id, money, permits, stamps, streak, reliability, stats: { ...stats }, urgent: urgent && { ...urgent, arrivedAt: 0 }, keels: JSON.stringify(keels),
        company, fleet: fleet.map(({ due: _due, calling: _calling, ...ship }) => ship),
      }))
      world.save()
      const before = kept(game)
      if (game.fleet.some(({ handled }) => handled)) had['closed with a ship half-way']++
      world.reopen(move.away)
      // What is made while the game is closed is another matter (`books.test.ts`), and starts at two minutes.
      if (check && move.away < 120) expect(kept(world.game)).toEqual(before)
      books = new Books(world.game, world)
    } else {
      const asked = quote(game, move)
      if (asked) {
        books.paid(asked, game.god)
        asked.press()
        if (move.do === 'expand') world.settle(game.ports[move.port])
      }
    }
    if (!check) continue
    expect(faults(world.game)).toEqual([])
    expect(astray(world)).toEqual([])
    books.check()
    // More to carry with, or another port altogether: count afresh.
    if (world.terminal !== terminal || move.do === 'buy') tally = new Tally(world.terminal, world.game.port)
    else tally.check(world.game.port)
    ;({ terminal } = world)
  }
  for (const { stats } of world.game.ports) had.boxes += stats.boxes
  for (const { voyages } of world.game.fleet) had['voyages of own ships'] += voyages
  return world
}
const game = fc.tuple(setups(0.6), fc.array(moves, { minLength: 1, maxLength: 24, size: 'max' }))

test('no time is lost by going back and forth', async () => {
  const trips = fc.array(fc.tuple(fc.integer({ min: 1, max: 90 }), fc.nat(2)), { minLength: 20, maxLength: 40, size: 'max' })
  await fc.assert(fc.property(setups(0.4), trips, (setup, list) => {
    const others = ['sound', 'yokohama', 'malaga']
    play({ ...setup, others }, list.flatMap(([tenths, k]): Move[] => [{ do: 'wait', seconds: tenths / 10 }, { do: 'visit', port: PORTS.findIndex(({ id }) => id === others[k]) }]))
  }), tries(6))
}, patience)
test('every dollar can be accounted for and every payday is kept, whatever is pressed and wherever the player goes', async () => {
  await fc.assert(fc.property(game, ([setup, list]) => void play(setup, list)), tries(60))
}, patience)

test('those games really have in them what can go wrong', () => {
  expect(Object.entries(had).filter(([, times]) => times < 3).map(([what]) => what), JSON.stringify(had)).toEqual([])
})

const state = ({ game: { company, wageLevel, ports, fleet, time } }: World) => JSON.stringify({ company, wageLevel, ports, fleet, time })

test('the same seed and the same moves come to the same, to the last cent', async () => {
  await fc.assert(fc.property(game, ([setup, list]) => {
    // Closing the game asks the clock on the wall how long it was, which is no part of this.
    const moves = list.filter((move) => move.do !== 'reopen')
    expect(state(play(setup, moves, false))).toBe(state(play(setup, moves, false)))
  }), tries(8))
}, patience)

test('it comes to the same at any number of pictures a second, even or not', async () => {
  const pictures = fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 10, maxLength: 200, size: 'max' })
  await fc.assert(fc.property(setups(0.6), pictures, (setup, gaps) => {
    const steps = gaps.reduce((sum, gap) => sum + gap, 0)
    const drawn = new World(founded(setup))
    // So many steps to a picture. A hair more than whole ones, so that none is left over for want of the last digit.
    drawn.watch(gaps.map((gap) => gap * TICK + 1e-9))
    const undrawn = new World(founded(setup))
    undrawn.run(steps * TICK)
    expect(state(drawn)).toBe(state(undrawn))
  }), tries(12))
}, patience)
