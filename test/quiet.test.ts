import { expect, test } from 'vitest'
import { UPGRADES, type Game, type Port } from '../src/sim/game'
import { outlook } from '../src/sim/outlook'
import { callOf, PICTURES, Quiet, type Scene } from '../src/sim/quiet'
import { chance, reseed } from '../src/sim/random'
import { quayLift, riseOf } from '../src/sim/rates'
import type { Call } from '../src/sim/ship'
import { Terminal } from '../src/sim/terminal'
import type { Water } from '../src/water'
import { SCENARIOS, start } from '../bench/scenarios'
import { firstMachines, maxOut, sim, still, type Sim } from './harness'

const young = (port: Port) => Object.assign(port.levels, { crane: 1, carrier: 3, craneSpeed: 1, carrierSpeed: 1 })
const middling = (port: Port) => {
  firstMachines(port)
  port.contracts = port.def.contracts.slice(0, 5).map((c) => c.id)
}
const finished = (port: Port) => {
  maxOut(port)
  for (const { id } of UPGRADES) port.levels[id] = port.maxLevel(id)
  port.contracts = port.def.contracts.slice(0, 10).map((c) => c.id)
}
// A port that has been at work for a while.
function working(seed: number, build: (port: Port) => void, seconds = 1200): Sim {
  reseed(seed)
  const s = sim((game: Game) => build(game.ports[0]))
  s.terminal.hasty = true
  s.run(seconds)
  return s
}
// Lets a port go by on its numbers alone.
function rest(game: Game, quiet: Quiet, seconds: number, each = () => {}): void {
  for (let t = 0; t < seconds; t++) {
    game.tick(1)
    quiet.tick(1)
    each()
  }
}

for (const [name, build, seconds] of [['young', young, 3600], ['middling', middling, 2400], ['finished', finished, 1500]] as const) {
  test(`the numbers of a ${name} port agree with what it does when it is run`, () => {
    const { game, port, terminal, run } = working(11, build)
    const { earned, boxes } = port.stats
    let berths = 0
    let queue = 0
    run(seconds, () => {
      berths += terminal.occupied / seconds
      queue += terminal.waiting / seconds
    })
    const view = outlook(game, port)
    const ratio = (view.pays * seconds) / (port.stats.earned - earned)
    expect(ratio).toBeGreaterThan(0.8)
    expect(ratio).toBeLessThan(1.25)
    expect((view.boxes * seconds) / (port.stats.boxes - boxes)).toBeCloseTo(1, 0)
    expect(Math.abs(view.berths - berths)).toBeLessThan(0.6)
    expect(Math.abs(view.queue - queue)).toBeLessThan(1.5)
  }, 120000)
}

// Ports nobody would build. The laws have to hold for them as well: one slow link holds up everything else.
const odd: [string, (port: Port) => void][] = [
  ['one tractor at a finished port', (port) => { finished(port); port.levels.carrier = 0 }],
  ['two yard blocks at a finished port', (port) => { finished(port); port.levels.yardBlock = 0 }],
  ['the slowest cranes at a finished port', (port) => { finished(port); port.levels.craneSpeed = 0 }],
  ['four berths and one tractor at a young port', (port) => { young(port); port.levels.berth = port.levels.crane = 3; port.levels.carrier = 0 }],
]
for (const [name, build] of odd) {
  test(`the numbers hold for ${name}`, () => {
    const { game, port, run } = working(17, build)
    const { boxes, earned } = port.stats
    run(1500)
    const view = outlook(game, port)
    for (const ratio of [(view.boxes * 1500) / (port.stats.boxes - boxes), (view.pays * 1500) / (port.stats.earned - earned)]) {
      expect(ratio).toBeGreaterThan(0.65)
      expect(ratio).toBeLessThan(1.5)
    }
  }, 120000)
}

test('one tractor and radios do not bring a finished port to a stop', () => {
  const { port, run } = working(17, (port) => { finished(port); port.levels.carrier = 0 }, 1100)
  const boxes = port.stats.boxes
  run(400)
  expect(port.stats.boxes - boxes).toBeGreaterThan(60)
}, 120000)

