// What the game keeps in memory without its window, and what it grows with: `npm run bench:memory`, which goes on to measure the window as well
// (`bench/app.cjs memory`). A company of one port, ten and fifty, and a finished port that is left to run. Unlike times these hardly
// differ from one machine to the next, so a jump is worth looking into; but it is a measurement, and nothing fails by it.
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { test } from 'vitest'
import { Game, PORTS, Port } from '../src/sim/game'
import { TICK } from '../src/sim/ledger'
import { Quiet } from '../src/sim/quiet'
import { Terminal } from '../src/sim/terminal'
import { SCENARIOS, start } from './scenarios'

const water = { height: () => 0, disturb: () => {}, level: 0 } as never
setFlagsFromString('--expose-gc')
const sweep = runInNewContext('gc') as () => void
const held = () => {
  sweep()
  sweep()
  return process.memoryUsage().heapUsed
}
const KB = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`

test('a company of many ports', () => {
  const game = new Game()
  game.persist = false
  // Every port finished, which is as much as one can hold.
  const ports: Port[] = []
  const quiets: Quiet[] = []
  const add = (count: number) => {
    while (ports.length < count) {
      const port = new Port(PORTS[ports.length % PORTS.length])
      port.owned = true
      SCENARIOS.finished.prepare(port)
      port.settle()
      const quiet = new Quiet(game, port)
      quiet.tick(1)
      ports.push(port)
      quiets.push(quiet)
    }
  }
  // The first few bring the engine's own notes along with them.
  add(5)
  const line: string[] = []
  let [before, had] = [held(), 5]
  for (const count of [10, 50]) {
    add(count)
    const now = held()
    line.push(`port ${had + 1} to ${count}: ${KB((now - before) / (count - had))} each`)
    before = now
    had = count
  }
  const saved = JSON.stringify(ports.map((port) => ({ ...port.toJSON(), clocks: port.clocks(0) }))).length
  console.log(`resting     ${line.join(', ')}; in the save ${KB(saved / ports.length)} each (${quiets.length} ports)`)
})

test('a finished port left to run', () => {
  const game = start(SCENARIOS.finished)
  const empty = held()
  const terminal = new Terminal(game, game.port, water)
  const line: string[] = []
  let minutes = 0
  for (const until of (process.env.BENCH_MINUTES ?? '10,25,40').split(',').map(Number)) {
    for (; minutes < until; minutes++) {
      for (let n = 0; n < 60 / TICK; n++) {
        game.tick(TICK)
        terminal.update(TICK)
      }
    }
    line.push(`after ${until} min ${((held() - empty) / 2 ** 20).toFixed(1)} MB`)
  }
  // It has to level off. What goes on growing here grows for as many days as the game is left open.
  console.log(`at work     ${line.join(', ')}`)
}, 120_000)
