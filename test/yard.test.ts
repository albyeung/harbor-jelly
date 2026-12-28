// The yard keeps count of what it holds, so that whoever looks for a box and finds none can look again at every step for next to nothing (`Yard.soonest`).
// What is kept must never say anything else than going through every box would.
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { YARD, Yard, type Kind, type StackRef, type Stored, type YardBox } from '../src/sim/yard'
import { tries } from './ports'

const inside = (yard: Yard) => (yard as unknown as { stacks: YardBox[][] }).stacks
const far = (from: number) => (col: number) => Math.abs(col - from) * 0.3
// The search as it reads in words, going through every box each time: the one column that is the best deal, and from it the easiest to reach.
function plainly(yard: Yard, kind: Kind, count: number, from: number, now: number, open: (col: number) => boolean): YardBox[] | null {
  let best: YardBox[] | null = null
  let least = Infinity
  for (const col of yard.blocks.flatMap((block) => Array.from({ length: YARD.blockCols }, (_, i) => block * YARD.blockCols + i)).filter(open)) {
    const stacks = Array.from({ length: YARD.rows }, (_, row) => inside(yard)[col * YARD.rows + row])
    const found: YardBox[] = []
    let dug = 0
    while (found.length < count) {
      const offers = stacks.flatMap((stack) => {
        const left = stack.filter((box) => !found.includes(box))
        const at = left.reduce((last, box, i) => (box.kind === kind && !box.reserved && box.readyAt <= now ? i : last), -1)
        return at < 0 ? [] : [{ box: left[at], above: left.length - 1 - at }]
      })
      if (!offers.length) break
      const next = offers.reduce((a, b) => (b.above < a.above ? b : a))
      dug += next.above
      found.push(next.box)
    }
    const score = (dug * 10) / found.length + far(from)(col) + (count - found.length) * 6
    if (found.length && score < least) [least, best] = [score, found]
  }
  return best
}

const kind = fc.constantFrom<Kind>('import', 'export')
const col = fc.integer({ min: 0, max: YARD.blockCols * 3 - 1 })
const act = fc.oneof(
  { weight: 3, arbitrary: fc.record({ do: fc.constant('bring' as const), kind, from: col, readyAt: fc.integer({ min: 0, max: 100 }) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant('fetch' as const), kind, from: col, count: fc.integer({ min: 1, max: 4 }), now: fc.integer({ min: 0, max: 100 }), shut: col }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('take' as const) }) },
)

test('what the yard keeps count of is what is in it, whatever comes, goes and is promised', async () => {
  let none = 0
  let some = 0
  await fc.assert(fc.property(fc.array(act, { minLength: 20, maxLength: 120, size: 'max' }), (acts) => {
    const yard = new Yard()
    yard.tiers = 4
    yard.setBlocks([0, 1, 2])
    const promised: Stored[] = []
    for (const one of acts) {
      if (one.do === 'bring') {
        const ref: StackRef | null = yard.reserveSlot(one.kind, far(one.from))
        if (ref) yard.deposit(ref, 0, one.kind, one.readyAt)
      } else if (one.do === 'fetch') {
        const open = (at: number) => at !== one.shut
        const ought = plainly(yard, one.kind, one.count, one.from, one.now, open)
        const found = yard.reserveBoxes(one.kind, one.count, far(one.from), one.now, open)
        expect(found?.map(({ box }) => box) ?? null).toEqual(ought)
        found?.forEach(({ box }, i) => expect(box).toBe(ought![i]))
        promised.push(...(found ?? []))
        if (found) some++
        else none++
      } else {
        const next = promised.shift()
        if (next) yard.extract(next.ref, next.box)
      }
      for (const of of ['import', 'export'] as const) expect(yard.count(of)).toBe(inside(yard).flat().filter((box) => box.kind === of).length)
    }
  }), tries(100))
  // Both answers came up, or nothing was shown.
  expect(Math.min(none, some)).toBeGreaterThan(50)
})

test('looking again for what is not there touches no box and no road', () => {
  const yard = new Yard()
  yard.tiers = YARD.maxTiers
  yard.setBlocks(Array.from({ length: YARD.blocks }, (_, block) => block))
  yard.seed(1000, 0, () => 0)
  let asked = 0
  for (const box of inside(yard).flat()) Object.defineProperty(box, 'readyAt', { get: () => (asked++, 500) })
  const roads = () => (asked++, true)
  expect(yard.reserveBoxes('import', 2, far(0), 100, roads)).toBeNull()
  // The first look may go through them all. The thirty of the next second may not.
  asked = 0
  for (let step = 0; step < 30; step++) {
    expect(yard.reserveBoxes('import', 2, far(0), 100 + step, roads)).toBeNull()
    expect(yard.reserveBoxes('export', 2, far(0), Infinity, roads)).toBeNull()
  }
  expect(asked).toBe(0)
  // And as soon as one is due it is found.
  expect(yard.reserveBoxes('import', 2, far(0), 500, roads)).toHaveLength(2)
  // What has been promised to others is not there either.
  while (yard.reserveBoxes('import', 6, far(0), 500, roads));
  asked = 0
  expect(yard.reserveBoxes('import', 2, far(0), 500, roads)).toBeNull()
  expect(asked).toBe(0)
})
