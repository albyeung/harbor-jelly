// Ports and players made up by chance, for the tests that say what must hold for every one of them (`books.test.ts`, `play.test.ts`).
// How many are tried and from which seed is set here. Everyday runs always try the same ones, so nobody's change fails by bad luck.
//   HARBOR_DEEP=20 npm test -- books play      twenty times as many, from a new seed each time
//   HARBOR_SEED=<n> …                          the seed a failure printed
import * as fc from 'fast-check'
import { CATS, LEVELS, LEVEL_KINDS, SIGHTS, SIGHT_STAGES } from '../src/sim/city'
import { ENGINES, FITS, GOODS, Game, HOLDS, PORTS, RESALE, SAILINGS, TOWN, UPGRADES, WORKS, type Design, type Industry, type Port, type UpgradeId, type Works } from '../src/sim/game'
import { BERTH_X, CLASSES } from '../src/sim/layout'
import { reseed } from '../src/sim/random'
import { WARES } from '../src/sim/wares'

declare const process: { env: Record<string, string | undefined> }
const deep = Number(process.env.HARBOR_DEEP ?? 1)
const given = process.env.HARBOR_SEED
fc.configureGlobal({ ...(given ? { seed: Number(given) } : deep > 1 ? {} : { seed: 20261226 }) })
// So many tries every day, and as many times more when asked to look harder.
export const tries = (count: number) => ({ numRuns: Math.round(count * deep) })
// A test that looks harder takes longer.
export const patience = 120_000 * Math.max(1, deep)

export const BUYABLE: UpgradeId[] = [...UPGRADES, ...GOODS, ...TOWN].map(({ id }) => id)
const INDUSTRIES = ['boxes', ...Object.keys(WORKS)] as Industry[]
const berth = fc.integer({ min: 0, max: BERTH_X.length - 1 })
const line = fc.integer({ min: 0, max: PORTS[0].contracts.length - 1 })

export const designs: fc.Arbitrary<Design> = fc.record({
  name: fc.constantFrom('', 'Ada', 'a ship with far too long a name'), hull: fc.constant('#ffffff'), size: fc.constantFrom(...Object.keys(HOLDS)),
  engine: fc.integer({ min: 0, max: ENGINES.length - 1 }), fit: fc.constantFrom(...Object.keys(FITS)),
}) as fc.Arbitrary<Design>

// How a company stands as it begins: where, how far each thing has come (as a share of all there is), how many lines it
// has, the ships it owns and where else it is at home.
export interface Setup { port: string; built: Partial<Record<UpgradeId, number>>; yards: Industry[]; lines: number; cash: number; permits: number; ships: Design[]; others: string[]; town: number; seed: number }

const share = fc.integer({ min: 0, max: 10 }).map((tenths) => tenths / 10)
export const setups = (most = 1): fc.Arbitrary<Setup> => fc.record({
  // Málaga more often, for there is more there to press.
  port: fc.constantFrom(...PORTS.map(({ id }) => id), 'malaga', 'malaga'),
  built: fc.tuple(fc.dictionary(fc.constantFrom(...BUYABLE), share.map((part) => part * most), { maxKeys: 14, size: 'max' }), share, share)
    // Cranes and a deep channel every time, for half of what can be done waits for them.
    .map(([some, crane, dredge]) => ({ ...some, crane: crane * most, dredge: dredge * most })) as fc.Arbitrary<Setup['built']>,
  town: share,
  yards: fc.array(fc.constantFrom(...INDUSTRIES), { maxLength: BERTH_X.length - 1 }),
  lines: fc.integer({ min: 0, max: 13 }),
  cash: fc.constantFrom(0, 900, 20_000, 5_000_000, 5_000_000, 4_000_000_000, 4_000_000_000),
  permits: fc.integer({ min: 0, max: 12 }),
  ships: fc.array(designs, { maxLength: 2 }),
  others: fc.subarray(PORTS.map(({ id }) => id), { maxLength: 2 }),
  seed: fc.integer({ min: 1, max: 1_000_000 }),
})

