import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { HERE, REGION, WORLD } from '../src/sim/balance/news'
import { PARTS } from '../src/sim/balance/parts'
import { SHIPS } from '../src/sim/balance/ships'
import { GOODS } from '../src/sim/balance/goods'
import { Company } from '../src/sim/company'
import { away, note, page, type Tab } from '../src/planner/pages'
import { Store } from '../src/planner/store'
import { Means } from '../src/planner/means'
import { howMany, money, tell } from '../src/planner/words'
import { seeded } from '../src/sim/random'

const KEY = 'harbor-jelly-save-v3'
let kept: Map<string, string>
beforeEach(() => {
  kept = new Map([['harbor-jelly-save-v2', 'today’s game'], ['harbor-jelly-save', 'an older one']])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, text: string) => { kept.set(key, text) },
    removeItem: (key: string) => { kept.delete(key) },
  })
})
afterEach(() => { vi.unstubAllGlobals() })
const pass = (c: Company, hours: number) => {
  c.skip(hours)
  c.advance(0)
}

test('every page and every note can be read, whatever the player has done', () => {
  const seen = new Set<string>()
  const read = (text: string, from: string) => {
    const words = text.replace(/<[^>]*>/g, ' ')
    expect(words, from).not.toMatch(/undefined|NaN|Infinity|\[object|null/)
    expect(text, from).not.toMatch(/="[^"]*(undefined|NaN)/)
    // Every element that opens also closes, or the patcher would put what follows inside it.
    expect(text.match(/<(p|div|span|button|section|b|i|u|small)[ >]/g)?.length ?? 0, from).toBe(text.match(/<\/(p|div|span|button|section|b|i|u|small)>/g)?.length ?? 0)
    const ids = [...text.matchAll(/ id="([^"]+)"/g)].map((one) => one[1])
    expect(ids.length, `${from}: an id is there twice`).toBe(new Set(ids).size)
    return words
  }
  for (let seed = 1; seed <= 12; seed++) {
    const c = new Company(seed, 0), roll = seeded(seed), pick = (many: number) => Math.floor(roll() * many)
    c.free = true
    for (let n = pick(40); n > 0; n--) c.buyPoint()
    for (let turn = 0; turn < 6; turn++) {
      for (let k = pick(12); k > 0; k--) {
        [() => c.move(pick(PARTS.length), pick(3) ? 1 : -1), () => c.send(pick(c.lines.length), pick(2) ? 1 : -1), () => c.addFleet(pick(SHIPS.length)), () => c.dropFleet(pick(c.lines.length)), () => c.undo(), () => c.split(pick(c.lines.length)),
          () => c.buyVoucher(), () => c.useVoucher(), () => c.moveVoucher(pick(3), pick(GOODS.length)), () => c.startPlan(), () => c.revert()][pick(11)]()
      }
      pass(c, [0.1, 1, 9, 60][pick(4)])
      const report = c.report()
      if (report) read(away(c, report), `away ${seed}`)
      if (pick(2)) c.looked()
      for (const tab of ['plan', 'goods', 'performance', 'company'] as Tab[]) for (const open of ['', 'way:0:0', 'way:0:1', 'kinds', 'voucher:0', `stint:${c.stints.at(-1)?.to}`]) {
        const text = page(c, { tab, open, report })
        read(text, `${tab} ${seed}`)
        for (const [, key] of text.matchAll(/data-tip="([^"]+)"/g)) {
          const words = read(note(c, key), key)
          // A bar whose hour has just gone by or a way that sails empty may have nothing to say.
          if (!/^(hour|way)/.test(key)) expect(words.trim(), key).not.toBe('')
          seen.add(key.split(':')[0])
        }
      }
    }
  }
  expect([...seen].sort()).toEqual(['buy', 'good', 'hour', 'news', 'part', 'ship', 'size', 'split', 'sum', 'way'])
})

test('every story in the news says what it does', () => {
  for (const { list } of [WORLD, REGION, HERE]) for (const story of list) {
    const words = tell(story).join('. ').replace(/<[^>]*>/g, '')
    expect(words, story.name).not.toMatch(/undefined|NaN/)
    expect(words === 'Nothing out of the ordinary', story.name).toBe(Object.keys(story).length === 1)
  }
})

