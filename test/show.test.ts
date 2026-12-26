import { expect, test } from 'vitest'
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

// Rotterdam has a tide, and Málaga everything else there is.
for (const [name, port] of [['finished', 'malaga'], ['middling', 'rotterdam']]) {
  test(`however often ${port} is drawn, it plays the same`, () => {
    const unseen = played(name, port, 0, 12)
    for (const every of [1, 3]) expect(played(name, port, every, 12), `a picture every ${every}`).toBe(unseen)
  }, 120000)
}
