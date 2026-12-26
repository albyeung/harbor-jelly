// How far the averages a port out of sight lives by (`outlook.ts`) may be from the port itself, at ports made up by chance. `quiet.test.ts`
// holds them to ports chosen by hand. This is a promise about an approximation: see `docs/invariants.md` before changing a number in it.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { PAYDAY, WORKS, type Works } from '../src/sim/game'
import { outlook, type Outlook } from '../src/sim/outlook'
import { Terminal } from '../src/sim/terminal'
import { founded, patience, setups, tries, type Setup } from './ports'

const flat = { height: () => 0, disturb: () => {}, calm: true, level: 0 } as never
const STEP = 0.05
// A quarter of an hour to get going, and then half an hour that counts.
const WARMING = 900
const COUNTED = 1800

function compared(setup: Setup): { boxes: number; pays: number } | null {
  const game = founded({ ...setup, others: [], ships: [] })
  const { port } = game
  port.reliability = 100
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
  const views: Outlook[] = []
  for (let k = 0; k < 3; k++) {
    run(COUNTED / 3)
    views.push(outlook(game, port, terminal.yard.count('import')))
  }
  const [moved, made] = [(port.stats.boxes - boxes) / COUNTED, (port.stats.earned - earned) / COUNTED]
  // A ship or two in half an hour is no average.
  if (moved < 0.05 || made <= 0) return null
  const mean = (of: (view: Outlook) => number) => views.reduce((sum, view) => sum + of(view) / views.length, 0)
  // What a yard is paid for being kept ready comes on payday, in sight and out of it.
  const kept = port.works.reduce((sum, berth) => sum + WORKS[port.yards[berth] as Works].retainer, 0) / PAYDAY
  return { boxes: mean((view) => view.boxes) / moved, pays: (mean((view) => view.pays) + kept) / made }
}

test('the averages stay near what a port really does, whatever has been built', async () => {
  const ports = await fc.sample(setups(), { ...tries(8), seed: 7 })
  const found = ports.map((setup) => ({ setup, near: compared(setup) })).filter(({ near }) => near)
  expect(found.length).toBeGreaterThan(ports.length / 3)
  // Of the boxes nine ports in ten are within a fifth, of the money seven in ten. Too little for a while is a pity. Too much would make
  // looking away the better way to play, so there the promise is stricter.
  for (const [what, astray, least, most] of [['boxes', 0.1, 0.6, 1.6], ['pays', 0.3, 0.25, 1.6]] as const) {
    const ratios = found.map(({ near }) => near![what])
    const list = ratios.map((one) => one.toFixed(2)).join(' ')
    expect(ratios.filter((one) => one <= 0.8 || one >= 1.25).length, `${what} further off than a fifth, of ${list}`).toBeLessThanOrEqual(Math.max(1, Math.ceil(astray * ratios.length)))
    for (const { setup, near } of found) {
      expect(near![what], `${what} at ${JSON.stringify(setup)}`).toBeGreaterThan(least)
      expect(near![what], `${what} at ${JSON.stringify(setup)}`).toBeLessThan(most)
    }
  }
}, patience)

test('the averages are numbers that can be, at any port at all', async () => {
  await fc.assert(fc.property(setups(), fc.integer({ min: 0, max: 400 }), (setup, stock) => {
    const game = founded(setup)
    const view = outlook(game, game.port, stock)
    const { trips, crowd, yards, each, ...sums } = view
    for (const [name, value] of Object.entries({ ...sums, ...each })) expect(Number.isFinite(value) && (value >= -1e-9 || name === 'pays'), `${name} is ${value}`).toBe(true)
    // Every ship that is due leaves in time, leaves late or finds no room.
    const due = trips.reduce((sum, { often }) => sum + often, 0) + yards.reduce((sum, { often, astray }) => sum + often + astray, 0)
    expect(view.prompt + view.late + view.diverted).toBeCloseTo(due, 9)
    expect(view.busy).toBeLessThanOrEqual(1 + 1e-9)
    for (const { onTime } of trips) expect(onTime >= -1e-9 && onTime <= 1 + 1e-9).toBe(true)
    if (crowd.length) expect(crowd.reduce((sum, one) => sum + one, 0)).toBeCloseTo(1, 6)
    for (const yard of yards) expect(yard.taken >= 0 && yard.taken <= 1 + 1e-9 && Number.isFinite(yard.pays)).toBe(true)
    // Asked again it says the same: it leaves nothing behind and changes nothing.
    expect(outlook(game, game.port, stock)).toEqual(view)
  }), tries(150))
}, patience)