test('money is written in three figures at the most', () => {
  expect([0, 0.4, 1, 999, 1000, 9994, 12_345, 999_499, 999_600, 1_234_567, -600].map(money)).toEqual(['$0', '$0', '$1K', '$999K', '$1.00M', '$9.99M', '$12.3M', '$999M', '$1.00B', '$1.23B', '−$600K'])
})

test('half a ship and a quarter of one can be read', () => {
  expect([0, 0.25, 0.5, 1, 2.5, 12.75].map(howMany)).toEqual(['0', '¼', '½', '1', '2½', '12¾'])
})

test('the new game keeps a save of its own and never touches the old game’s', () => {
  const store = new Store(), c = store.load(4, 0)
  pass(c, 3)
  store.save(c)
  const again = new Store().load(99, 0)
  expect(JSON.stringify(again)).toBe(JSON.stringify(c))
  store.clear()
  expect(kept.get(`${KEY}-before`)).toBe(JSON.stringify(c))
  expect(kept.get('harbor-jelly-save-v2')).toBe('today’s game')
  expect(kept.get('harbor-jelly-save')).toBe('an older one')
})

test('a save that cannot be read is put aside, and the one before it is used', () => {
  const store = new Store(), c = store.load(4, 0)
  store.save(c)
  new Store().load(4, 0)
  kept.set(KEY, '{"version":1,"purse":')
  const second = new Store(), back = second.load(5, 0)
  expect(back.toJSON().seed).toBe(4)
  expect(second.trouble).toContain('the one before it')
  expect(kept.get(`${KEY}-spoilt`)).toBe('{"version":1,"purse":')
  // A second one that cannot be read does not take the place of the first.
  kept.set(KEY, 'nonsense')
  kept.set(`${KEY}-good`, 'nonsense too')
  const third = new Store()
  expect(third.load(6, 0).toJSON().seed).toBe(6)
  expect(third.trouble).toContain('put aside')
  expect([...kept.values()]).toEqual(expect.arrayContaining(['{"version":1,"purse":', 'nonsense', 'nonsense too', 'today’s game']))
})

test('a game for testing neither reads the save nor writes it', () => {
  kept.set(KEY, 'whatever is there')
  const store = new Store(false), c = store.load(7, 0)
  store.save(c)
  store.clear()
  expect(kept.get(KEY)).toBe('whatever is there')
})

test('a browser that keeps nothing is played in all the same, and the player is told', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('refused') } })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const store = new Store(), c = store.load(3, 0)
  store.save(c)
  store.clear()
  expect(store.trouble).toContain('won’t keep your game')
})

test('a port that takes the page down with it is drawn more lightly, and in the end not at all', () => {
  const visit = (touch: boolean) => new Means(new Store(true), touch)
  // A computer draws everything, a phone the light way, and stays with it for as long as all goes well.
  for (const [touch, way] of [[false, 'whole'], [true, 'light']] as const) {
    kept.delete(`${KEY}-port`)
    for (let k = 0; k < 5; k++) {
      const means = visit(touch)
      expect(means.way).toBe(way)
      means.begin()
      means.settled()
    }
  }
  // Whoever goes away while it opens has not been let down by it. A page that is taken away says nothing, and is let off lightly the next time.
  kept.delete(`${KEY}-port`)
  const ways: string[] = []
  for (let k = 0; k < 5; k++) {
    const means = visit(false)
    ways.push(means.way)
    if (means.way !== 'still') means.begin()
    if (!k) means.settled()
  }
  expect(ways).toEqual(['whole', 'whole', 'light', 'still', 'still'])
  // What works is kept to, and the player may have it all tried again.
  visit(false).again()
  visit(false).failed()
  const lighter = visit(false)
  lighter.begin()
  lighter.settled()
  expect(visit(false).way).toBe('light')
  visit(false).again()
  expect(visit(false).way).toBe('whole')
  // Nonsense in its place does no harm.
  for (const text of ['', 'x', '9 9', '-3 1', 'NaN 0', '1']) {
    kept.set(`${KEY}-port`, text)
    expect(['whole', 'light', 'still'], text).toContain(visit(true).way)
  }
})
