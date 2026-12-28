// One port of stage 1 really played by the game's own code: node play.mjs <case> <repeat> <settle minutes> <measured minutes> [luck]
// A repeat has dice and a timetable of its own. Within a repeat every port is called at by the same ships at the same moments, line by line.
import { port as made, type Case } from './ports'
import { Terminal } from '../../src/sim/terminal'
import { seeded } from '../../src/sim/random'
import type { Water } from '../../src/water'
declare const process: { argv: string[] }
declare const console: { log: (text: string) => void }
const [, , which, repeat, warm = '20', count = '90', luck = '0'] = process.argv
const game = made(which as Case, Number(repeat)), { port } = game
const t = new Terminal(game, port, { height: () => 0, disturb: () => {}, level: 0, calm: true } as unknown as Water) as any
t.hasty = true
t.luck += Number(luck)
const calls: Record<string, number> = {}, dice = new Map<string, () => number>(), set = t.nextCall.set.bind(t.nextCall)
let on = false
// As in `../forecast-correction/play2.ts`, but thrown by the repeat and not by the port: there every seed had the same timetable.
t.nextCall.set = (id: string) => {
  const every = port.every(port.contract(id))
  let roll = dice.get(id)
  if (!roll) {
    dice.set(id, (roll = seeded(Number(repeat) * 1009 + [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))))
    return set(id, game.time + roll() * every)
  }
  if (on) calls[id] = (calls[id] ?? 0) + 1
  return set(id, game.time + every * (0.8 + roll() * 0.4))
}
const STEP = 1 / 30, bins: number[][] = [], ships: [string, number, number][] = [], begin = game.time
const mark = () => bins.push([port.money, port.stats.onTime, port.stats.late, port.stats.diverted, t.flow.landed, t.flow.shipped, port.stats.wages])
const release = t.release.bind(t)
t.release = (ship: { call: { contract: string; arrivedAt: number; window: number } }) => {
  ships.push([ship.call.contract, Math.round(game.time - begin), Number(((game.time - ship.call.arrivedAt) / ship.call.window).toFixed(3))])
  release(ship)
}
mark()
for (let k = 0; k < (Number(warm) + Number(count)) * 1800; k++) {
  if (k === Number(warm) * 1800) on = true
  game.tick(STEP)
  t.update(STEP)
  if ((k + 1) % 9000 === 0) mark()
}
const [a, b] = [bins[Number(warm) / 5], bins.at(-1)!]
console.log(JSON.stringify({ case: which, repeat: Number(repeat), warm: Number(warm), count: Number(count), luck: Number(luck),
  keeps: (b[0] - a[0]) / Number(count), inTime: (b[1] - a[1]) / Math.max(1, b[1] - a[1] + b[2] - a[2] + b[3] - a[3]), calls, ships, bins }))
