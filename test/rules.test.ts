// The rules of `CLAUDE.md` that a machine can hold the code to. Each failure says which rule it is and what to do instead. A list below is
// not there to be added to lightly: a new line in it needs as good a reason as the others have.
import { expect, test } from 'vitest'
import { LEVEL_KINDS, SIGHTS } from '../src/sim/city'
import { GOODS, TOWN, UPGRADES, type Game, type Port } from '../src/sim/game'
import { outlook } from '../src/sim/outlook'
import { WARES } from '../src/sim/wares'
import { SCENARIOS, start } from '../bench/scenarios'

const TEXTS = Object.fromEntries(Object.entries(import.meta.glob<string>('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }))
  .map(([path, text]) => [path.replace('../src/', ''), text]))
const SOURCES = Object.keys(TEXTS).sort()
// Where something is written in the code, comments left out: `file` as often as it is there.
function found(what: RegExp, among = SOURCES): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const file of among) {
    const code = TEXTS[file].split('\n').filter((line) => !line.trim().startsWith('//')).join('\n')
    const times = code.match(what)?.length
    if (times) counts[file] = times
  }
  return counts
}
const SIM = SOURCES.filter((file) => file.startsWith('sim/'))

test('chance in the simulation comes from `sim/random.ts` alone, or a seeded run would not repeat', () => {
  // Once, for where the dice stand when a new game begins.
  expect(found(/Math\.random/g, SIM)).toEqual({ 'sim/random.ts': 1 })
})

test('the simulation goes by the time it is given, never by the clock on the wall', () => {
  expect(Object.keys(found(/Date\.now|performance\.now|new Date\b/g, SIM))).toEqual([
    'sim/game.ts', // When the game was last saved, to know how long the player was away.
    'sim/terminal.ts', // The glow of a blueprint, which is only drawn.
  ])
})