test('a quay crane takes as long over a box as its speeds and distances say', () => {
  const { game, port, terminal } = working(19, young, 60)
  const crane = terminal['cranes'][0]
  const times: number[] = []
  let began: number | null = null
  // The lift under way as the clock starts is not a whole one.
  const lifting = () => crane.task !== null
  while (lifting()) {
    game.tick(0.05)
    terminal.update(0.05)
  }
  for (let t = 0; t < 900 / 0.05; t++) {
    game.tick(0.05)
    terminal.update(0.05)
    if (crane.task?.kind === 'unload') began ??= game.time
    else if (began !== null) {
      times.push(game.time - began)
      began = null
    }
  }
  const levels = port.levels
  const { fetch, across, set } = quayLift('coaster', 6, riseOf(levels), crane.speed, 1, 1)
  // From one that follows straight on another no end is seen, so the shortest are the single lifts.
  expect(Math.min(...times)).toBeGreaterThan(0.75 * (fetch + 2 * across + set))
  expect(Math.min(...times)).toBeLessThan(1.35 * (fetch + 2 * across + set))
}, 60000)

test('behind a slow gate the yard fills up, and only then does the port feel it', () => {
  const { game, port } = working(23, (port) => { middling(port); port.levels.gate = 0 }, 60)
  const quiet = new Quiet(game, port)
  const { pays, piling, space } = quiet.outlook
  expect(piling).toBeGreaterThan(0)
  rest(game, quiet, (0.5 * space) / piling)
  expect(quiet.outlook.pays / pays).toBeGreaterThan(0.95)
  rest(game, quiet, (0.8 * space) / piling)
  expect(quiet.outlook.pays / pays).toBeLessThan(0.7)
  expect(port.yardImports).toBeLessThanOrEqual(space)
})

test('a port out of sight earns its average, pays its hands and earns its stamps', () => {
  const { game, port } = working(3, middling, 300)
  const quiet = new Quiet(game, port)
  const { earned, wages, onTime } = port.stats
  const permits = port.permits * 10 + port.stamps
  rest(game, quiet, 1800)
  expect((port.stats.earned - earned) / 1800).toBeCloseTo(quiet.outlook.pays, 0)
  expect(port.stats.wages - wages).toBe(game.payroll(port) * 30)
  expect(port.stats.onTime).toBeGreaterThan(onTime)
  expect(port.permits * 10 + port.stamps).toBeGreaterThan(permits)
})

test('the pictures of a port are few, stay the same, and change with what is bought', () => {
  const { game, port } = working(5, middling, 120)
  const look = (visit: number) => {
    const { ships, queue } = new Quiet(game, port).picture(visit)
    return JSON.stringify([ships.map(({ berth, call, done }) => [berth, call.contract, done]), queue.map((call) => call.contract)])
  }
  const all = Array.from({ length: PICTURES }, (_, k) => look(k))
  expect(new Set(all).size).toBeGreaterThan(1)
  expect(look(PICTURES)).toBe(all[0])
  port.levels.craneSpeed++
  expect(Array.from({ length: PICTURES }, (_, k) => look(k))).not.toEqual(all)
  // Between them they hold about as many ships as there usually are.
  const quiet = new Quiet(game, port)
  const here = Array.from({ length: PICTURES }, (_, k) => quiet.picture(k).ships.length + quiet.picture(k).queue.length)
  const usual = quiet.outlook.berths + quiet.outlook.queue
  expect(Math.abs(here.reduce((sum, n) => sum + n, 0) / PICTURES - usual)).toBeLessThan(0.8)
})

test('a port opens on a picture and goes on from there', () => {
  const { game, port } = working(7, finished, 200)
  const scene = new Quiet(game, port).picture(2)
  const before = { money: port.money, company: game.company, stats: { ...port.stats }, stamps: port.stamps }
  const terminal = new Terminal(game, port, still(), scene)
  terminal.rehearse(20)
  // Opening it is worth nothing by itself.
  expect({ money: port.money, company: game.company, stats: { ...port.stats }, stamps: port.stamps }).toEqual(before)
  expect(terminal.occupied).toBe(scene.ships.length)
  expect(terminal.waiting).toBe(scene.queue.length)
  terminal.hasty = true
  for (let t = 0; t < 600 / 0.05; t++) {
    game.tick(0.05)
    terminal.update(0.05)
  }
  expect(port.stats.ships - before.stats.ships).toBeGreaterThan(5)
  expect(terminal.traffic.overlaps).toBe(0)
}, 60000)

