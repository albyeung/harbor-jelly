// How many times what a port brings in in sight the averages would have it bring in out of sight: 1 is the truth. For the promise in
// `forecast.test.ts` and for the measurement in `bench/accuracy.bench.ts`.
import { outlook, type Outlook } from '../src/sim/outlook'
import { Terminal } from '../src/sim/terminal'
import { founded, type Setup } from './ports'

const flat = { height: () => 0, disturb: () => {}, calm: true, level: 0 } as never
const STEP = 0.05
// A quarter of an hour to get going, and then half an hour that counts.
const WARMING = 900
const COUNTED = 1800

// What the player may have set by hand, which is no part of a `Setup`: lines with a berth of their own, and a berth with first call on tractors.
export interface Arranged { homes: Record<string, number>; first: number | null }

export function compared(setup: Setup, counted = COUNTED, arranged?: Arranged): { boxes: number; pays: number } | null {
  const game = founded({ ...setup, others: [], ships: [] })
  const { port } = game
  if (arranged) Object.assign(port, arranged)
  port.reliability = 100
  // One box in a thousand may be worth thirty others, and half an hour of luck with those would drown everything else. So each counts for what
  // they are worth on average, which is held to what is in them below.
  port.worthOf = () => port.worth
  const terminal = new Terminal(game, port, flat)
  terminal.hasty = true
  const run = (seconds: number) => {
    for (let n = 0; n < seconds / STEP; n++) {
      game.tick(STEP)
      terminal.update(STEP)
    }
  }
  run(WARMING)
  const { boxes, earned } = port.stats
  // One that finds no room counts as late too, and never came in.
  const left = () => port.stats.onTime + port.stats.late - port.stats.diverted
  const gone = left()
  // What a yard is paid for being kept ready comes on payday, in sight and out of it, and is no part of the averages.
  let kept = 0
  const { payday } = game
  game.payday = (at) => {
    const paid = payday.call(game, at)
    for (const { amount } of paid.retainers) kept += amount
    return paid
  }
  const views: Outlook[] = []
  for (let k = 0; k < 3; k++) {
    run(counted / 3)
    views.push(outlook(game, port, terminal.yard.count('import')))
  }
  const [moved, made] = [(port.stats.boxes - boxes) / counted, (port.stats.earned - earned - kept) / counted]
  // A few ships are no average, least of all where each may be fined thousands.
  if (left() - gone < 6 || moved < 0.05 || made <= 0) return null
  const mean = (of: (view: Outlook) => number) => views.reduce((sum, view) => sum + of(view) / views.length, 0)
  return { boxes: mean((view) => view.boxes) / moved, pays: mean((view) => view.pays) / made }
}