test('nothing that goes wrong is passed over in silence', () => {
  // `game.ts` puts a save aside that cannot be read, and tells the player when there is no room for it or for a new one. `sharpness.ts` does without remembering what it cannot write down.
  // The new game's `store.ts` does with a save what `game.ts` does, and says so where a browser keeps none.
  expect(found(/\bcatch\b\s*(\(|\{)|\.catch\(/g)).toEqual({ 'planner/store.ts': 5, 'sharpness.ts': 2, 'sim/game.ts': 4 })
})

test('saving is switched on nowhere but where a save is read', () => {
  // `Game.load` leaves it off when an unreadable save could not be put aside. Whoever switched it on after that would have it written over.
  expect(found(/\.persist\s*=(?!=|\s*false)/g)).toEqual({ 'sim/game.ts': 2 })
})

test('money moves in `sim/game.ts` alone, where it is counted', () => {
  // Use `Game.earn`, `pay` or `spend`. The dev switches in `main.ts` set a purse before the game begins. The new game's money is
  // moved by `sim/company.ts`, and set by the switches of `planner/main.ts`.
  expect(Object.keys(found(/\.(money|company|purse)\s*([-+*/]=|=(?!=)|\+\+|--)/g))).toEqual(['main.ts', 'planner/main.ts', 'sim/company.ts', 'sim/game.ts'])
  expect(Object.keys(found(/stats\.(earned|share|wages)\s*([-+*/]=|=(?!=)|\+\+|--)/g))).toEqual(['sim/game.ts'])
})

test('every system is moved on by the one loop of its game, not by a timer of its own', () => {
  // What runs over and over by itself goes on when nobody looks, and is paid for all day long.
  expect(found(/setInterval\(|setAnimationLoop\((?!null)/g)).toEqual({
    'main.ts': 3, // The loop, the play that goes on unseen, and the save every so often.
    'planner/main.ts': 1, // The loop of the new game, which is a page of its own.
    'planner/view.ts': 1, // Its pictures, one after another.
    'ui.ts': 1, // The panel, four times a second.
  })
})

test('a port is put to work, or to rest, in `sim/operations.ts` alone, whoever runs the game', () => {
  // The game, the tests' game and the playtests' each did it for themselves once, and had to be changed together.
  expect(found(/new (?:Terminal|Quiet)\(/g)).toEqual({ 'sim/operations.ts': 2 })
})

// The files of `src` that each file names, however it does: any kind of import, of a value or a type, with an ending or without. It goes by
// the file that is meant and not by how the import is written.
const NAMED: Record<string, string[]> = {}
for (const file of SOURCES) {
  const code = TEXTS[file].split('\n').filter((line) => !line.trim().startsWith('//')).join('\n')
  const files = [...code.matchAll(/(['"`])(\.{1,2}\/[^'"`\n]+)\1/g)].map(([, , to]) => new URL(to.replace(/(\.[jt]s)?$/, '.ts'), `file:///src/${file}`).pathname.replace('/src/', ''))
  NAMED[file] = [...new Set(files)].filter((to) => to in TEXTS).sort()
}

test('the two games know nothing of each other\'s economy', () => {
  const planners = /^planner\/|^sim\/(company|port|news|plan|self|stint)\.ts$|^sim\/balance\//
  const todays = /^(ui|main)\.ts$|^sim\/(game|terminal|quiet|outlook|rates|events|operations|ledger|wares|city)\.ts$/
  const known = (whom: RegExp, among: string[]) => among.flatMap((file) => NAMED[file].filter((to) => whom.test(to)).map((to) => `${file} knows ${to}`))
  const [planner, others] = [SOURCES.filter((file) => planners.test(file)), SOURCES.filter((file) => !planners.test(file))]
  // The pages of the planner borrow the town of Málaga to look at, as today's game furnishes it, and nothing else of today's game.
  expect(known(todays, planner)).toEqual(['planner/view.ts knows sim/city.ts', 'planner/view.ts knows sim/game.ts'])
  // Nobody but the planner knows the planner. The models of the goods take from its list which there are, for that is what they show.
  expect(known(planners, others)).toEqual(['models/cargo.ts knows sim/balance/goods.ts', 'models/traders.ts knows sim/balance/goods.ts'])
  // Nor do the planner's rules come by anything through a file they share: whatever they lead to is their own, but for chance and the look at a save.
  const reached = planner.filter((file) => file.startsWith('sim/'))
  for (const file of reached) reached.push(...NAMED[file].filter((to) => !reached.includes(to)))
  expect(reached.filter((file) => !planners.test(file)).sort()).toEqual(['sim/random.ts', 'sim/saved.ts'])
})

test('colours are named in `style.ts` and nowhere else', () => {
  expect(Object.keys(found(/(['"`])#[0-9a-f]{3,8}\1|0x[0-9a-f]{6}\b/gi))).toEqual(['style.ts'])
})

test('models share the paints there are: `PAINT` through `mat()` and `fuse()`, and the few made here', () => {
  // Each new kind is a shader to be made before it can be shown, and what wears it cannot be drawn along with the rest.
  const kinds = found(/new (?:THREE\.)?\w*(?:Material|NodeMaterial)\(/g)
  expect(Object.keys(kinds)).toEqual([
    'city.ts', 'gleam.ts', 'harbor.ts', 'kit.ts', 'life.ts', 'malaga/art/inlay.ts', 'malaga/art/shared.ts', 'malaga/soft.ts', 'models/crate.ts',
    'models/people.ts', 'models/ships.ts', 'models/smoke.ts', 'rehearsal.ts', 'sim/ghost.ts', 'sim/hull.ts', 'sim/ship.ts', 'sky.ts', 'water.ts',
  ])
})

test('every button of the panel is heard by one case of its own', () => {
  // Two kinds of button once went by the name `deal`. The second case was never reached, and no line could be signed or dropped for a day.
  const code = TEXTS['ui.ts']
  const heard = code.slice(code.indexOf('switch (target.dataset.do)')).split('\n    }\n')[0].match(/^ {6}case .*$/gm)!
    .flatMap((line) => [...line.matchAll(/case '(\w+)'/g)].map(([, name]) => name))
  expect(heard.filter((name, k) => heard.indexOf(name) !== k), 'heard twice').toEqual([])
  const pressed = [...code.matchAll(/data-do="(\w+)"/g)].map(([, name]) => name)
  expect(pressed.length).toBeGreaterThan(30)
  expect(pressed.filter((name) => !heard.includes(name)), 'heard by nobody').toEqual([])
})

test('every button of the planner is heard, and no act is there without a button', () => {
  const code = TEXTS['planner/main.ts'], acts = code.slice(code.indexOf('const ACTS')).split('\n}\n')[0]
  const heard = [...acts.matchAll(/^ {2}(\w+): \(/gm)].map(([, name]) => name)
  const pressed = new Set([...`${code}${TEXTS['planner/pages.ts']}`.matchAll(/data-do="(\w+)"/g)].map(([, name]) => name))
  expect([...pressed].sort()).toEqual(heard.sort())
})

// What is past (`docs/history/`) may name what is gone.
const GUIDES = import.meta.glob<string>(['/CLAUDE.md', '/README.md', '/STYLE.md', '/docs/*.md', '/.claude/rules/*.md', '/.claude/skills/*/SKILL.md'], { query: '?raw', import: 'default', eager: true })
const TESTS = import.meta.glob<string>('/test/**/*.ts', { query: '?raw', import: 'default', eager: true })
// Vite leaves out the file that asks.
const FILES = ['/test/rules.test.ts', ...Object.keys(import.meta.glob(['/{src,test,bench,remote,electron}/**/*.{ts,mjs,cjs,css}', '/docs/**/*.{md,html}', '/.claude/**/*.md']))]
test.each(Object.keys(GUIDES))('every function, class and file that `%s` names is there', (guide) => {
  const words = new Set([...Object.values(TEXTS), ...Object.values(TESTS)].join('\n').match(/\w+/g))
  const gone = [...GUIDES[guide].matchAll(/`([^`\n]+)`/g)].map(([, name]) => name).filter((name) => {
    if (/^[\w./-]+\.(ts|mjs|cjs|css)$|^(docs|\.claude)\/.*\.(md|html)$/.test(name)) return !FILES.some((file) => file.endsWith(`/${name}`))
    const member = name.match(/^[A-Z]\w*\.(\w+)$/)?.[1] ?? name.match(/^([a-z]\w*)\(\)$/)?.[1]
    return member !== undefined && !words.has(member)
  })
  expect(gone).toEqual([])
})

// Everything the player can decide about a port that its takings may follow from, one at a time.
function decisions(port: Port, game: Game): Record<string, () => void> {
  const all: Record<string, () => void> = {}
  // A gang belongs to its yard, and the level only counts them.
  all.gang = () => { port.gangs[2]++; port.settle() }
  for (const { id } of UPGRADES) if (id !== 'gang') all[id] = () => { port.levels[id] += port.levels[id] < port.maxLevel(id) ? 1 : -1; port.settle() }
  for (const { id } of GOODS) all[id] = () => { port.levels[id]++ }
  if (port.city) {
    for (const kind of LEVEL_KINDS) all[`city ${kind}`] = () => { port.city!.levels[kind]++ }
    for (const { id } of SIGHTS) all[`sight ${id}`] = () => { port.city!.things.push({ kind: 'sights', style: id, stage: 2 } as never) }
  } else for (const { id } of TOWN) all[id] = () => { port.levels[id]++ }
  for (const { id } of WARES) for (const way of ['in', 'out'] as const) all[`${id} ${way}`] = () => { port.trade[way].push(id) }
  const [line] = port.contracts
  const other = port.def.contracts.find(({ id }) => !port.contracts.includes(id))
  if (other) all.sign = () => { port.contracts.push(other.id) }
  all.sail = () => { port.sailings[line] = port.sailing(line) + 1 }
  all.home = () => { port.homes[line] = 1 }
  all.first = () => { port.first = 1 }
  all['move a crane'] = () => { port.cranes[0]--; port.cranes[1]++ }
  all.product = () => { port.products[2] = 1 }
  all.ship = () => { game.fleet.push({ id: 1, name: 'Test', size: 'feeder', engine: 1, fit: 'food', hull: '', home: port.def.id, away: null, at: port.def.id, due: 0, aboard: 0, calling: false, voyages: 0, earned: 0 } as never) }
  return all
}
function changed(id: string, port: string): string[] {
  const at = () => {
    const game = start({ ...SCENARIOS.middling, port })
    const here = game.port
    // A shipyard with a gang, so that tools and what it builds matter.
    here.levels.berth = 2
    here.levels.gang = 1
    here.yards[2] = 'shipyard'
    here.gangs[2] = 1
    here.levels.trailer = 1
    here.levels.luxury = 1
    here.settle()
    // Some food among the lines.
    const chilled = here.def.contracts.find(({ cargo }) => cargo === 'food')
    if (chilled && !here.contracts.includes(chilled.id)) here.contracts.push(chilled.id)
    return game
  }
  const [game, was] = [at(), at()]
  decisions(game.port, game)[id]()
  const view = (one: Game) => JSON.stringify(outlook(one, one.port, 50))
  return [view(game) !== view(was) ? 'takings' : '', game.port.makeup !== was.port.makeup ? 'makeup' : ''].filter(Boolean)
}
const ALL = (['malaga', 'sound'] as const).flatMap((port) => {
  const game = start({ ...SCENARIOS.middling, port })
  return Object.keys(decisions(game.port, game)).map((id) => [port, id] as const)
})

test('whatever changes what a port takes in changes `Port.makeup`, or answers kept from before would be given on', () => {
  const stale = ALL.filter(([port, id]) => {
    const now = changed(id, port)
    // The fleet is the company's, and is asked for beside it (`Terminal.known`).
    return id !== 'ship' && now.includes('takings') && !now.includes('makeup')
  })
  expect(stale).toEqual([])
})

test('whatever the player can buy or decide is felt by a port out of sight, or it would stop when they look away', () => {
  const dead = [...new Set(ALL.filter(([port, id]) => !changed(id, port).includes('takings')).map(([, id]) => id))]
  // Each of these has its reason. One without a reason is a fault.
  expect(dead).toEqual([
    'sight teatro', // Rare decisions only come up in sight.
    'sight catedral', // Spares the port's name, not its takings: `Port.judge`, which both share.
    'sight alcazaba', // Makes building cheaper.
    // The averages do not know about these two yet: a port arranged by hand rests at what one left alone would bring in.
    'home', 'first',
  ])
})