test('whoever comes straight back finds the same ships, further on', () => {
  const { game, port, terminal } = working(9, middling, 900)
  const left = terminal.leave()
  expect(left.ships.length).toBeGreaterThan(0)
  const quiet = new Quiet(game, port, left)
  rest(game, quiet, 10)
  const back = quiet.scene(0)
  const names = (ships: typeof left.ships) => ships.map(({ berth, call }) => `${berth} ${call.name} ${call.arrivedAt}`)
  for (const name of names(back.ships.filter(({ call }) => call.arrivedAt < game.time - 10))) {
    expect([...names(left.ships), ...left.queue.map((call) => name.slice(0, 2) + `${call.name} ${call.arrivedAt}`)]).toContain(name)
  }
  for (const ship of back.ships) {
    const was = left.ships.find(({ call }) => call === ship.call)
    if (was) expect(ship.done).toBeGreaterThan(was.done)
  }
  // After a round of ships nobody keeps count any more.
  rest(game, quiet, 1000)
  expect(quiet.scene(1)).toEqual(quiet.picture(1))
})

// Goes back and forth between a port and somewhere else, so many seconds at each.
function restless(prepare: (game: Game) => void, every: number, seconds: number, each: (terminal: Terminal) => void = () => {}): Sim['game'] {
  reseed(21)
  const { game, terminal: first } = sim(prepare)
  const { port } = game
  let terminal: Terminal | null = first
  let quiet: Quiet | null = null
  for (let t = 1; t <= seconds * 20; t++) {
    game.tick(0.05)
    terminal?.update(0.05)
    quiet?.tick(0.05)
    if (terminal) each(terminal)
    if (t % (every * 20)) continue
    if (terminal) {
      quiet = new Quiet(game, port, terminal.leave())
      terminal = null
    } else {
      terminal = new Terminal(game, port, still(), quiet!.scene(t))
      quiet = null
    }
  }
  return game
}

test('coming and going neither saves the wages nor brings in more ships', () => {
  const asking = (every: number) => {
    const seen = new Set<number>()
    const { port, payroll } = ((game) => ({ port: game.port, payroll: game.payroll(game.port) }))(
      restless((game) => middling(game.ports[0]), every, 1200, ({ requests }) => requests.forEach(({ until }) => seen.add(until))))
    // Twenty minutes, give or take the last payday.
    expect(Math.abs(port.stats.wages - payroll * 20), `every ${every} s`).toBeLessThanOrEqual(payroll)
    return seen.size
  }
  const [stays, goes] = [asking(5000), asking(20)]
  expect(goes).toBeLessThanOrEqual(stays + 1)
}, 60000)

test('a port looked in on every twenty seconds is credited with the ships of one left alone', () => {
  // What was not yet a whole ship was forgotten at each visit, so a port seen often enough never earned a stamp out of sight.
  const count = (visits: number) => {
    const game = start(SCENARIOS.middling)
    for (let n = 0; n < visits; n++) {
      const quiet = new Quiet(game, game.port)
      for (let t = 0; t < (3600 / visits) * 30; t++) {
        game.tick(1 / 30)
        quiet.tick(1 / 30)
      }
      quiet.scene(n)
    }
    return game.port.stats
  }
  const [often, never] = [count(180), count(1)]
  expect(never.ships).toBeGreaterThan(20)
  expect(Math.abs(often.ships - never.ships)).toBeLessThanOrEqual(2)
  expect(Math.abs(often.boxes - never.boxes)).toBeLessThanOrEqual(0.02 * never.boxes)
  expect(often.wages).toBe(never.wages)
})

