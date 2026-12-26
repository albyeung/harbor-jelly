import { expect, test } from 'vitest'
import { Quiet } from '../src/sim/quiet'
import { Terminal } from '../src/sim/terminal'
import { SCENARIOS, start } from '../bench/scenarios'

const STEP = 1 / 30

// Plays a port for so long with a picture every `every` steps, or with none, on a sea that is never still.
function played(name: string, port: string, every: number, minutes: number): string {
  let clock = 0
  const water = { height: (x: number, z: number) => 0.03 * Math.sin(x * 3 + z + clock * 2), disturb: () => {}, level: 0, calm: false } as never
  const game = start({ ...SCENARIOS[name], port })
  const terminal = new Terminal(game, game.port, water)
  for (let n = 1; n <= (minutes * 60) / STEP; n++) {
    clock += STEP
    game.tick(STEP)
    terminal.update(STEP)
    if (every && n % every === 0) terminal.show(STEP * every)
  }
  terminal.snapshot()
  // Where everything is, which is nobody else's business.
  const { ships, trucks } = terminal as unknown as Record<'ships' | 'trucks', { x: number; z: number }[]>
  const at = ({ x, z }: { x: number; z: number }) => [x, z]
  const { stats, money, permits, reliability, yardImports, yardExports } = game.port
  return JSON.stringify([stats, money, permits, reliability, yardImports, yardExports, terminal.lost, terminal.flow, ships.map(at), trucks.map(at)])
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
  const terminal = new Terminal(game, port, { height: () => 0, disturb: () => {}, level: 0, calm: false } as never, scene)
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

// Rotterdam has a tide, and Málaga everything else there is.
for (const [name, port] of [['finished', 'malaga'], ['middling', 'rotterdam']]) {
  test(`however often ${port} is drawn, it plays the same`, () => {
    const unseen = played(name, port, 0, 12)
    for (const every of [1, 3]) expect(played(name, port, every, 12), `a picture every ${every}`).toBe(unseen)
  }, 120000)
}
