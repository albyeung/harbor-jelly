import { expect, test } from 'vitest'
import { UPGRADES, type Port } from '../src/sim/game'
import { Quiet } from '../src/sim/quiet'
import { Terminal } from '../src/sim/terminal'
import { SCENARIOS, start } from '../bench/scenarios'
import { still } from './harness'

const STEP = 1 / 30
interface Machine { group: { position: { y: number }; scale: { y: number } } }
interface Spot { x: number; z?: number; tz?: number; sy?: number }

// Plays a port for so long with a picture every `every` steps, or with none, on a sea that is never still. `buy` is asked for before each step.
function played(name: string, port: string, every: number, minutes: number, buy: (port: Port, step: number) => void = () => {}): string {
  let clock = 0
  const water = { height: (x: number, z: number) => 0.03 * Math.sin(x * 3 + z + clock * 2), disturb: () => {}, level: 0, calm: false } as never
  const game = start({ ...SCENARIOS[name], port })
  const terminal = new Terminal(game, game.port, water)
  // Where everything is, which is nobody else's business. Looked at on the way, for a crane that was late for once soon catches up.
  const inside = terminal as unknown as { ships: Spot[]; carriers: Spot[]; cranes: Spot[]; gantries: Map<number, Spot> }
  const trail: number[] = []
  for (let n = 1; n <= (minutes * 60) / STEP; n++) {
    clock += STEP
    game.tick(STEP)
    buy(game.port, n)
    terminal.update(STEP)
    if (every && n % every === 0) terminal.show(STEP * every)
    if (n % 15) continue
    const all: Spot[] = [...inside.ships, ...inside.carriers, ...inside.cranes, ...inside.gantries.values(), ...terminal.traffic.trucks]
    for (const { x, z = 0, tz = 0, sy = 0 } of all) trail.push(x, z, tz, sy)
  }
  terminal.snapshot()
  const { stats, money, permits, reliability, yardImports, yardExports } = game.port
  return JSON.stringify([stats, money, permits, reliability, yardImports, yardExports, terminal.lost, terminal.flow, trail])
}

test('a picture that shows many steps at once makes no more of a wave than any other', () => {
  const most = (every: number) => {
    let top = 0
    const water = { height: () => 0, disturb: (_x: number, _z: number, amount: number) => { top = Math.max(top, Math.abs(amount)) }, level: 0, calm: false } as never
    const game = start(SCENARIOS.middling)
    const terminal = new Terminal(game, game.port, water)
    for (let n = 1; n <= 600 / STEP; n++) {
      game.tick(STEP)
      terminal.update(STEP)
      if (n % every === 0) terminal.show(STEP)
    }
    return top
  }
  expect(most(1)).toBeGreaterThan(0)
  expect(most(50)).toBeLessThan(most(1) * 1.1)
}, 60000)

test('a slip that is opened with half a hull on it has its gantry over the work from the first picture', () => {
  const game = start(SCENARIOS.middling)
  const { port } = game
  port.yards[1] = 'shipyard'
  port.gangs[1] = 1
  port.settle()
  port.stats.boxes = 1000
  const quiet = new Quiet(game, port)
  const scene = [0, 1, 2, 3].map((visit) => quiet.picture(visit)).find(({ ships }) => ships.some(({ berth }) => berth === 1))!
  const terminal = new Terminal(game, port, still(), scene)
  terminal.rehearse(1)
  terminal.show(STEP)
  const { fixtures } = terminal as unknown as { fixtures: Map<number, { fixture: { moving: { position: { x: number } } } }> }
  const { position } = fixtures.get(1)!.fixture.moving
  const first = position.x
  expect(Math.abs(first)).toBeGreaterThan(0.05)
  for (let n = 0; n < 30; n++) {
    game.tick(STEP)
    terminal.update(STEP)
    terminal.show(STEP)
  }
  expect(position.x).toBeCloseTo(first, 1)
})

test('a machine improved again before it has risen stands where it stood, and as tall', () => {
  const standing = (gap: number) => {
    const game = start({ ...SCENARIOS.young, port: 'malaga' }), { levels } = game.port, terminal = new Terminal(game, game.port, still())
    const go = (steps: number) => {
      for (; steps > 0; steps--) {
        game.tick(STEP)
        terminal.update(STEP)
        terminal.show(STEP)
      }
    }
    // Another of each to begin with, and all of them better ones: first by their drives, then by their height.
    Object.assign(levels, { crane: levels.crane + 1, carrier: levels.carrier + 1, yardBlock: levels.yardBlock + 1 })
    go(gap)
    Object.assign(levels, { craneSpeed: 12, carrierSpeed: 12, yardCrane: 12 })
    go(gap)
    Object.assign(levels, { spreader: 1, yardSpreader: 1 })
    go(60)
    const { cranes, carriers, gantries } = terminal as unknown as { cranes: Machine[]; carriers: Machine[]; gantries: Map<number, Machine> }
    return [cranes, carriers, [...gantries.values()]].map((all) => all.map(({ group: { position, scale } }) => [position.y, scale.y].map((n) => n.toFixed(6)).join(' × ')))
  }
  // Two seconds apart each has long come to rest.
  const slowly = standing(60)
  for (const gap of [1, 3, 5, 8, 12]) expect(standing(gap), `${gap} steps apart`).toEqual(slowly)
})

// Rotterdam has a tide, and Málaga everything else there is.
for (const [name, port] of [['finished', 'malaga'], ['middling', 'rotterdam']]) {
  test(`however often ${port} is drawn, it plays the same`, () => {
    const unseen = played(name, port, 0, 12)
    for (const every of [1, 3]) expect(played(name, port, every, 12), `a picture every ${every}`).toBe(unseen)
  }, 120000)
}

// A better machine takes the place of the one that is there, in the middle of its work, and rises out of the ground.
test('it plays the same drawn or not while its machines are exchanged at work', () => {
  const kinds = ['carrierSpeed', 'yardCrane', 'yardSpreader', 'craneSpeed', 'spreader', 'truckSpeed'] as const
  const swap = ({ levels }: Port, step: number) => {
    if (step % 97 === 0) for (const { id, max } of UPGRADES.filter((one) => kinds.some((kind) => kind === one.id))) levels[id] = levels[id] ? 0 : max
  }
  for (const port of ['malaga', 'rotterdam']) expect(played('middling', port, 1, 6, swap), port).toBe(played('middling', port, 0, 6, swap))
}, 120000)
