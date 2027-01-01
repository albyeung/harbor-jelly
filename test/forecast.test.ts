// How far the averages a port out of sight lives by (`outlook.ts`) may be from the port itself, at ports made up by chance. `quiet.test.ts`
// holds them to ports chosen by hand. This is a promise about an approximation: see `docs/invariants.md` before changing a number in it.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { outlook } from '../src/sim/outlook'
import { seeded } from '../src/sim/random'
import { compared } from './compared'
import { founded, patience, setups, tries, type Setup } from './ports'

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

// Docks, ferries and the navy once found room at a crowded port every time, and brought in twice what the whole port really makes. Ports made up by
// chance do not always show it: so few ships leave such a port that half an hour of it is no average, hence the hour and a half.
test('other yards at a port with too many ships are not worth more out of sight than in it', () => {
  for (const yards of [['navy', 'navy', 'navy'], ['repair', 'repair', 'repair'], ['ferry', 'repair', 'navy']] as Setup['yards'][]) {
    const near = compared({ port: 'sound', built: { crane: 0.2, dredge: 0.5 }, town: 0, yards, lines: 12, cash: 900, permits: 7, ships: [], others: [], seed: 1 }, 5400)
    expect(near?.pays, yards.join()).toBeGreaterThan(0.6)
    expect(near?.pays, yards.join()).toBeLessThan(1.35)
  }
})

test('what a box is worth on average is what the boxes there are come to', async () => {
  await fc.assert(fc.property(setups(), (setup) => {
    const { port } = founded(setup)
    const roll = seeded(setup.seed)
    const DRAWS = 40_000
    const worths = Array.from({ length: DRAWS }, (_, k) => port.worthOf(port.paint([0], roll, k % 2 ? 'in' : 'out')))
    const mean = worths.reduce((sum, one) => sum + one, 0) / DRAWS
    const spread = Math.sqrt(worths.reduce((sum, one) => sum + (one - mean) ** 2, 0) / DRAWS / DRAWS)
    // Five times as far as luck usually takes it.
    expect(Math.abs(mean - port.worth), `${mean} and ${port.worth}`).toBeLessThanOrEqual(5 * spread + 1e-9)
  }), tries(30))
}, patience)

test('the averages are numbers that can be, at any port at all', async () => {
  await fc.assert(fc.property(setups(), fc.integer({ min: 0, max: 400 }), (setup, stock) => {
    const game = founded(setup)
    const view = outlook(game, game.port, stock)
    const { trips, crowd, yards, each, waits, ...sums } = view
    for (const [name, value] of Object.entries({ ...sums, ...each })) expect(Number.isFinite(value) && (value >= -1e-9 || name === 'pays'), `${name} is ${value}`).toBe(true)
    // Every ship that is due leaves in time, leaves late or finds no room.
    const due = trips.reduce((sum, { often }) => sum + often, 0) + yards.reduce((sum, { often, astray }) => sum + often + astray, 0)
    expect(view.prompt + view.late + view.diverted).toBeCloseTo(due, 9)
    expect(view.busy).toBeLessThanOrEqual(1 + 1e-9)
    expect(waits.reduce((sum, { odd }) => sum + odd, 0)).toBeCloseTo(1, 9)
    for (const { wait } of waits) expect(Number.isFinite(wait) && wait >= 0).toBe(true)
    for (const { onTime } of trips) expect(onTime >= -1e-9 && onTime <= 1 + 1e-9).toBe(true)
    if (crowd.length) expect(crowd.reduce((sum, one) => sum + one, 0)).toBeCloseTo(1, 6)
    for (const yard of yards) expect(yard.taken >= 0 && yard.taken <= 1 + 1e-9 && Number.isFinite(yard.pays)).toBe(true)
    // Asked again it says the same: it leaves nothing behind and changes nothing.
    expect(outlook(game, game.port, stock)).toEqual(view)
  }), tries(150))
}, patience)
