// What a step of the simulation costs without a window, and what came of it. `npm run bench` prints a line for each scenario.
// Two versions of the game that are meant to play alike print the same fingerprints; the times are the processor's, so a busy machine
// spoils them less than it might.
import { appendFileSync } from 'node:fs'
import { test } from 'vitest'
import { outlook } from '../src/sim/outlook'
import { Quiet } from '../src/sim/quiet'
import { Terminal } from '../src/sim/terminal'
import type { Game } from '../src/sim/game'
import { TICK } from '../src/sim/ledger'
import { SCENARIOS, start } from './scenarios'

const water = { height: () => 0, disturb: () => {}, level: 0 } as never
const MINUTES = Number(process.env.BENCH_MINUTES ?? 20)
const say = (line: string) => (process.env.BENCH_OUT ? appendFileSync(process.env.BENCH_OUT, line + '\n') : console.log(line))
const used = () => {
  const { user, system } = process.cpuUsage()
  return (user + system) / 1000
}
function fingerprint(game: Game, more: unknown): string {
  let hash = 5381
  for (const letter of JSON.stringify([game.ports.filter((p) => p.owned).map((p) => [p.stats, p.money, p.permits, p.reliability, p.streak]), more])) hash = ((hash * 33) ^ letter.charCodeAt(0)) >>> 0
  return hash.toString(16).padStart(8, '0')
}

for (const [name, scenario] of Object.entries(SCENARIOS)) test(name, () => {
  const game = start(scenario)
  const terminal = new Terminal(game, game.port, water)
  const run = (minutes: number) => {
    for (let n = Math.round((minutes * 60) / TICK); n > 0; n--) {
      game.tick(TICK)
      terminal.update(TICK)
    }
  }
  // The first minutes fill the port and warm up the engine, and are not counted.
  run(6)
  const each: number[] = []
  for (let k = 0; k < MINUTES; k++) {
    const from = used()
    run(1)
    each.push((used() - from) / (60 / TICK))
  }
  each.sort((a, b) => a - b)
  terminal.snapshot()
  const { stats, yardImports, yardExports } = game.port
  say(`${name.padEnd(10)} ${each[Math.floor(each.length / 2)].toFixed(3)} ms a step, worst minute ${each.at(-1)!.toFixed(3)}  boxes ${stats.boxes}  ${fingerprint(game, [yardImports, yardExports, terminal.lost, terminal.flow])}`)
}, 300000)

test('fifty resting ports', () => {
  const game = start(SCENARIOS.finished)
  const quiets = Array.from({ length: 50 }, () => new Quiet(game, game.port))
  const from = used()
  for (let n = 0; n < 60 / TICK; n++) for (const quiet of quiets) quiet.tick(TICK)
  const resting = (used() - from) / (60 / TICK)
  const before = used()
  for (let k = 0; k < 100; k++) outlook(game, game.port)
  say(`${'50 resting'.padEnd(10)} ${resting.toFixed(3)} ms a step for all of them; one outlook ${((used() - before) / 100).toFixed(2)} ms`)
}, 120000)