export function founded({ port: id, built, yards, lines, cash, permits, ships, others, town, seed }: Setup): Game {
  reseed(seed)
  const game = new Game()
  game.persist = false
  game.begun = true
  const port = game.ports.find(({ def }) => def.id === id)!
  for (const one of game.ports) one.owned = one === port || others.includes(one.def.id)
  game.active = game.ports.indexOf(port)
  port.levels.berth = yards.length
  yards.forEach((industry, k) => (port.yards[k + 1] = industry))
  // The depth of the channel comes first, for the third crane at a berth waits for it.
  for (const [what, part] of Object.entries(built) as [UpgradeId, number][]) {
    if (what !== 'berth') port.levels[what] = Math.max(port.levels[what], Math.round(part * port.maxLevel(what)))
  }
  if (port.city) for (const kind of LEVEL_KINDS) port.city.levels[kind] = Math.max(1, Math.round(town * LEVELS[kind].max))
  port.settle()
  // Ships too deep for the channel sign nowhere.
  port.reliability = 100
  port.contracts = port.def.contracts.slice(0, lines).map((one) => one.id).filter((one) => port.blocker(one) === null)
  port.reliability = 70
  Object.assign(port, { money: cash, permits })
  game.company = cash
  for (const design of ships) if (port.levels.dredge >= CLASSES[design.size].dredge) game.commission(port, design)
  return game
}

// What a player can do. Each is plain data, so that a failure reads as a list of what was pressed. What cannot be done just then has to
// come to nothing, which is as much worth trying as what can.
export type Move =
  | { do: 'buy'; what: UpgradeId; at?: number }
  | { do: 'found' | 'convert'; what: Industry; at: number }
  | { do: 'sign' | 'drop'; line: number }
  | { do: 'sail'; line: number; often: number }
  | { do: 'keep'; line: number; at: number | null }
  | { do: 'first'; at: number | null }
  | { do: 'crane'; from: number; to: number }
  | { do: 'order'; at: number; design: Design }
  | { do: 'sell' | 'trade'; ship: number; to: string | null }
  | { do: 'licence'; ware: number }
  | { do: 'deal'; ware: number; way: 'in' | 'out' }
  | { do: 'level'; kind: number } | { do: 'raise'; sight: number } | { do: 'adopt'; cat: string }
  | { do: 'expand' | 'visit'; port: number }
  | { do: 'god' }
  | { do: 'accept' | 'rush' }
  | { do: 'answer'; choice: number }
  | { do: 'wait'; seconds: number }
  | { do: 'reopen'; away: number }

const maybe = (one: fc.Arbitrary<number>) => fc.option(one, { nil: null })
const port = fc.integer({ min: 0, max: PORTS.length - 1 })
// Everything that changes a company without the clock going on.
export const decisions: fc.Arbitrary<Move> = fc.oneof(
  { weight: 8, arbitrary: fc.record({ do: fc.constant('buy' as const), what: fc.constantFrom(...BUYABLE), at: fc.option(fc.integer({ min: 0, max: 12 }), { nil: undefined }) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('found' as const, 'convert' as const), what: fc.constantFrom(...INDUSTRIES), at: berth }) },
  { weight: 4, arbitrary: fc.record({ do: fc.constantFrom('sign' as const, 'drop' as const), line }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('sail' as const), line, often: fc.integer({ min: 0, max: SAILINGS.length }) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('keep' as const), line, at: maybe(berth) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('first' as const), at: maybe(berth) }) },
  { weight: 4, arbitrary: fc.tuple(berth, fc.constantFrom(-1, 1)).map(([from, by]) => ({ do: 'crane' as const, from, to: Math.max(0, Math.min(BERTH_X.length - 1, from + by)) })) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant('order' as const), at: berth, design: designs }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('sell' as const, 'trade' as const), ship: fc.nat(1), to: fc.option(fc.constantFrom(...PORTS.map(({ id }) => id)), { nil: null }) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant('licence' as const), ware: fc.nat(WARES.length - 1) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('deal' as const), ware: fc.nat(WARES.length - 1), way: fc.constantFrom('in' as const, 'out' as const) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('level' as const), kind: fc.nat(LEVEL_KINDS.length - 1) }) },
  { weight: 3, arbitrary: fc.record({ do: fc.constant('raise' as const), sight: fc.nat(SIGHTS.length - 1) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('adopt' as const), cat: fc.constantFrom(...CATS) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('expand' as const), port }) },
  { weight: 1, arbitrary: fc.constant({ do: 'god' as const }) },
)
// And everything that needs a port at work.
export const moves: fc.Arbitrary<Move> = fc.oneof(
  { weight: 5, arbitrary: decisions },
  { weight: 3, arbitrary: fc.record({ do: fc.constant('wait' as const), seconds: fc.integer({ min: 1, max: 40 }) }) },
  { weight: 4, arbitrary: fc.record({ do: fc.constant('wait' as const), seconds: fc.integer({ min: 60, max: 240 }) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('visit' as const, 'visit' as const, 'expand' as const), port }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('accept' as const, 'rush' as const) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant('answer' as const), choice: fc.nat(2) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant('reopen' as const), away: fc.constantFrom(0, 0, 5, 119, 121, 4000, 100_000) }) },
)

