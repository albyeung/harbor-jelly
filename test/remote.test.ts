// What `npm run remote` promises of the runs it deals out to GitHub's machines (`remote/shares.mjs`): each of them once, the same ones every time, and
// nothing passed over in silence when they come back.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import workflow from '../.github/workflows/experiment.yml?raw'
import { LIMITS, again, audit, check, compared, dealt, keyOf, ratios, seedsOf, unitsOf, type Request } from '../remote/shares.mjs'

const refs = [{ label: 'before', sha: 'a'.repeat(40) }, { label: 'after', sha: 'b'.repeat(40) }]
const plays = (more: Partial<Request> = {}): Request => ({ kind: 'plays', refs, shares: 5, players: ['advice', 'casual'], seeds: '1-12', length: 3600, ...more })

test('every run goes to one machine and one only, however many machines there are', async () => {
  await fc.assert(fc.property(fc.integer({ min: 1, max: 60 }), fc.integer({ min: 1, max: LIMITS.shares }), (seeds, shares) => {
    const units = unitsOf(plays({ seeds: `1-${seeds}` }))
    expect(units).toHaveLength(seeds * 2)
    const all = Array.from({ length: shares }, (_, i) => dealt(units, i + 1, shares))
    expect(all.flat().map(({ key }) => key).sort()).toEqual(units.map(({ key }) => key).sort())
    // Nobody waits long for the one who was dealt more.
    expect(Math.max(...all.map((mine) => mine.length)) - Math.min(...all.map((mine) => mine.length))).toBeLessThanOrEqual(1)
    // What is played twice is played by somebody else the first time.
    if (shares > 1) all.forEach((mine, i) => again(units, i + 1, shares).forEach((unit) => expect(mine).not.toContain(unit)))
  }))
})

test('the same request is the same list of runs, and another seed is another run', () => {
  expect(unitsOf(plays())).toEqual(unitsOf(plays()))
  expect(keyOf({ a: 1, b: { c: 2, d: 3 } })).toBe(keyOf({ b: { d: 3, c: 2 }, a: 1 }))
  expect(keyOf({ seed: 1 })).not.toBe(keyOf({ seed: 2 }))
})

test('no seed is taken twice', () => {
  expect(seedsOf('3,7-9')).toEqual([3, 7, 8, 9])
  for (const wrong of ['1-5,4', '0-3', '5-2', '', 'x', '1-']) expect(() => seedsOf(wrong), wrong).toThrow()
  expect(() => unitsOf(plays({ players: ['advice', 'advice'] }))).toThrow('twice')
  // The ports `forecast` tries do not hang on the seed it is given, so a second machine would only do the first one's work again.
  const deep = unitsOf({ kind: 'deep', refs, shares: 4, seeds: '1-4', deep: 5 })
  expect(deep.filter(({ plan }) => (plan.tests as string[]).includes('forecast')).map(({ plan }) => plan.deep)).toEqual([20])
})

test('trials can be given more seeds than are written down, each arm the same ones', () => {
  const trials = ['nothing', 'berth'].flatMap((arm) => [1, 2].map((seed) => ({ name: 'sound', arm, seed, length: 60, warm: 0 })))
  const request: Request = { kind: 'trials', refs, shares: 2, experiment: 'first' }
  expect(unitsOf(request, trials)).toHaveLength(4)
  const more = unitsOf({ ...request, seeds: '1-10' }, trials)
  expect(more).toHaveLength(20)
  expect(more.filter(({ plan }) => plan.arm === 'berth').map(({ plan }) => plan.seed)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('whatever is missing, there twice, failed or different on another machine is found', () => {
  const units = unitsOf(plays({ players: ['advice'], seeds: '1-3' }))
  const good = refs.flatMap(({ label }) => units.map(({ key }) => ({ ref: label, key, print: key })))
  const twice = { ...good[0], again: true }
  expect(audit(units, refs, [...good, twice])).toMatchObject({ whole: true, checkedTwice: 1 })
  expect(audit(units, refs, good.slice(1))).toMatchObject({ whole: false, missing: [`before ${units[0].key}`] })
  expect(audit(units, refs, [...good, good[4]])).toMatchObject({ whole: false, twice: [`after ${units[1].key}`] })
  expect(audit(units, refs, [...good, { ...twice, print: 'other' }])).toMatchObject({ whole: false, differs: [`before ${units[0].key}`] })
  expect(audit(units, refs, [{ ...good[0], failed: true }, ...good.slice(1)])).toMatchObject({ whole: false, failed: [`before ${units[0].key}`] })
  expect(audit(units, refs, [...good, { ref: 'after', key: 'stranger' }])).toMatchObject({ whole: false, strange: ['after stranger'] })
})

test('two versions are compared seed by seed, and one figure alone claims no certainty', () => {
  const { advice } = compared([10, 200, 3000].map((before) => ({ group: 'advice', before, after: before + 5, same: false })))
  expect(advice.change).toEqual({ mean: 5, half: 0, n: 3 })
  // Twice as fast here and half as fast there is no gain.
  expect(ratios([{ before: 1, after: 2 }, { before: 2, after: 1 }]).ratio).toBeCloseTo(1)
  expect(ratios([{ before: 2, after: 1 }])).toMatchObject({ ratio: 0.5, low: null, high: null })
})

test('no experiment takes more than its part of what GitHub gives for nothing', () => {
  expect(() => check(plays({ shares: LIMITS.shares + 1 }))).toThrow()
  expect(() => check({ kind: 'speed', refs: refs.slice(0, 1), shares: 1 })).toThrow('beside another version')
  expect(LIMITS.atOnce * LIMITS.inFlight).toBeLessThan(20)
  expect(workflow).toContain(`max-parallel: ${LIMITS.atOnce}\n`)
  expect(workflow).toContain(`timeout-minutes: ${LIMITS.minutes}\n`)
  // Standard machines only, and none at all in a repository that is not public: anything else is paid for.
  const jobs = workflow.match(/^ {4}runs-on: .*$/gm)!
  expect(jobs).toEqual(jobs.map(() => '    runs-on: ubuntu-26.04'))
  expect(workflow.match(/^ {4}if: .*!github\.event\.repository\.private/gm)).toHaveLength(jobs.length)
})