test('a rush job, a ship of the player\'s own and one off the timetable are judged out of sight as they are in sight', () => {
  // They brought their money and nothing else: no stamp, no better name, no end to a run of ships on time.
  const quietly = (call: Partial<Call>, late = false) => {
    const game = start({ ...SCENARIOS.middling, port: 'yokohama' })
    const port = game.port
    port.contracts = []
    port.reliability = 80
    if (call.own !== undefined) game.commission(port, { name: 'ADA', hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' }).due = 0
    const quiet = new Quiet(game, port)
    const full: Call = {
      name: 'X', ship: 'feeder', hull: '#ffffff', unload: 10, load: 10, fee: 10, bonus: 1000, window: late ? 1 : 5000, arrivedAt: game.time, contract: null, cargo: 'goods', ...call,
    }
    if (full.urgent) port.urgent = full
    if (call.own === undefined) quiet.enqueue(full)
    for (let t = 0; t < 1200 && !port.stats.ships; t++) {
      game.tick(1)
      quiet.tick(1)
    }
    return { onTime: port.stats.onTime, late: port.stats.late, stamps: port.stamps, better: port.reliability > 80, ships: port.stats.ships }
  }
  const good = { onTime: 1, late: 0, stamps: 1, better: true, ships: 1 }
  expect(quietly({}), 'off the timetable').toEqual(good)
  expect(quietly({ urgent: { times: 3, pay: 100, stake: 50, what: '' }, fee: 0 }), 'a rush job').toEqual(good)
  expect(quietly({ own: 1 }), 'of the player\'s own').toEqual(good)
  expect(quietly({}, true)).toEqual({ onTime: 0, late: 1, stamps: 0, better: false, ships: 1 })
})

test('a typhoon is not put off by going away and coming back', () => {
  let struck = 0
  const game = restless((game) => {
    const port = game.ports.find(({ def }) => def.rules?.typhoon)!
    for (const one of game.ports) one.owned = one === port
    game.active = game.ports.indexOf(port)
    port.due.typhoon = game.time + 100
  }, 15, 240, (terminal) => { if (terminal.typhoon) struck++ })
  expect(struck).toBeGreaterThan(0)
  expect(game.port.due.typhoon).toBeGreaterThan(game.time)
}, 60000)

test('what a ship has earned and is to be paid as she leaves in time goes with her, wherever the player is', () => {
  const { game, port, terminal } = working(3, middling)
  const scene = terminal.leave()
  const line = port.contract(port.contracts[0])
  const call = { ...callOf(line, game.time), window: 1e6 }
  const quiet = new Quiet(game, port, { ...scene, queue: [], ships: [{ berth: 0, call, done: 0.5, held: 5000 }] })
  // Back again before she sails: it is still hers to win.
  expect(quiet.scene(0).ships[0].held).toBe(5000)
  const back = new Terminal(game, port, still(), quiet.scene(0))
  expect(back.leave().ships[0].held).toBe(5000)
  // Not back: it is paid as she leaves, on top of the average.
  const twin = working(3, middling)
  const other = new Quiet(twin.game, twin.port, { ...scene, queue: [], ships: [{ berth: 0, call: { ...call }, done: 0.5 }] })
  rest(game, quiet, 900)
  rest(twin.game, other, 900)
  expect(port.stats.earned - twin.port.stats.earned).toBeCloseTo(5000, 0)
}, 60000)

test('all that a ship of the player\'s own brings the port is on her own record, in sight or out of it', () => {
  const voyage = (sight: boolean, window: number) => {
    const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
    // Nobody else is about, so that whatever the port takes in or pays is hers.
    port.contracts = []
    const ship = game.commission(port, { name: 'ADA', hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' })
    const { earned } = port.stats
    const call = { ...game.hail(ship, port), window }
    ship.calling = true
    // Half of her boxes are done and paid for, but for the fruit, which is paid for as she leaves if that is in time.
    const scene = { ships: [{ berth: 0, call, done: 0.5, held: 4000 }], queue: [], due: [], imports: 0, exports: 200 }
    const at = sight ? new Terminal(game, port, still(), scene) : new Quiet(game, port, scene)
    for (let n = 0; n < 3000 * 20 && !ship.voyages; n++) {
      game.tick(0.05)
      if (at instanceof Terminal) at.update(0.05)
      else at.tick(0.05)
    }
    expect(ship.voyages).toBe(1)
    return { port: Math.round(port.stats.earned - earned), ship: Math.round(ship.earned) }
  }
  for (const sight of [true, false]) {
    const [inTime, late] = [voyage(sight, 1e6), voyage(sight, 1)]
    expect(inTime.ship, sight ? 'in sight' : 'out of sight').toBe(inTime.port)
    expect(late.ship, sight ? 'in sight' : 'out of sight').toBe(late.port)
    expect(inTime.port - late.port).toBeGreaterThan(3900)
  }
}, 60000)

// A port out of sight, and one ship of the player's own who is due there this moment.
const expecting = () => {
  const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
  const ship = game.commission(port, { name: 'ADA', hull: '#ffffff', size: 'feeder', engine: 1, fit: 'goods' })
  ship.due = game.time
  return { game, port, ship, quiet: new Quiet(game, port), cost: game.voyageCost(ship) }
}

test('a ship of the player\'s own that is worked out of sight is in port: she is not sold there, and changes her trade when she is done', () => {
  const { game, port, ship, quiet } = expecting()
  const other = game.ports.find((one) => one !== port)!
  other.owned = true
  other.levels.dredge = 5
  rest(game, quiet, 30)
  expect(ship.calling).toBe(true)
  const { money } = port
  expect(game.sell(ship.id)).toBeNull()
  expect([game.fleet.length, port.money >= money]).toEqual([1, true])
  // Sent to trade elsewhere she is still here, is paid for all her boxes, and only then makes for her new port.
  expect(game.setTrade(ship.id, other.def.id, null)).toBe(true)
  expect(ship.at).toBe(port.def.id)
  rest(game, quiet, 900)
  expect([ship.voyages, ship.at, ship.calling]).toEqual([1, other.def.id, false])
  const once = ship.earned
  expect(once).toBeGreaterThan(0)
  // Nothing of her is left behind: when she comes again her call takes as long as any.
  expect(game.setTrade(ship.id, port.def.id, null)).toBe(true)
  ship.due = game.time
  rest(game, quiet, 30)
  expect(ship.voyages).toBe(1)
  // How long she waits for a berth is not the same each time.
  for (let t = 0; t < 2000 && ship.voyages < 2; t++) rest(game, quiet, 1)
  expect(ship.voyages).toBe(2)
  expect(ship.earned).toBeCloseTo(2 * once, 6)
})

test('whoever looks in on a ship of the player\'s own finds her as far as she has got, and she is paid for each box once', () => {
  const voyage = (every: number) => {
    const { game, port, ship, quiet: first, cost } = expecting(), began = game.time
    let at: Quiet | Terminal = first
    for (let n = 1; n <= 1500 * 20 && !ship.voyages; n++) {
      game.tick(0.05)
      if (at instanceof Terminal) at.update(0.05)
      else at.tick(0.05)
      if (n % (every * 20)) continue
      const { handled } = ship
      if (at instanceof Quiet) {
        at = new Terminal(game, port, still(), at.scene(0))
        const { ships, queue } = at as unknown as { ships: { call: Call | null; share: () => number }[]; queue: Call[] }
        const here = [...ships, ...queue.map((call) => ({ call, share: () => 0 }))].filter(({ call }) => call?.own === ship.id)
        const left = here.map((one) => Math.round((1 - one.share()) * (one.call!.unload + one.call!.load)))
        if (ship.calling) expect(left).toEqual([2 * ship.aboard - handled])
      } else at = new Quiet(game, port, at.leave())
    }
    expect(ship.voyages, `looked in on every ${every} s`).toBe(1)
    return { earned: ship.earned + cost, took: game.time - began }
  }
  const [never, often] = [voyage(5000), voyage(45)]
  expect(often.earned).toBeCloseTo(never.earned, 6)
  expect(often.took / never.took).toBeGreaterThan(0.7)
  expect(often.took / never.took).toBeLessThan(1.4)
}, 60000)

test('a ship off the timetable is paid for every box she brings, however often the player looks in', () => {
  const visit = (every: number) => {
    const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
    port.urgent = null
    const call: Call = { ...callOf(port.def.contracts[0], game.time), contract: null }
    const earnBy = game.earnBy.bind(game)
    let paid = 0
    game.earnBy = (from, amount, at, boxes = 0) => {
      if (from.contract === null && !from.work) paid += boxes
      earnBy(from, amount, at, boxes)
    }
    let at: Quiet | Terminal = new Quiet(game, port, { ships: [], queue: [call], due: [], imports: 0, exports: 400 })
    for (let n = 1; n <= 400 * 20; n++) {
      game.tick(0.05)
      if (at instanceof Terminal) at.update(0.05)
      else at.tick(0.05)
      if (n % (every * 20)) continue
      if (at instanceof Quiet) {
        at = new Terminal(game, port, still(), at.scene(n))
        // As the loading screen does, during which nobody is paid.
        at.rehearse(20)
      } else at = new Quiet(game, port, at.leave())
    }
    return [paid, call.unload + call.load]
  }
  for (const every of [15, 45, 60]) {
    const [paid, all] = visit(every)
    expect(paid, `looked in on every ${every} s`).toBeCloseTo(all, 6)
  }
}, 60000)

// A ship off the timetable at a busy port that the player has left, and when each box of hers was paid for.
const abandoned = (scene: (call: Call) => Scene) => {
  const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
  port.urgent = null
  const call: Call = { ...callOf(port.def.contracts[0], game.time), contract: null, unload: 60, load: 60, window: 1e6, bonus: 0 }
  const quiet = new Quiet(game, port, scene(call))
  const paid: number[] = []
  const { earnBy } = game
  game.earnBy = (from, amount, at, boxes = 0) => {
    if (from === call && boxes) paid.push(...Array.from({ length: boxes }, () => game.time))
    earnBy.call(game, from, amount, at, boxes)
  }
  return { game, port, quiet, call, paid }
}

test('a list of ships running out finishes no work, pays nobody and lets no ship go', () => {
  // The ships that were there when the player left are remembered for a round of them. Whoever was not done by then was done at once, and paid in full.
  const { game, port, quiet, call, paid } = abandoned((one) => ({ ships: [], queue: [one], due: [], imports: 0, exports: 400 }))
  const each = quiet.outlook.each[call.cargo]
  // A strike that goes on for longer than the list.
  port.holdUntil = game.time + 1000
  rest(game, quiet, 999)
  expect(paid).toEqual([])
  rest(game, quiet, 30)
  expect(paid.length).toBeLessThanOrEqual(Math.ceil(30 / each) + 1)
  rest(game, quiet, 3000)
  expect(paid.length).toBe(call.unload + call.load)
  // Box by box, and never more at once than the cranes can move.
  const most = Math.max(...paid.map((at) => paid.filter((one) => one === at).length))
  expect(most).toBeLessThanOrEqual(Math.ceil(1 / each) + 1)
  expect(paid.at(-1)! - paid[0]).toBeGreaterThan(0.95 * (call.unload + call.load - 1) * each)
})

test('a ship is worked at the pace of the cranes there are, also when they change while she is at it', () => {
  const { game, port, quiet, call, paid } = abandoned((one) => ({ ships: [{ berth: 0, call: Object.assign(one, { unload: 300, load: 300 }), done: 0 }], queue: [], due: [], imports: 0, exports: 400 }))
  const pace = () => quiet.outlook.each[call.cargo]
  const before = pace()
  while (paid.length < 300) rest(game, quiet, 1)
  Object.assign(port.levels, { craneSpeed: 0, carrierSpeed: 0 })
  // The averages are worked out anew once a minute.
  rest(game, quiet, 61)
  const [from, done] = [game.time, paid.length]
  expect(done).toBeLessThan(500)
  while (paid.length < 600) rest(game, quiet, 1)
  expect(pace()).toBeGreaterThan(1.3 * before)
  expect((game.time - from) / (600 - done) / pace()).toBeGreaterThan(0.95)
  expect((game.time - from) / (600 - done) / pace()).toBeLessThan(1.1)
})

test('ships that are settled by themselves are as often late out of sight as those of a line, and not all of them or none', () => {
  const game = start(SCENARIOS.middling), { port } = game
  // A queue now and then.
  port.contracts.length = 4
  const quiet = new Quiet(game, port)
  const { line, onTime } = quiet.outlook.trips[1]
  let prompt = 0
  for (let n = 0; n < 200; n++) {
    const call: Call = { ...callOf(line, game.time), name: `STRAY ${n}`, contract: null, fee: 0, bonus: 0 }
    quiet.enqueue(call)
    while (port.accounts.length) rest(game, quiet, 1)
    if (game.time - call.arrivedAt <= call.window) prompt++
  }
  expect(onTime).toBeGreaterThan(0.2)
  expect(onTime).toBeLessThan(0.8)
  expect(Math.abs(prompt / 200 - onTime)).toBeLessThan(0.12)
})

test('whatever is thrown away as the player comes and goes, a ship that is settled by herself is not', () => {
  const { game, port, terminal } = working(3, middling)
  const line = port.contract(port.contracts[0])
  const call: Call = { ...callOf(line, game.time), contract: null, unload: 24, load: 16, window: 1e6, bonus: 0 }
  terminal.enqueue(call)
  for (let n = 0; n < 2000 * 20 && !(terminal as unknown as { ships: { call: Call | null; unloaded: number }[] }).ships.some((ship) => ship.call === call && ship.unloaded > 8); n++) {
    game.tick(0.05)
    terminal.update(0.05)
  }
  // The scene is only what there is to see. Nobody passes it on, and the port has all that is owing all the same.
  terminal.leave()
  const has = (quiet: Quiet) => quiet.scene(0).ships.find((ship) => ship.call.contract === null)
  const ship = has(new Quiet(game, port))
  expect(ship?.done).toBeGreaterThan(0.1)
  expect(has(new Quiet(game, port))).toEqual(ship)
})

test('a visit gives a ship that waits behind a rush job no time of its own', () => {
  // The seconds in which a port finds its feet before anyone sees it were given back to her too, twenty at every visit.
  const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
  const call = callOf(port.def.contracts[0], game.time)
  port.urgent = { ...call, contract: null, urgent: { times: 3, pay: 100, stake: 50, what: '' } }
  const before = call.arrivedAt
  new Terminal(game, port, still(), { ships: [], queue: [port.urgent, call], due: [], imports: 0, exports: 0 }).rehearse(20)
  expect(call.arrivedAt).toBe(before)
})

test('a ship kept waiting by a rush job is given that time back out of sight as well', () => {
  const game = start({ ...SCENARIOS.middling, port: 'malaga' }), { port } = game
  port.contracts = []
  const job: Call = { ...callOf(port.def.contracts[0], game.time), contract: null, unload: 100, load: 0, fee: 0, window: 1e6, urgent: { times: 3, pay: 100, stake: 50, what: '' } }
  const call: Call = { ...callOf(port.def.contracts[0], game.time), contract: null, window: 1e6 }
  const came = call.arrivedAt
  // One berth, and the rush job has it.
  port.levels.berth = 0
  port.urgent = job
  const quiet = new Quiet(game, port)
  quiet.enqueue(call)
  rest(game, quiet, 60)
  expect(call.arrivedAt - came).toBeCloseTo(60, 0)
})

test('the cathedral forgives a late ship out of sight as it does in sight', () => {
  const reliability = (stage: number) => {
    const { game } = sim()
    const port = game.ports.find(({ city }) => city)!
    port.reliability = 100
    port.contracts = port.def.contracts.slice(0, 5).map(({ id }) => id)
    if (stage) port.city!.things.push({ kind: 'sights', style: 'catedral', stage } as never)
    // One slow crane for five lines: nearly every ship is late.
    const quiet = new Quiet(game, port)
    port.stats.boxes = 1
    rest(game, quiet, 1800)
    return { reliability: port.reliability, late: port.stats.late }
  }
  const [bare, blessed] = [reliability(0), reliability(2)]
  expect(bare.reliability).toBeLessThan(60)
  expect(blessed.reliability).toBeGreaterThan(bare.reliability)
  expect(blessed.late).toBeGreaterThan(0)
})

test('a rush job left behind is still won or lost, once', () => {
  const { game, port, terminal } = working(13, finished, 900)
  port.money = 1e9
  terminal.summonUrgent()
  expect(terminal.hurryIn()).toBe(true)
  const quiet = new Quiet(game, port, terminal.leave())
  rest(game, quiet, 900)
  expect(port.urgent).toBeNull()
})

test('the same save plays out the same, whatever the waves do', () => {
  const play = (waves: () => number) => {
    reseed(31)
    const { game, port } = sim((game: Game) => finished(game.ports[0]))
    const terminal = new Terminal(game, port, { height: waves, disturb: () => {} } as unknown as Water)
    for (let t = 0; t < 400 * 30; t++) {
      game.tick(1 / 30)
      terminal.update(1 / 30)
    }
    return [port.money, port.stats, chance()]
  }
  const still = play(() => 0)
  let turn = 0
  expect(play(() => 0.012 * Math.sin(turn++ * 1.7))).toEqual(still)
}, 90000)