// What a decision costs by the price on its button, whether that button is alive, and how to press it. Null where there is no such button.
// The books are kept by these quotes and not by what the game says it took.
export interface Quote { cash: number; permits: number; from: Port | 'company' | null; may: boolean; press: () => unknown; gives?: number; to?: Port }

export function quote(game: Game, move: Move): Quote | null {
  const { port } = game
  const priced = (price: { cash: number; permits: number }, ready: boolean, press: () => unknown): Quote => {
    const enough = game.god || (port.money >= price.cash && port.permits >= price.permits)
    return { ...price, from: port, may: ready && enough, press }
  }
  const free = (press: () => unknown): Quote => ({ cash: 0, permits: 0, from: null, may: true, press })
  const lineOf = (k: number) => port.def.contracts[k].id
  switch (move.do) {
    case 'buy': {
      const offer = { id: move.what, at: ['crane', 'gang', 'berth', 'yardBlock'].includes(move.what) ? move.at : undefined }
      if (move.what === 'yardBlock' && offer.at !== undefined && offer.at > 11) return null
      if (move.what !== 'yardBlock' && offer.at !== undefined && offer.at >= BERTH_X.length) return null
      return priced(game.price(port, move.what), port.level(offer) < port.max(offer) && port.needs(offer) === null, () => game.buy(port, move.what, offer.at))
    }
    case 'found':
      return move.what === 'boxes' ? null : priced(game.foundPrice(port, move.what as Works), port.levels.berth < BERTH_X.length - 1, () => game.found(port, move.what as Works))
    case 'convert':
      return move.at === 0 ? null : priced(game.convertPrice(port, move.at, move.what), port.convertBlocker(move.at, move.what) === null, () => game.convert(port, move.at, move.what))
    case 'sign': return free(() => game.sign(port, lineOf(move.line)))
    case 'drop': return free(() => game.cancel(port, lineOf(move.line)))
    case 'sail': return free(() => game.setSailings(port, lineOf(move.line), move.often))
    case 'keep': return port.contracts.includes(lineOf(move.line)) ? free(() => game.setHome(port, lineOf(move.line), move.at)) : null
    case 'first': return free(() => game.setFirst(port, move.at))
    case 'crane': return priced(game.movePrice, port.moveBlocker(move.from, move.to) === null, () => game.moveCrane(port, move.from, move.to))
    case 'order': return priced(game.shipPrice(move.design), game.orderBlocker(port, move.at, move.design) === null, () => game.order(port, move.at, move.design))
    case 'sell': {
      const ship = game.fleet[move.ship]
      if (!ship) return null
      const gives = Math.round((game.shipPrice(ship).cash * RESALE) / 10) * 10
      return { ...free(() => game.sell(ship.id)), may: !ship.calling, gives, to: game.ports.find(({ def }) => def.id === ship.home) }
    }
    case 'trade': {
      const ship = game.fleet[move.ship]
      return ship ? free(() => game.setTrade(ship.id, ship.home, move.to)) : null
    }
    case 'licence': {
      const ware = WARES[move.ware]
      return priced(game.licencePrice(port, ware), !port.trade.owned.includes(ware.id) && port.wareNeeds(ware) === null, () => game.license(port, ware.id))
    }
    case 'deal': return free(() => port.deal(WARES[move.ware].id, move.way))
    case 'level': return port.city ? priced(game.levelPrice(port, LEVEL_KINDS[move.kind]), port.city.levels[LEVEL_KINDS[move.kind]] < LEVELS[LEVEL_KINDS[move.kind]].max, () => game.level(port, LEVEL_KINDS[move.kind])) : null
    case 'raise': {
      if (!port.city) return null
      const sight = SIGHTS[move.sight]
      return priced(game.sightPrice(port, sight.id), port.townRank >= sight.waits && (port.city.things.find((one) => one.style === sight.id)?.stage ?? 0) < SIGHT_STAGES, () => game.raise(port, sight.id))
    }
    case 'adopt': return port.city ? priced(game.catPrice(port, move.cat), !port.city.things.some((one) => one.kind === 'cats' && one.style === move.cat), () => game.adopt(port, move.cat)) : null
    case 'expand': {
      const sale = game.ports[move.port]
      const cash = game.portPrice(sale)
      return { cash, permits: 0, from: 'company', may: !sale.owned && (game.god || game.company >= cash), press: () => game.expand(sale) }
    }
    case 'god': return free(() => (game.god = !game.god))
    default: return null
  }
}
