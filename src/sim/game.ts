import { JOB, SIGHT, STEP } from './balance/effects'
import { AWAY, GOODS_PAY, GOODS_SHARE, PAYDAY, RETAINER_FLOOR, TOWN_PAYS, WARE_SHARE } from './balance/pay'
import { CARGO, PORTS, SAILINGS, type CargoId, type Contract, type PortDef } from './balance/ports'
import {
  CAT_PRICES, CITY_PRICES, CRANE_MOVE, FOUNDING_PERMITS, GOODS_PRICES, OPENING, QUAY_PRICES, SIGHT_PRICES, START_CASH, TOWN_PRICES, type Row,
} from './balance/prices'
import { ENGINES, FITS, HOLDS, OVERSEAS } from './balance/ships'
import { CITY_RANKS, STAMPS_LOST, STAMPS_PER_PERMIT, TOWN_RANKS, TRUST } from './balance/standing'
import { WORKS, type Industry, type Works } from './balance/yards'
import {
  CATS, GONE, LEVELS, LEVEL_KINDS, SIGHTS, SIGHT_STAGES, carryOver, newCity, thing, type CityState, type LevelKind, type SightId, type Thing,
} from './city'
import { chance, reseed } from './random'
import { DAY, hourAt } from './clock'
import {
  UNBROKEN, bonusFor, cityAppeal, climb, companyCut, converting, fineOn, founding, freightFor, madeAway, paceOf, paidAway, plainFee, priced, resale, restoring, runShare,
  shipPrice, townAppeal, trustAfter, voyage, wagesFor, windowFor,
} from './economy'
import { PLAIN } from '../kit'
import { WARES, WARES_AT_ONCE, market, newTrade, wareIn, wareOf, type Dealings, type Ware, type WareId, type Way } from './wares'
import { C } from '../style'
import { BERTH_X, CLASSES, SIZES, deepest, type ClassId } from './layout'
import type { Call } from './ship'
import { UNLOCK_ORDER, YARD } from './yard'

// The numbers of the economy are in `balance/` and its sums in `economy.ts`. Whoever deals with a port or the company finds what they need of them here.
export { STEP } from './balance/effects'
export { COMPANY_SHARE, GOODS_SHARE, PACE, PAYDAY, STAGE_PAY, STREAK, TOWN_PAYS, WAGE } from './balance/pay'
export { CARGO, PORTS, SAILINGS, type CargoId, type Contract, type Look, type PortDef, type Rules } from './balance/ports'
export { CRANE_MOVE, FOUNDING_PERMITS, RESALE } from './balance/prices'
export { ENGINES, FITS, FREIGHT, HOLDS, OVERSEAS } from './balance/ships'
export { STAMPS_LOST, STAMPS_PER_PERMIT, TOWN_RANKS } from './balance/standing'
export { WORKS, type Industry, type Job, type VesselId, type Works, type WorksDef } from './balance/yards'

const SAVE_KEY = 'harbor-jelly-save-v2'
// Where a save goes that could not be read.
const SPOILT_KEY = 'harbor-jelly-save-spoilt'
// The last save known to be good: the one the game was opened with, and from then on one an hour.
const GOOD_KEY = 'harbor-jelly-save-good'
const KEEP_EVERY = 3_600_000
const UNSAFE = 'There is no room to put your old save aside, so nothing is saved over it. What you do now will not be kept.'
const OLD_SAVE_KEY = 'harbor-jelly-save-v1'
const SAVE_EVERY = 10
export const SPEEDS = [1, 10, 50, 100, 500]

// What a purchase takes: the port's own cash, and council permits for anything that changes the port's footprint.
export interface Price {
  cash: number
  permits: number
}

export type UpgradeId =
  | 'berth' | 'dredge' | 'tug' | 'gang' | 'crane' | 'craneSpeed' | 'carrier' | 'carrierSpeed'
  | 'yardBlock' | 'stackHeight' | 'yardCrane' | 'gate'
  | 'spreader' | 'trailer' | 'yardSpreader' | 'truckSpeed' | 'truckLoad' | 'tools' | 'dispatch' | TownId | GoodsId
// What the town beside the port can be given.
export type TownId = 'homes' | 'gardens' | 'lamps' | 'market' | 'cafes' | 'promenade' | 'jetty' | 'landmarks' | 'cats'
// The better goods a port can learn to handle, each at a building of its own in the goods yard.
export type GoodsId = 'cars' | 'medicine' | 'electronics' | 'luxury'

// The four links of the port's chain, in the order a box passes through them.
export type ChainStage = 'Berth' | 'Cranes' | 'Yard' | 'Gate'

export interface Upgrade {
  id: UpgradeId
  // The link of the chain it belongs to, or the town or the goods yard, which are no links of it.
  stage: ChainStage | 'Town' | 'Goods'
  name: string
  // One short line for the card, then the full sentence, then what the next level changes.
  effect: (level: number) => string
  desc: string
  // `fill` is how many times its usual share of the boxes a better good takes here.
  delta: (level: number, fill?: number) => string
  max: number
  // The bare price of a level, at the smallest port. `cut`: the first levels go for a share of it (`OPENING`). `everywhere`: no dearer at a bigger port.
  cost: (level: number) => number
  permits: (level: number) => number
  cut?: true
  everywhere?: true
}
// What a row of the price list makes of an upgrade.
const sold = (row: Row): Pick<Upgrade, 'cost' | 'permits' | 'cut' | 'everywhere'> =>
  ({ cost: (n) => climb(row, n), permits: (n) => row.permits?.[n] ?? 0, cut: row.cut, everywhere: row.everywhere })

export const CRANES_PER_BERTH = 3
// How many ships wait offshore at most, and the seconds a booth takes over a lorry.
export const MAX_QUEUE = 5
export const GATE_INTERVAL = 12
export const GANGS_PER_YARD = 4
// A crane keeps about this many tractors busy; more would only stand idle, and their drivers are paid all the same.
const TRACTORS_PER_CRANE = 3
const START_BLOCKS = 2

// Something on offer: an upgrade, and for a crane or a yard block the place the player picked for it.
export interface Offer {
  id: UpgradeId
  at?: number
}


const USUAL = 1

const faster = (what: string, step: number) => (n: number) => `${what} ${100 + step * n}% → ${100 + step * (n + 1)}%`

export const UPGRADES: Upgrade[] = [
  {
    id: 'berth', stage: 'Berth', name: 'Container berth', max: BERTH_X.length - 1, ...sold(QUAY_PRICES.berth),
    effect: () => 'One more ship at once',
    desc: 'Works one more ship at once. Comes with its first crane.',
    delta: (n) => `Berths ${n + 1} → ${n + 2}`,
  },
  {
    id: 'dredge', stage: 'Berth', name: 'Dredging', max: 5, ...sold(QUAY_PRICES.dredge),
    effect: () => 'Bigger ships call',
    desc: 'Bigger ships can call. The channel is shut meanwhile.',
    delta: (n) => (n < CLASSES[SIZES.at(-1)!].dredge ? `Largest ship ${deepest(n).name} → ${deepest(n + 1).name}` : 'The biggest ships no longer wait for high water'),
  },
  {
    id: 'tug', stage: 'Berth', name: 'Tugs', max: 8, ...sold(QUAY_PRICES.tug),
    effect: () => 'Quicker berthing',
    desc: 'Ships berth and leave faster.',
    delta: faster('Manoeuvring speed', STEP.tug * 100),
  },
  {
    id: 'gang', stage: 'Berth', name: 'Yard gang', max: (GANGS_PER_YARD - 1) * (BERTH_X.length - 1), ...sold(QUAY_PRICES.gang),
    effect: () => 'One more gang',
    desc: 'A dock works as fast as its gangs. Up to four each.',
    delta: () => 'One more gang at the yard',
  },
  {
    id: 'tools', stage: 'Berth', name: 'Power tools', max: 10, ...sold(QUAY_PRICES.tools),
    effect: () => 'Gangs 20% faster',
    desc: 'Every yard gang works faster.',
    delta: faster('Gang speed', STEP.tools * 100),
  },
  {
    id: 'crane', stage: 'Cranes', name: 'Quay crane', max: CRANES_PER_BERTH * BERTH_X.length - 1, ...sold(QUAY_PRICES.crane),
    effect: () => 'One more crane',
    desc: 'Works a berth\'s ships faster. Up to three each.',
    delta: (n) => `Quay cranes ${n + 1} → ${n + 2}`,
  },
  {
    id: 'craneSpeed', stage: 'Cranes', name: 'Crane drives', max: 15, ...sold(QUAY_PRICES.craneSpeed),
    effect: () => 'Cranes 20% faster',
    desc: 'Every quay crane lifts faster.',
    delta: faster('Crane speed', STEP.crane * 100),
  },
  {
    id: 'spreader', stage: 'Cranes', name: 'Big spreaders', max: 2, ...sold(QUAY_PRICES.spreader),
    effect: () => 'More boxes a lift',
    desc: 'Every quay crane lifts boxes stacked together.',
    delta: (n) => `Boxes on each crane lift ${n + 1} → ${n + 2}`,
  },
  {
    id: 'carrier', stage: 'Yard', name: 'Yard tractor', max: 23, ...sold(QUAY_PRICES.carrier),
    effect: () => 'One more tractor',
    desc: 'Carries boxes between the cranes and the stacks.',
    delta: (n) => `Tractors ${n + 1} → ${n + 2}`,
  },
  {
    id: 'carrierSpeed', stage: 'Yard', name: 'Tractor engines', max: 15, ...sold(QUAY_PRICES.carrierSpeed),
    effect: () => 'Drive 20% faster',
    desc: 'Every tractor drives faster.',
    delta: faster('Tractor speed', STEP.tractor * 100),
  },
  {
    id: 'trailer', stage: 'Yard', name: 'Stacked loads', max: 3, ...sold(QUAY_PRICES.trailer),
    effect: () => 'More boxes a trip',
    desc: 'Every tractor carries boxes stacked up.',
    delta: (n) => `Boxes on each tractor trip ${n + 1} → ${n + 2}`,
  },
  {
    id: 'dispatch', stage: 'Yard', name: 'Radio dispatch', max: 1, ...sold(QUAY_PRICES.dispatch),
    effect: () => 'Loads called ahead',
    desc: 'The next export is on its way before the crane needs it.',
    delta: () => 'Tractors fetch the next load while the crane works',
  },
  {
    id: 'yardBlock', stage: 'Yard', name: 'Yard block', max: 10, ...sold(QUAY_PRICES.yardBlock),
    effect: () => 'More stack space',
    desc: 'More ground for stacks, with its own yard crane.',
    delta: (n) => `Yard blocks ${n + 2} → ${n + 3}`,
  },
  {
    id: 'stackHeight', stage: 'Yard', name: 'Stack height', max: 4, ...sold(QUAY_PRICES.stackHeight),
    effect: () => 'One box higher',
    desc: 'More room, but buried boxes take longer to dig out.',
    delta: (n) => `Stacks ${n + 2} → ${n + 3} boxes high`,
  },
  {
    id: 'yardCrane', stage: 'Yard', name: 'Yard crane drives', max: 14, ...sold(QUAY_PRICES.yardCrane),
    effect: () => 'Lifts 25% faster',
    desc: 'Every yard crane lifts faster.',
    delta: faster('Yard crane speed', STEP.yard * 100),
  },
  {
    id: 'yardSpreader', stage: 'Yard', name: 'Yard spreaders', max: 2, ...sold(QUAY_PRICES.yardSpreader),
    effect: () => 'More boxes a lift',
    desc: 'Every yard crane lifts boxes stacked together.',
    delta: (n) => `Boxes on each yard lift ${n + 1} → ${n + 2}`,
  },
  {
    id: 'gate', stage: 'Gate', name: 'Gate lane', max: 5, ...sold(QUAY_PRICES.gate),
    effect: () => 'More trucks',
    desc: 'More trucks take imports away and bring exports in.',
    delta: (n) => `Gate lanes ${n + 1} → ${n + 2}`,
  },
  {
    id: 'truckSpeed', stage: 'Gate', name: 'Faster trucks', max: 12, ...sold(QUAY_PRICES.truckSpeed),
    effect: () => 'Trucks 20% faster',
    desc: 'Trucks drive faster and are through the gate sooner.',
    delta: faster('Truck speed', STEP.truck * 100),
  },
  {
    id: 'truckLoad', stage: 'Gate', name: 'Bigger loads', max: 3, ...sold(QUAY_PRICES.truckLoad),
    effect: () => 'More boxes a truck',
    desc: 'Every truck brings and takes boxes stacked up.',
    delta: (n) => `Boxes on each truck ${n + 1} → ${n + 2}`,
  },
]

// The town beside the port. Nothing here speeds a box up: every step puts something new in the streets, and a
// handsomer town makes ships pay the port more (`Port.appeal`). The first steps cost pocket money and the last
// ones the best part of a day's takings, so that a port has something to save for long after its quay is full.
const appeal = () => `Ships pay ${TOWN_PAYS * 100}% more`
export const TOWN: (Upgrade & { id: TownId })[] = ([
  ['homes', 'Homes', 8, 'Houses along the waterfront, then up on the terrace.'],
  ['gardens', 'Gardens', 6, 'Trees, hedges and flower beds.'],
  ['lamps', 'Street lamps', 5, 'Lamps along the street, lit from dusk.'],
  ['market', 'Market square', 5, 'Stalls, a fountain and bunting on the square.'],
  ['cafes', 'Cafés', 5, 'Tables under parasols, and people to sit at them.'],
  ['promenade', 'Promenade', 5, 'Benches and people by the water.'],
  ['jetty', 'Town boats', 5, 'Boats of the town\'s own, moored at the jetty.'],
  ['landmarks', 'Landmarks', 6, 'What each harbour is known by.'],
  ['cats', 'Harbour cats', 8, 'Another stray given a home. Each picks a spot and stays there.'],
] as const).map(([id, name, max, desc]) => ({
  id, name, max, desc, stage: 'Town', ...sold(TOWN_PRICES[id]), effect: appeal,
  delta: (n: number) => `${name} ${n} → ${n + 1}`,
}))

// The better goods. Nothing here moves a box faster either: a full port can only lift so many, so past that point
// it grows by what is in them. Every step of a building makes `GOODS_SHARE` more of the boxes on every ship its
// kind, and each of those pays `pays` times the ordinary fee. `livery` is the colour its boxes come in.
export const GOODS_STEPS = 8
// How far the building before has to be along before the next can be started.
export const GOODS_READY = 4
export const GOODS: (Upgrade & { id: GoodsId; kind: string; pays: number; livery: number })[] = ([
  ['cars', 'Car hall', 'Cars', 'A grey box of cars'],
  ['medicine', 'Cold store', 'Medicine', 'A green box of medicine'],
  ['electronics', 'Tech hall', 'Electronics', 'A yellow box of electronics'],
  ['luxury', 'Treasure house', 'Luxury goods', 'A black box of luxury goods'],
] as const).map(([id, name, kind, desc], i) => ({
  id, name, kind, pays: GOODS_PAY[id], livery: PLAIN + i, max: GOODS_STEPS, stage: 'Goods', ...sold(GOODS_PRICES[id]),
  desc: `${desc} pays ${GOODS_PAY[id]} times an ordinary box.`,
  effect: () => `${kind} in more boxes`,
  delta: (n: number, fill = 1) => `${kind} in ${percent(n * GOODS_SHARE * fill)} → ${percent((n + 1) * GOODS_SHARE * fill)} of boxes`,
}))
const percent = (share: number) => `${+(share * 100).toFixed(1)}%`
export const upgradeOf = (id: UpgradeId): Upgrade => [...UPGRADES, ...TOWN, ...GOODS].find((u) => u.id === id)!

// The player's own ships. One is ordered at a shipyard to a design, built on its slip by the gangs there, and
// then trades for the player: from a home port overseas and back, or between two of the player's ports.
export interface Design {
  name: string
  hull: string
  size: ClassId
  // An index into ENGINES.
  engine: number
  // What her holds are fitted for.
  fit: CargoId
}

export interface Vessel extends Design {
  id: number
  // The port she trades from, and the one she trades to: another of the player's, or null for overseas.
  home: string
  away: string | null
  // The port she is bound for or lying at, when she is due offshore there, and the boxes aboard for it.
  at: string
  due: number
  aboard: number
  // Boxes landed and taken on so far on the call she is making. They are paid for one by one, so a game closed in the middle of it goes on from there.
  handled: number
  // Offshore or alongside there now.
  calling: boolean
  voyages: number
  // Freight less voyage costs, over her life.
  earned: number
}

export const HULL_PAINTS = [C.navy, C.maroon, C.tealDeep, C.iron, C.berry, C.signalBlue]
const SHIP_NAMES = [
  'MOON JELLY', 'COMPASS ROSE', 'FAIR WIND', 'NORTH STAR', 'LITTLE AUK', 'SEA BISCUIT', 'BLUE PETER', 'HOMEWARD',
  'FIRST LIGHT', 'SALT AND STEEL', 'HIGH WATER', 'LONG WAY ROUND',
]

// Seconds at sea between two ports at the standard speed: a start, and so long for the distance over the globe.
export function passage(a: PortDef, b: PortDef): number {
  const rad = Math.PI / 180
  const [lon1, lat1] = a.sea
  const [lon2, lat2] = b.sea
  const h = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  const km = 2 * 6371 * Math.asin(Math.sqrt(h))
  return Math.round(120 + km / 25)
}

// How long everything that runs by the clock at a port still has to go as the game is closed, in seconds. The wages count up.
// The rare decisions (`events.ts`), as the save keeps them: when the next one is due, and the one the player has yet to answer. `purse` is what the port
// had as it came up, which its price goes by.
export interface Deciding { next: number | null; open: { kind: string; port: string; purse: number; until: number } | null }
interface Clocks { wages: number; ask: number | null; rush: number; typhoon: number | null; calm: number; hold: number; storm: number; gate: number; pardon: number }

interface PortSave {
  money: number
  permits: number
  stamps: number
  rate: number
  steady: number
  keels: Port['keels']
  streak: number
  yards: Industry[]
  gangs: number[]
  products: Record<number, number>
  homes: Record<string, number>
  first: number | null
  last: Port['last']
  owned: boolean
  reliability: number
  levels: Record<UpgradeId, number>
  contracts: string[]
  stats: Port['stats']
  yardImports: number
  yardExports: number
  sailings: Record<string, number>
  cranes: number[]
  blocks: number[]
  urgent: Call | null
  city: CityState | null
  trade: Dealings
}

// About the most boxes a minute a finished port has been measured to move: only for saves from before there was `Port.steady`.
const FULL_QUAY = 160

// What was seen of a port at work while the player was there, for when they come back: each kind of delay and how busy the berths were, all fading as
// they are watched, for how long it has been watched, when that was, and what the port was like then (`Port.makeup`).
export interface Seen {
  makeup: string; at: number; watched: number
  lost: Record<string, number>; busy: number; berthTime: number; moved: number; grossed: number
}

// One terminal the player owns or can buy: what is built there, who calls, and how it has done.
export class Port {
  owned = false
  reliability = TRUST.start
  // The risky wares it has a licence for, and which of them it takes in and sends out just now.
  trade = newTrade()
  levels: Record<UpgradeId, number> = {
    berth: 0, dredge: 0, tug: 0, gang: 0, crane: 0, craneSpeed: 0, carrier: 0, carrierSpeed: 0,
    yardBlock: 0, stackHeight: 0, yardCrane: 0, gate: 0,
    spreader: 0, trailer: 0, yardSpreader: 0, truckSpeed: 0, truckLoad: 0, tools: 0, dispatch: 0,
    homes: 0, gardens: 0, lamps: 0, market: 0, cafes: 0, promenade: 0, jetty: 0, landmarks: 0, cats: 0,
    cars: 0, medicine: 0, electronics: 0, luxury: 0,
  }
  contracts: string[]
  stats = { boxes: 0, ships: 0, onTime: 0, late: 0, trucks: 0, diverted: 0, earned: 0, share: 0, wages: 0, best: 0, jobs: 0 }
  yardImports = 14
  yardExports = 12
  // The port's own cash. Everything built here is paid for out of what is earned here.
  money: number
  // Permits from the local council, and stamps towards the next one.
  permits = 0
  stamps = 0
  // Recent income after wages, in dollars a second. Any one payment shows in it for minutes, so it is for looking at and pays for nothing.
  rate = 0
  // What the port clears a second in the long run (`steady` in `outlook.ts`), which time away is paid by. Whoever works the port, in sight or
  // out of it, keeps it up to date.
  steady = 0
  private earnedMark: number | null = null
  // Not saved: a port opens on a likely picture and not on the ships that were there, so what was seen before says little then.
  seen: Seen | null = null
  // What each stretch of quay is given over to, and the gangs at each yard that is not a container berth.
  yards: Industry[] = BERTH_X.map(() => 'boxes')
  gangs: number[] = BERTH_X.map(() => 0)
  // What each shipyard builds next: an index into its jobs.
  products: Record<number, number> = {}
  // A ship of the player's own ordered at a shipyard, by berth, and the seconds of work done on her so far.
  keels: Record<number, { design: Design; done: number }> = {}
  // Kept by the terminal: which berths have a ship at them or bound for them.
  busy: boolean[] = BERTH_X.map(() => false)
  // Quay cranes standing at each berth, and the yard blocks opened, in the order they were.
  cranes: number[] = BERTH_X.map((_, berth) => (berth === 0 ? 1 : 0))
  blocks: number[] = UNLOCK_ORDER.slice(0, START_BLOCKS)
  // How often each line's ships call: an index into SAILINGS. A line not listed keeps its timetable.
  sailings: Record<string, number> = {}
  // Ships in a row that have left on time.
  streak = 0
  // The berth each line's ships are kept for. A line not listed takes whichever berth is free.
  homes: Record<string, number> = {}
  // The berth whose cranes get the first call on idle tractors, if the player has picked one.
  first: number | null = null
  // How each line's last ship did: the share of her window she used, and what she paid on leaving.
  last: Record<string, { used: number; paid: number }> = {}
  // The rush job taken on and not yet done. It is saved, so that a game closed half-way loses nobody their stake:
  // she comes in again with her whole time still to run.
  urgent: Call | null = null
  holdUntil = 0
  stormUntil = 0
  gateSlowUntil = 0
  // The town of a port that has designs of its own, or null where the town is only built up in steps.
  city: CityState | null
  // What was given back for the parts of an older town that are gone. Only for telling the player.
  refunded = 0
  private pardonAt = 0
  // What comes up at this port by the clock, whoever is running it just then: `Terminal` in sight, `Quiet` out of it. Each of them is made
  // anew whenever the player comes or goes, so nothing that is due may be kept by them, or going away and coming back would put it off or
  // bring it on. The wages are counted in seconds since the last payday, all else in the game's own time.
  readonly due: { wages: number; ask: number | null; rush: number; typhoon: number | null; calm: number } = { wages: 0, ask: null, rush: 0, typhoon: null, calm: 0 }

  // Parts of ships and boxes that do not make a whole one yet, from the averages of a port out of sight. They wait here for its next turn.
  readonly carry = { boxes: 0, prompt: 0, late: 0, diverted: 0 }

  constructor(readonly def: PortDef) {
    this.money = Math.round(START_CASH * this.size)
    this.contracts = [def.contracts[0].id]
    this.levels.dredge = def.rules?.depth ?? 0
    this.city = def.city ? newCity() : null
  }

  // How big a trade the harbour has, against the smallest: what its lines pay and what building costs both
  // follow it, so a port is as easy to bring on whichever one it is and however many came before.
  get size(): number {
    return this.fee / plainFee(PORTS[0].contracts[0].fee)
  }
  get fee(): number {
    return plainFee(this.def.contracts[0].fee)
  }

  // The steps taken in the town, what they make of it, and how many times the bare price they make ships pay.
  get townSteps(): number {
    if (this.city) return LEVEL_KINDS.reduce((sum, kind) => sum + this.city!.levels[kind], 0)
    return TOWN.reduce((sum, { id }) => sum + this.levels[id], 0)
  }

  get ranks(): { from: number; name: string }[] {
    return this.city ? CITY_RANKS : TOWN_RANKS
  }

  get townRank(): number {
    return this.ranks.filter((rank) => this.townSteps >= rank.from).length - 1
  }

  get appeal(): number {
    if (!this.city) return townAppeal(this.townSteps)
    return cityAppeal(this.townSteps - LEVEL_KINDS.length, SIGHT.gibralfaro[this.boost('gibralfaro')])
  }

  // What the plain town model is to show: nothing, where the town has designs of its own.
  get scenery(): Record<UpgradeId, number> {
    return this.city ? { ...this.levels, ...Object.fromEntries(TOWN.map(({ id }) => [id, 0])) } : this.levels
  }

  // How far a sight's boost has come: 0 without it, 1 once it stands, 2 when it has been restored.
  boost(id: SightId): number {
    return Math.min(2, this.city?.things.find((one) => one.kind === 'sights' && one.style === id)?.stage ?? 0)
  }

  // Levels taken past the first in one part of the town. None where the town is of the plainer kind.
  private past(kind: LevelKind): number {
    return this.city ? this.city.levels[kind] - 1 : 0
  }

  // How fast everyone works for the town they live in: the cafés, and by night the lamps.
  vigour(time: number): number {
    const hour = hourAt(time)
    return (1 + JOB.cafes * this.past('cafes')) * (hour >= 19 || hour < 6 ? 1 + JOB.lamps * this.past('lamps') : 1)
  }

  // How many times as often as usual rush jobs come up, and ships off the timetable ask to call.
  get errands(): number {
    return 1 + JOB.boats * this.past('boats')
  }

  get callers(): number {
    return 1 + JOB.promenade * this.past('promenade')
  }

  // The share of its usual pace the port keeps up while the player is away: the more people live beside it, the more.
  get unwatched(): number {
    return AWAY.share + JOB.homes * this.past('homes')
  }

  // The share of the usual price that building anything here costs.
  get thrift(): number {
    return SIGHT.alcazaba[this.boost('alcazaba')]
  }

  // Whether a late ship is let off, and nothing is held against the port. Uses up the day's pardon if there is only one.
  pardon(time: number): boolean {
    const boost = this.boost('catedral')
    if (!boost || (boost === 1 && time < this.pardonAt)) return false
    this.pardonAt = time + DAY
    return true
  }

  // How many times the bonus this ship pays for leaving on time, by how many have before her.
  get ovation(): number {
    const every = SIGHT.malagueta.every[this.boost('malagueta')]
    return every && (this.stats.onTime + 1) % every === 0 ? SIGHT.malagueta.pays : 1
  }

  // How many times its usual share of the boxes one of the better goods takes here.
  fill(id: UpgradeId): number {
    const boost = this.boost('cubo')
    return id === 'luxury' ? SIGHT.cubo.luxury[boost] : id === 'medicine' || id === 'electronics' ? SIGHT.cubo.others[boost] : 1
  }

  // The share of the boxes one way that are one of the better goods. The wares that were asked for come first, and then
  // the best have first call on the room there is.
  share(id: GoodsId, way: Way = 'in'): number {
    let room = 1 - this.trade[way].length * WARE_SHARE
    for (let i = GOODS.length - 1; i >= 0; i--) {
      const share = Math.min(room, this.levels[GOODS[i].id] * GOODS_SHARE * this.fill(GOODS[i].id))
      if (GOODS[i].id === id) return share
      room -= share
    }
    return 0
  }

  // The colour, and so the contents, of the next box through the port: one of the better goods as often as their
  // buildings allow, a ware that was asked for, or else one of the ordinary ones given.
  paint(plain: readonly number[], chance: () => number, way: Way = 'in'): number {
    if (this.trade[way].length || GOODS.some(({ id }) => this.levels[id])) {
      let draw = chance()
      for (const id of this.trade[way]) if ((draw -= WARE_SHARE) < 0) return wareOf(id).livery
      for (const { id, livery } of GOODS) if ((draw -= this.share(id, way)) < 0) return livery
    }
    return plain[Math.floor(chance() * plain.length)]
  }

  // How many times her fee a ship pays here for each ordinary box of what she carries. What is in the box comes on top (`worthOf`).
  rateFor(cargo: CargoId): number {
    return this.appeal * (cargo === 'food' ? SIGHT.atarazanas[this.boost('atarazanas')] : 1)
  }

  // Everything the player has decided about this port that its takings follow from, as one text. An answer worked out from a port (`outlook`)
  // holds for as long as this stays the same, so nobody has to remember to throw it away. `test/rules.test.ts` finds what is missing here.
  // What moves by itself, like the market and the port's name, is left out.
  get makeup(): string {
    const { levels, contracts, sailings, homes, first, cranes, blocks, yards, gangs, products, trade, city } = this
    const sights = city?.things.filter(({ kind }) => kind === 'sights').map(({ style, stage }) => [style, stage])
    return JSON.stringify([levels, contracts, sailings, homes, first, cranes, blocks, yards, gangs, products, trade.in, trade.out, city?.levels, sights])
  }

  // How many times the ordinary fee a box pays, by its colour, and what that comes to over all of them.
  worthOf(color: number): number {
    const ware = wareIn(color)
    if (ware) return ware.pays * market(ware, this.trade.clock)
    return GOODS.find(({ livery }) => livery === color)?.pays ?? 1
  }

  get worth(): number {
    const one = (way: Way) => GOODS.reduce((sum, { id, pays }) => sum + this.share(id, way) * (pays - 1), 1)
      + this.trade[way].reduce((sum, id) => sum + WARE_SHARE * (this.hopes(wareOf(id)) - 1), 0)
    return (one('in') + one('out')) / 2
  }

  // What a ware brings on average as things are now, its risk counted in, in ordinary boxes.
  hopes(ware: Ware): number {
    const pays = ware.pays * this.fetches(ware)
    if (ware.risk === 'late') return (pays * this.reliability) / 100
    return ware.risk === 'breaks' ? pays * UNBROKEN : pays
  }

  // How many times its usual price a ware fetches just now.
  fetches(ware: Ware): number {
    return market(ware, this.trade.clock)
  }

  // Takes a ware in, or sends it out, from the next boxes on; asked again, stops. With as many chosen as there is
  // room for, the one chosen longest ago gives way.
  deal(id: WareId, way: Way): boolean {
    if (!this.trade.owned.includes(id)) return false
    const now = this.trade[way]
    this.trade[way] = now.includes(id) ? now.filter((one) => one !== id) : [...now, id].slice(-WARES_AT_ONCE)
    return true
  }

  // What a licence for a ware is still waiting for, or null.
  wareNeeds(ware: Ware): string | null {
    return this.levels[ware.needs] ? null : `Needs the ${GOODS.find(({ id }) => id === ware.needs)!.name.toLowerCase()}`
  }

  // What the port has kept: its takings less the company's cut and the wages.
  get net(): number {
    return this.stats.earned - this.stats.share - this.stats.wages
  }

  // The council marks each departure: a stamp for a ship on time, stamps taken back for one late or
  // turned away. Returns true when the stamps have just made a permit.
  stamp(onTime: boolean): boolean {
    if (!onTime) {
      this.stamps = Math.max(0, this.stamps - STAMPS_LOST)
      return false
    }
    if (++this.stamps < STAMPS_PER_PERMIT) return false
    this.stamps = 0
    this.permits++
    return true
  }

  // Keeps a running average of what the port clears a second, before the company's cut.
  gauge(seconds: number): void {
    const earned = this.stats.earned - this.stats.wages
    if (this.earnedMark !== null) this.rate = this.rate * 0.97 + ((earned - this.earnedMark) / seconds) * 0.03
    this.earnedMark = earned
  }

  // Money that is no part of steady trade has come in or gone out: it must not be taken for a pace of earning.
  regauge(): void {
    this.earnedMark = null
  }

  // Everything that takes someone to work it: quay cranes, yard gangs, tractors, yard cranes and gate lanes.
  get machines(): number {
    const { levels, cranes, gangs, blocks } = this
    return cranes.concat(gangs).reduce((sum, n) => sum + n, 0) + (1 + levels.carrier) + blocks.length + (1 + levels.gate)
  }

  // Seconds between a line's ships, with the sailings the player has asked for.
  every(contract: Contract): number {
    return contract.every * SAILINGS[this.sailings[contract.id] ?? USUAL].every
  }

  contract(id: string): Contract {
    return this.def.contracts.find((c) => c.id === id)!
  }

  // The open berths that handle containers, and the open yards that do something else.
  get quays(): number[] {
    return this.yards.map((_, berth) => berth).filter((berth) => berth <= this.levels.berth && this.yards[berth] === 'boxes')
  }

  get works(): number[] {
    return this.yards.map((_, berth) => berth).filter((berth) => berth <= this.levels.berth && this.yards[berth] !== 'boxes')
  }

  // What a berth is given over to, if it is open and not a container berth.
  worksAt(berth: number): Works | null {
    const industry = this.yards[berth]
    return berth <= this.levels.berth && industry !== 'boxes' ? industry : null
  }

  // The yard blocks this port has ground for: the ones nearest the first berth.
  get plots(): number[] {
    const [first, last] = this.def.rules?.plots ?? [0, YARD.blocks - 1]
    return UNLOCK_ORDER.filter((block) => block >= first && block <= last)
  }

  maxLevel(id: UpgradeId): number {
    if (id === 'crane') return CRANES_PER_BERTH * this.quays.length - 1
    if (id === 'dredge') return this.def.rules?.deepest ?? upgradeOf(id).max
    if (id === 'yardBlock') return this.plots.length - START_BLOCKS
    if (id === 'gang') return (GANGS_PER_YARD - 1) * this.works.length
    return upgradeOf(id).max
  }

  // Brings the placements in line with the counts. Old saves and the dev switches only set counts.
  settle(): void {
    const { levels, cranes, blocks, gangs } = this
    this.yards[0] = 'boxes'
    const quays = this.quays
    const works = this.works
    // Every container berth has at least the crane it was built with, and nowhere else has any.
    const total = Math.max(quays.length, 1 + levels.crane)
    levels.crane = total - 1
    for (let berth = 0; berth < cranes.length; berth++) {
      cranes[berth] = quays.includes(berth) ? Math.max(1, cranes[berth]) : 0
    }
    const count = () => cranes.reduce((sum, n) => sum + n, 0)
    const pick = (best: (a: number, b: number) => boolean) => {
      let chosen = 0
      for (const berth of quays) if (best(cranes[berth], cranes[chosen])) chosen = berth
      return chosen
    }
    while (count() < total) cranes[pick((a, b) => a < b)]++
    while (count() > total) cranes[pick((a, b) => a >= b)]--
    // Every other yard has at least the gang it was founded with.
    for (let berth = 0; berth < gangs.length; berth++) {
      gangs[berth] = works.includes(berth) ? Math.min(GANGS_PER_YARD, Math.max(1, gangs[berth])) : 0
    }
    levels.gang = gangs.reduce((sum, n) => sum + n, 0) - works.length

    const wanted = START_BLOCKS + levels.yardBlock
    for (const block of this.plots) {
      if (blocks.length >= wanted) break
      if (!blocks.includes(block)) blocks.push(block)
    }
    blocks.length = Math.min(blocks.length, wanted)
  }

  // The place an offer applies to: a berth for a berth or a crane, a block for a yard block.
  // Without a place picked, a crane goes to the open berth with the fewest and a block next to the others.
  where(offer: Offer): number {
    const { levels, cranes, blocks } = this
    if (offer.at !== undefined) return offer.at
    if (offer.id === 'berth') return levels.berth + 1
    if (offer.id === 'crane') {
      let chosen = 0
      for (const berth of this.quays) if (cranes[berth] < cranes[chosen]) chosen = berth
      return chosen
    }
    if (offer.id === 'gang') {
      return this.works.reduce((chosen, berth) => (chosen < 0 || this.gangs[berth] < this.gangs[chosen] ? berth : chosen), -1)
    }
    if (offer.id === 'yardBlock') {
      const free = this.plots.filter((block) => !blocks.includes(block))
      return free.find((block) => this.beside(block)) ?? free[0] ?? -1
    }
    return -1
  }

  private beside(block: number): boolean {
    return this.blocks.some((mine) => Math.abs(mine - block) === 1)
  }

  // How far along an offer is, and how far it goes. A crane or block at a picked place is counted there;
  // otherwise the count is for the whole port.
  level(offer: Offer): number {
    if (offer.at === undefined) return this.levels[offer.id]
    if (offer.id === 'crane') return this.cranes[offer.at]
    if (offer.id === 'gang') return this.gangs[offer.at]
    if (offer.id === 'yardBlock') return this.blocks.includes(offer.at) ? 1 : 0
    if (offer.id === 'berth') return offer.at <= this.levels.berth ? 1 : 0
    return this.levels[offer.id]
  }

  max(offer: Offer): number {
    if (offer.at === undefined) return this.maxLevel(offer.id)
    if (offer.id === 'crane') return CRANES_PER_BERTH
    if (offer.id === 'gang') return GANGS_PER_YARD
    if (offer.id === 'yardBlock' || offer.id === 'berth') return 1
    return this.maxLevel(offer.id)
  }

  // What has to exist before an offer makes sense, or null when nothing is in the way.
  needs(offer: Offer): string | null {
    const { levels, cranes, blocks } = this
    const at = this.where(offer)
    if (this.city && TOWN.some(({ id }) => id === offer.id)) return 'This town has designs of its own'
    switch (offer.id) {
      case 'berth':
        // The quay is built outwards from the town, one berth after another.
        return at > levels.berth + 1 ? `Open berth ${levels.berth + 2} first` : null
      case 'gang':
        return at < 0 || this.worksAt(at) === null ? 'Needs a shipyard, repair dock, naval base or ferry terminal' : null
      case 'crane':
        if (at > levels.berth) return 'Open this berth first'
        if (this.yards[at] !== 'boxes') return 'Not a container berth'
        // Left to the port, a crane goes to the emptiest berth: if that one is full, they all are.
        if (offer.at === undefined && cranes[at] >= CRANES_PER_BERTH) {
          return levels.berth < BERTH_X.length - 1 ? 'Needs another berth' : null
        }
        // Cranes need room between them, and a feeder is too short for three.
        if (cranes[at] === CRANES_PER_BERTH - 1 && !levels.dredge) {
          return 'Dredge first: only bigger ships have room for a third crane'
        }
        return null
      case 'carrier':
        return 1 + levels.carrier >= TRACTORS_PER_CRANE * (1 + levels.crane)
          ? 'Needs another crane: three tractors are all one crane keeps busy' : null
      case 'spreader':
      case 'yardSpreader':
        return levels[offer.id] >= levels.trailer && levels[offer.id] < this.maxLevel(offer.id)
          ? 'Needs stacked loads first: a tractor has to carry what is lifted' : null
      case 'tools':
        return this.works.length ? null : 'Needs a shipyard, repair dock, naval base or ferry terminal'
      case 'yardBlock':
        if (at >= 0 && !this.plots.includes(at)) return 'The city keeps this ground'
        return at < 0 || blocks.includes(at) || this.beside(at) ? null : 'Open a block next to it first'
      case 'cats':
        return levels.cats >= levels.homes && levels.cats < this.maxLevel('cats') ? 'Needs another home: every cat wants a doorstep' : null
      case 'cars':
        return levels.berth ? null : 'Needs a second berth'
      case 'medicine':
      case 'electronics':
      case 'luxury': {
        const before = GOODS[GOODS.findIndex(({ id }) => id === offer.id) - 1]
        return levels[before.id] < GOODS_READY ? `Needs the ${before.name.toLowerCase()} at step ${GOODS_READY}` : null
      }
      case 'gate':
        return 1 + levels.gate >= blocks.length ? 'Needs another yard block: each lane needs a block for its trucks' : null
      default:
        return null
    }
  }

  // The berth a line's ships wait for, or null when they take any. A berth that is not working holds no one up.
  home(line: string | null): number | null {
    const berth = line === null ? undefined : this.homes[line]
    return berth !== undefined && this.quays.includes(berth) && this.cranes[berth] > 0 ? berth : null
  }

  // Why a crane cannot go from one berth to the next, or null when it can. A crane runs on the quay rails
  // and cannot pass another, so it only ever moves to the berth beside its own.
  moveBlocker(from: number, to: number): string | null {
    if (Math.abs(from - to) !== 1 || to > this.levels.berth || from > this.levels.berth) return 'Open that berth first'
    if (this.yards[to] !== 'boxes' || this.yards[from] !== 'boxes') return 'Not a container berth'
    if (this.cranes[from] <= 1) return 'A berth keeps its last crane'
    if (this.cranes[to] >= CRANES_PER_BERTH) return 'That berth is full'
    if (this.cranes[to] === CRANES_PER_BERTH - 1 && !this.levels.dredge) return 'Dredge first'
    return null
  }

  // Puts a paid-for offer in place.
  build(offer: Offer): void {
    const at = this.where(offer)
    this.levels[offer.id]++
    if (offer.id === 'crane') this.cranes[at]++
    if (offer.id === 'gang') this.gangs[at]++
    if (offer.id === 'yardBlock') this.blocks.push(at)
    // A berth is built with its first crane.
    if (offer.id === 'berth') {
      this.yards[at] = 'boxes'
      this.cranes[at] = 1
      this.levels.crane++
    }
  }

  // Opens the next stretch of quay as a yard for some other work, with its first gang.
  found(industry: Works): void {
    const at = ++this.levels.berth
    this.yards[at] = industry
    this.gangs[at] = 1
  }

  // Why a yard cannot be turned over to another use, or null when it can.
  convertBlocker(berth: number, industry: Industry): string | null {
    if (berth === 0) return 'The first berth stays a container berth'
    if (berth > this.levels.berth) return 'Open this berth first'
    if (this.yards[berth] === industry) return 'It is that already'
    if (this.keels[berth]) return 'A ship of yours is on order here'
    return this.busy[berth] ? 'Wait until the yard is empty' : null
  }

  // Turns a yard over to another use. Its cranes or gangs are sold with it, and their hands wait in the hall
  // for whatever the new yard needs.
  convert(berth: number, industry: Industry): void {
    this.levels.crane -= this.cranes[berth]
    this.cranes[berth] = 0
    this.gangs[berth] = 0
    this.yards[berth] = industry
    if (industry === 'boxes') {
      this.cranes[berth] = 1
      this.levels.crane++
    } else {
      this.gangs[berth] = 1
    }
    for (const line of Object.keys(this.homes)) if (this.homes[line] === berth) delete this.homes[line]
    if (this.first === berth) this.first = null
    delete this.products[berth]
    delete this.keels[berth]
    this.settle()
  }

  // Why a contract cannot be signed yet, or null if it can.
  blocker(id: string): string | null {
    const c = this.contract(id)
    if (this.levels.dredge < CLASSES[c.ship].dredge) return 'Needs dredging'
    if (this.reliability < c.minReliability) return `Needs ${c.minReliability}% reliability`
    return null
  }

  canSign(id: string): boolean {
    return !this.contracts.includes(id) && this.blocker(id) === null
  }

  // What a ship's on-time bonus comes to, given the share of her window she used, and how to describe it.
  reward(bonus: number, used: number): { sum: number; note: string } {
    const pace = paceOf(used)
    const note = [pace ? `${pace.name} ×${pace.pays}` : 'On time', this.streak > 0 ? `${this.streak + 1} in a row` : '']
    const sum = bonusFor(bonus, used, this.streak, this.appeal)
    const ovation = used <= 1 && sum > 0 ? this.ovation : 1
    return ovation > 1 ? { sum: sum * ovation, note: `La Malagueta ×${ovation}` } : { sum, note: note.filter(Boolean).join(' · ') }
  }

  // How much a run of ships on time adds to the next bonus, as a share.
  get run(): number {
    return runShare(this.streak)
  }

  score(onTime: boolean): void {
    this.streak = onTime ? this.streak + 1 : 0
    // Gardens make people think better of the port.
    this.reliability = trustAfter(this.reliability, onTime, JOB.gardens * this.past('gardens'))
    if (onTime) this.stats.onTime++
    else this.stats.late++
  }

  // What a line that runs to the minute takes back for a late ship: a share of the bonus she did not earn.
  fineFor(bonus: number): number {
    return fineOn(bonus, this.def.rules?.fine ?? 0)
  }

  // What a ship leaving does to the port's name, its run and its stamps, in sight or out of it. A late one that is let off leaves all three as
  // they were.
  judge(onTime: boolean, time: number): { pardoned: boolean; permit: boolean } {
    if (!onTime && this.pardon(time)) {
      this.stats.late++
      return { pardoned: true, permit: false }
    }
    this.score(onTime)
    return { pardoned: false, permit: this.stamp(onTime) }
  }

  // A ship found no room and went elsewhere, which counts against the port as a late one does.
  turnAway(): void {
    this.score(false)
    this.stamp(false)
    this.stats.diverted++
  }

  // Moves the wages' clock on. True when they are to be paid.
  payable(seconds: number): boolean {
    this.due.wages += seconds
    if (this.due.wages < PAYDAY) return false
    this.due.wages -= PAYDAY
    return true
  }

  toJSON(): PortSave {
    const { owned, reliability, levels, contracts, stats, yardImports, yardExports, cranes, blocks, streak } = this
    const { homes, first, last, sailings, yards, gangs, products, keels } = this
    const { money, permits, stamps, rate, steady, urgent, city, trade } = this
    return {
      owned, reliability, levels, contracts, stats, yardImports, yardExports, cranes, blocks, streak,
      homes, first, last, sailings, yards, gangs, products, keels,
      money, permits, stamps, rate, steady, urgent, city, trade,
    }
  }

  // What is due is saved as the time it still has to run, for some of it goes by while the game is closed and the game's own clock does not.
  clocks(time: number): Clocks {
    const { due, holdUntil, stormUntil, gateSlowUntil, pardonAt } = this
    const left = (at: number) => Math.max(0, at - time)
    return {
      wages: due.wages, ask: due.ask === null ? null : left(due.ask), rush: left(due.rush), typhoon: due.typhoon === null ? null : left(due.typhoon),
      calm: left(due.calm), hold: left(holdUntil), storm: left(stormUntil), gate: left(gateSlowUntil), pardon: left(pardonAt),
    }
  }

  // Sets the clocks going again after so many seconds away. A strike or a storm goes by in that time as anywhere. The wages wait: what a
  // port makes while the game is closed is reckoned after them.
  resume(clocks: Clocks, time: number, away: number): void {
    // What has gone by is due at no time at all, which some take for "never yet".
    const left = (seconds: number) => (seconds > away ? time + seconds - away : 0)
    const { wages, ask, rush, typhoon, calm, hold, storm, gate, pardon } = clocks
    Object.assign(this.due, { wages, ask: ask === null ? null : left(ask), rush: left(rush), typhoon: typhoon === null || typhoon <= away ? null : left(typhoon), calm: left(calm) })
    this.holdUntil = left(hold)
    this.stormUntil = left(storm)
    this.gateSlowUntil = left(gate)
    this.pardonAt = left(pardon)
  }

  restore(data: Partial<PortSave>): void {
    Object.assign(this.levels, data.levels)
    Object.assign(this.stats, data.stats)
    const kept = [
      'owned', 'reliability', 'yardImports', 'yardExports', 'streak', 'homes', 'first', 'last', 'sailings',
      'products', 'keels', 'money', 'permits', 'stamps', 'rate', 'steady', 'urgent',
    ] as const
    // A ware that is no longer dealt in is dropped.
    const known = (list: WareId[] = []) => list.filter((id) => WARES.some((ware) => ware.id === id))
    if (data.trade) this.trade = { owned: known(data.trade.owned), in: known(data.trade.in), out: known(data.trade.out), clock: data.trade.clock ?? 0 }
    if (data.yards) this.yards = BERTH_X.map((_, berth) => data.yards![berth] ?? 'boxes')
    if (data.gangs) this.gangs = BERTH_X.map((_, berth) => data.gangs![berth] ?? 0)
    for (const key of kept) {
      if (data[key] !== undefined) (this[key] as unknown) = data[key]
    }
    if (data.contracts) this.contracts = data.contracts.filter((id) => this.def.contracts.some((c) => c.id === id))
    if (this.city) {
      if (data.city) this.city = data.city
      else if (data.levels && TOWN.some(({ id }) => data.levels![id])) this.rebuildTown()
    }
    this.levels.stackHeight = Math.min(this.levels.stackHeight, this.maxLevel('stackHeight'))
    if (data.cranes) this.cranes = BERTH_X.map((_, berth) => data.cranes![berth] ?? 0)
    if (data.blocks) this.blocks = data.blocks.filter((block) => this.plots.includes(block))
    this.settle()
  }

  // A town from before this port had designs of its own. The steps themselves stay in the save, unused.
  private rebuildTown(): void {
    this.city = carryOver(this.levels)
    for (const [id, kept] of Object.entries(GONE) as [TownId, number][]) {
      for (let n = kept; n < this.levels[id]; n++) this.refunded += upgradeOf(id).cost(n) * (OPENING[n] ?? 1) * this.size
    }
    this.refunded = Math.round(this.refunded / 10) * 10
    this.money += this.refunded
  }
}

// Moves a save that cannot be read to a place of its own, where nothing is ever written over it, and says whether it is safe there.
function putAside(key: string, text: string): boolean {
  let place = SPOILT_KEY
  for (let n = 2; (localStorage.getItem(place) ?? text) !== text; n++) place = `${SPOILT_KEY}-${n}`
  try {
    localStorage.setItem(place, text)
  } catch (error) {
    console.error('No room to put a save aside', error)
    return false
  }
  if (localStorage.getItem(place) !== text) return false
  localStorage.removeItem(key)
  return true
}

// Throws where something in a save is of another kind than the same thing in a company that has just begun.
function fits(data: unknown, model: unknown, where: string): void {
  if (data === undefined || model === null || model === undefined) return
  const kind = (one: unknown) => (one === null ? 'nothing' : Array.isArray(one) ? 'list' : typeof one)
  if (kind(data) !== kind(model) || (typeof data === 'number' && !Number.isFinite(data))) throw new Error(`${where} is ${kind(data)} and not ${kind(model)}`)
  if (kind(model) !== 'object') return
  for (const [key, value] of Object.entries(model as object)) fits((data as Record<string, unknown>)[key], value, `${where}.${key}`)
}

export class Game {
  // The company's own money: a cut of every port's takings. It founds new ports and buys nothing else.
  company = 0
  // Whether the player has picked the harbour they start from.
  begun = false
  // How far pay deals have pushed wages above the starting rate.
  wageLevel = 1
  quiet = false
  sound = true
  // Showing the whole port rather than the close view.
  wide = false
  // God mode: everything is free. Nothing is short and nothing is spent, so the real balances are
  // untouched when it is switched off. What has to be built first still has to be.
  god = false
  // How many times faster than life the game runs, for testing. Never saved: every session starts at 1.
  speed = 1
  awayNote = ''
  // Why the game cannot be saved, for telling the player. Empty while it can.
  trouble = ''
  private keptAt = 0
  // Seconds played since the company began. The hour of the day, the tide and the weather follow from it. It stands still while the game is closed.
  time = 0
  deciding: Deciding = { next: null, open: null }
  persist = true
  ports = PORTS.map((def) => new Port(def))
  // The player's own ships, the keels ordered so far and the ships launched.
  fleet: Vessel[] = []
  private hulls = 0
  private launched = 0
  // The port on screen.
  active = 0
  private clock = 0

  constructor() {
    this.ports[0].owned = true
  }

  get port(): Port {
    return this.ports[this.active]
  }

  // The cash and permits of the port on screen.
  get money(): number {
    return this.port.money
  }

  set money(sum: number) {
    this.port.money = sum
  }

  get permits(): number {
    return this.port.permits
  }

  set permits(count: number) {
    this.port.permits = count
  }

  // Starts the company at one of the second-tier harbours, with nothing carried over from any other.
  begin(port: Port): boolean {
    if (this.begun || !port.def.start) return false
    this.ports = this.ports.map((other) => (other === port || !other.owned ? other : new Port(other.def)))
    port.owned = true
    this.active = this.ports.indexOf(port)
    this.begun = true
    this.save()
    return true
  }

  get owned(): Port[] {
    return this.ports.filter((port) => port.owned)
  }

  // The ports still on sale, and the first of them.
  get onSale(): Port[] {
    return this.ports.filter((port) => !port.owned)
  }

  get forSale(): Port | null {
    return this.onSale[0] ?? null
  }

  cost(port: Port, id: UpgradeId): number {
    return this.price(port, id).cash
  }

  price(port: Port, id: UpgradeId): Price {
    const upgrade = upgradeOf(id)
    const level = port.levels[id]
    const opening = upgrade.cut ? OPENING[level] ?? 1 : 1
    return {
      cash: priced(upgrade.cost(level) * opening, upgrade.everywhere ? 1 : port.size, port.thrift),
      permits: upgrade.permits(level),
    }
  }

  // How much of a price is still missing. All zeros means it can be paid.
  lacks(price: Price, port: Port): Price {
    if (this.god) return { cash: 0, permits: 0 }
    return {
      cash: Math.max(0, price.cash - port.money),
      permits: Math.max(0, price.permits - port.permits),
    }
  }

  private pay(price: Price, port: Port): boolean {
    if (this.god) return true
    const short = this.lacks(price, port)
    if (short.cash || short.permits) return false
    port.money -= price.cash
    port.permits -= price.permits
    return true
  }

  // `at` picks the berth for a crane or the yard block to open; without it the port chooses.
  canBuy(port: Port, id: UpgradeId, at?: number): boolean {
    const offer = { id, at }
    const short = this.lacks(this.price(port, id), port)
    return port.level(offer) < port.max(offer) && port.needs(offer) === null
      && !short.cash && !short.permits
  }

  buy(port: Port, id: UpgradeId, at?: number): void {
    const offer = { id, at }
    if (port.level(offer) >= port.max(offer) || port.needs(offer) !== null) return
    port.settle()
    if (!this.pay(this.price(port, id), port)) return
    const rank = port.townRank
    port.build(offer)
    port.settle()
    if (port.townRank > rank) port.permits++
    this.save()
  }

  // What the next level of a part of the town costs, at a port whose town has designs of its own.
  levelPrice(port: Port, kind: LevelKind): Price {
    return this.townPrice(port, climb(CITY_PRICES[kind], port.city!.levels[kind] - 1))
  }

  // What a sight costs to build, or once it stands, to restore a stage further.
  sightPrice(port: Port, id: SightId): Price {
    return this.townPrice(port, restoring(SIGHT_PRICES[id], this.sightOf(port, id)?.stage ?? 0))
  }

  catPrice(port: Port, id: string): Price {
    return this.townPrice(port, climb(CAT_PRICES, CATS.indexOf(id)))
  }

  private townPrice(port: Port, sum: number): Price {
    return { cash: priced(sum, port.size, port.thrift), permits: 0 }
  }

  private sightOf(port: Port, id: SightId): Thing | undefined {
    return port.city?.things.find((one) => one.kind === 'sights' && one.style === id)
  }

  canLevel(port: Port, kind: LevelKind): boolean {
    return port.city !== null && port.city.levels[kind] < LEVELS[kind].max && !this.lacks(this.levelPrice(port, kind), port).cash
  }

  canRaise(port: Port, id: SightId): boolean {
    const { waits } = SIGHTS.find((one) => one.id === id)!
    return port.city !== null && (this.sightOf(port, id)?.stage ?? 0) < SIGHT_STAGES && port.townRank >= waits
      && !this.lacks(this.sightPrice(port, id), port).cash
  }

  canAdopt(port: Port, id: string): boolean {
    return port.city !== null && !port.city.things.some((one) => one.kind === 'cats' && one.style === id)
      && !this.lacks(this.catPrice(port, id), port).cash
  }

  // Takes a part of the town up a level. A new name for the town brings a permit. Returns false if it cannot be had.
  level(port: Port, kind: LevelKind): boolean {
    if (!this.canLevel(port, kind) || !this.pay(this.levelPrice(port, kind), port)) return false
    const rank = port.townRank
    port.city!.levels[kind]++
    if (port.townRank > rank) port.permits++
    this.save()
    return true
  }

  // Builds a sight, or restores it a stage further.
  raise(port: Port, id: SightId): boolean {
    if (!this.canRaise(port, id) || !this.pay(this.sightPrice(port, id), port)) return false
    const old = this.sightOf(port, id)
    if (old) old.stage++
    else port.city!.things.push(thing('sights', SIGHTS.findIndex((one) => one.id === id), id))
    this.save()
    return true
  }

  // Gives a stray a home. The cats take their spots in the order they came.
  adopt(port: Port, id: string): boolean {
    if (!this.canAdopt(port, id) || !this.pay(this.catPrice(port, id), port)) return false
    const { things } = port.city!
    things.push(thing('cats', things.filter(({ kind }) => kind === 'cats').length, id))
    this.save()
    return true
  }

  // What the company pays to found a port: more for a bigger harbour, and more the more ports it has.
  portPrice(port: Port): number {
    return founding(this.owned.length, port.size)
  }

  canExpand(port: Port): boolean {
    return !port.owned && (this.god || this.company >= this.portPrice(port))
  }

  // Founds a port that is on sale: the first, unless one is named. Returns it, or null if the company is short.
  expand(port: Port | null = this.forSale): Port | null {
    if (!port || !this.canExpand(port)) return null
    if (!this.god) this.company -= this.portPrice(port)
    port.owned = true
    port.permits += FOUNDING_PERMITS
    this.save()
    return port
  }

  // Wages a minute at a port: one worker to a machine, at the pay deals so far and what that harbour's hands hold out for.
  payroll(port: Port): number {
    return wagesFor(port.machines, this.wageLevel, port.def.rules?.wages ?? 1)
  }

  // What it costs to open the next stretch of quay as a yard, or to turn an open one over to another use.
  // The first follows the price of a container berth on the same site.
  private berthPrice(step: number): number {
    return climb(QUAY_PRICES.berth, step)
  }

  foundPrice(port: Port, industry: Works): Price {
    return {
      cash: priced(this.berthPrice(port.levels.berth) * WORKS[industry].price, 1, port.thrift),
      permits: upgradeOf('berth').permits(port.levels.berth) + WORKS[industry].permits,
    }
  }

  licencePrice(port: Port, ware: Ware): Price {
    return { cash: priced(ware.licence, port.size, port.thrift), permits: 0 }
  }

  // Buys the licence for a ware, for good. It is taken in and sent out at once if there is room for one more.
  license(port: Port, id: WareId): boolean {
    const ware = wareOf(id)
    if (port.trade.owned.includes(id) || port.wareNeeds(ware) || !this.pay(this.licencePrice(port, ware), port)) return false
    port.trade.owned.push(id)
    for (const way of ['in', 'out'] as const) if (port.trade[way].length < WARES_AT_ONCE) port.deal(id, way)
    this.save()
    return true
  }

  canFound(port: Port, industry: Works): boolean {
    const short = this.lacks(this.foundPrice(port, industry), port)
    return port.levels.berth < BERTH_X.length - 1 && !short.cash && !short.permits
  }

  found(port: Port, industry: Works): boolean {
    if (port.levels.berth >= BERTH_X.length - 1) return false
    port.settle()
    if (!this.pay(this.foundPrice(port, industry), port)) return false
    port.found(industry)
    port.settle()
    this.save()
    return true
  }

  convertPrice(port: Port, berth: number, industry: Industry): Price {
    const share = industry === 'boxes' ? port.size : WORKS[industry].price
    return { cash: priced(converting(this.berthPrice(berth - 1), share), 1, port.thrift), permits: 0 }
  }

  convert(port: Port, berth: number, industry: Industry): boolean {
    if (port.convertBlocker(berth, industry) !== null || !this.pay(this.convertPrice(port, berth, industry), port)) return false
    port.convert(berth, industry)
    this.save()
    return true
  }

  // A name for the next ship off the slips, for a player who gives none.
  get nextName(): string {
    return SHIP_NAMES[this.hulls % SHIP_NAMES.length]
  }

  shipPrice(design: Design): Price {
    return { cash: shipPrice(design.size, design.engine, design.fit), permits: 0 }
  }

  // Seconds of one gang's work in a ship of this design.
  shipWork(design: Design): number {
    return Math.round((HOLDS[design.size]?.work ?? 0) * FITS[design.fit].price)
  }

  // Why a ship cannot be ordered at a yard, or null when she can.
  orderBlocker(port: Port, berth: number, design: Design): string | null {
    if (port.worksAt(berth) !== 'shipyard') return 'Needs a shipyard'
    if (port.keels[berth]) return 'One is on order here already'
    if (!HOLDS[design.size]) return 'Too big for the slip'
    if (port.levels.dredge < CLASSES[design.size].dredge) return 'Dredge first: she could not leave the port'
    return null
  }

  // Orders a ship of the player's own at a shipyard. She is paid for now and laid down when the slip is clear.
  order(port: Port, berth: number, design: Design): boolean {
    if (this.orderBlocker(port, berth, design) !== null || !this.pay(this.shipPrice(design), port)) return false
    const name = design.name.toUpperCase().replace(/[^A-Z0-9 '-]/g, '').trim().slice(0, 14) || this.nextName
    port.keels[berth] = { design: { ...design, name }, done: 0 }
    this.hulls++
    this.save()
    return true
  }

  // A ship comes off the slip and joins the fleet. Her first voyage is overseas and back to the port that built her.
  commission(port: Port, design: Design): Vessel {
    const vessel: Vessel = {
      ...design, name: design.name || SHIP_NAMES[this.launched % SHIP_NAMES.length],
      id: ++this.launched, home: port.def.id, away: null, at: port.def.id, due: 0,
      aboard: this.capacity(design), handled: 0, calling: false, voyages: 0, earned: 0,
    }
    vessel.due = this.time + this.seaTime(vessel)
    this.fleet.push(vessel)
    this.save()
    return vessel
  }

  capacity(vessel: Design): number {
    return Math.round((HOLDS[vessel.size]?.boxes ?? 0) * FITS[vessel.fit].boxes)
  }

  private portOf(id: string): Port {
    return this.ports.find((port) => port.def.id === id)!
  }

  // Seconds at sea each way on a ship's trade, at the standard speed.
  private leg(vessel: Vessel): number {
    return vessel.away === null ? OVERSEAS : passage(this.portOf(vessel.home).def, this.portOf(vessel.away).def)
  }

  // How long she is gone after leaving a port: to her other port, or overseas and back.
  seaTime(vessel: Vessel): number {
    return (this.leg(vessel) * (vessel.away === null ? 2 : 1)) / ENGINES[vessel.engine].pace
  }

  // What she earns for each box landed or taken on at a port.
  freight(vessel: Vessel, port: Port): number {
    return freightFor(port.fee, vessel.fit, this.leg(vessel))
  }

  // The call one of the player's own ships makes at a port: what is still to be landed, and then her hold filled again.
  hail(vessel: Vessel, port: Port): Call {
    const hold = this.capacity(vessel)
    const handled = Math.round(vessel.handled)
    const unload = Math.max(0, vessel.aboard - handled)
    const load = Math.max(0, hold - Math.max(0, handled - vessel.aboard))
    return {
      name: vessel.name, ship: vessel.size, hull: vessel.hull, unload, load, fee: this.freight(vessel, port), bonus: 0,
      window: windowFor(unload + load, CARGO[vessel.fit].heft), arrivedAt: this.time, contract: null, cargo: vessel.fit, own: vessel.id,
    }
  }

  // Sends one of the player's own ships off again with what she has taken on, and has the voyage paid for. Returns what it cost.
  putToSea(vessel: Vessel, port: Port, loaded: number): number {
    const cost = this.voyageCost(vessel)
    this.earn(-cost, port)
    vessel.earned -= cost
    vessel.voyages++
    // Overseas she fills up again for the way back; between two of the player's ports she lands what she took on.
    vessel.aboard = vessel.away === null ? this.capacity(vessel) : loaded
    vessel.at = vessel.away !== null && port.def.id === vessel.home ? vessel.away : vessel.home
    vessel.due = this.time + this.seaTime(vessel)
    vessel.handled = 0
    vessel.calling = false
    return cost
  }

  // What it costs to send her to sea: crew for the days away, and fuel for the miles.
  voyageCost(vessel: Vessel): number {
    return voyage(vessel.size, vessel.engine, this.leg(vessel), vessel.away === null ? 2 : 1)
  }

  // Why a ship cannot trade between two places, or null when she can.
  tradeBlocker(vessel: Vessel, home: string, away: string | null): string | null {
    for (const id of [home, away]) {
      if (id === null) continue
      const port = this.ports.find((p) => p.def.id === id)
      if (!port?.owned) return 'Not a port of yours'
      if (port.levels.dredge < CLASSES[vessel.size].dredge) return `${port.def.name} is too shallow for her`
    }
    return home === away ? 'She needs somewhere to go' : null
  }

  // Puts a ship on another trade. At sea, she makes for whichever end of it is hers to make for.
  setTrade(id: number, home: string, away: string | null): boolean {
    const vessel = this.fleet.find((v) => v.id === id)
    if (!vessel || this.tradeBlocker(vessel, home, away) !== null) return false
    vessel.home = home
    vessel.away = away
    if (!vessel.calling && vessel.at !== home && vessel.at !== away) {
      vessel.at = home
      vessel.handled = 0
    }
    this.save()
    return true
  }

  // Sells a ship that is at sea. Returns what she fetched, or null if she is in port.
  sell(id: number): number | null {
    const vessel = this.fleet.find((v) => v.id === id)
    if (!vessel || vessel.calling) return null
    const sum = resale(this.shipPrice(vessel).cash)
    this.fleet = this.fleet.filter((v) => v !== vessel)
    this.portOf(vessel.home).money += sum
    this.save()
    return sum
  }

  // What a shipyard lays down next.
  setProduct(port: Port, berth: number, product: number): void {
    port.products[berth] = product
    this.save()
  }

  // Asks for more or fewer of a line's ships.
  setSailings(port: Port, line: string, level: number): void {
    if (!SAILINGS[level]) return
    port.sailings[line] = level
    this.save()
  }

  // Payday: a minute's wages leave the purse. Returns the amount.
  payWages(port: Port): number {
    const amount = this.payroll(port)
    port.money -= amount
    port.stats.wages += amount
    return amount
  }

  // Pays the wages, and takes in what a yard is paid for being kept ready, as long as the port can be relied on. Says how much.
  payday(port: Port): { wages: number; retainers: { berth: number; amount: number }[] } {
    const wages = this.payWages(port)
    const retainers = this.retainers(port)
    for (const { amount } of retainers) this.earn(amount, port)
    return { wages, retainers }
  }

  // What each yard is paid at a payday only for standing ready, while the port is well thought of.
  retainers(port: Port): { berth: number; amount: number }[] {
    return port.works.map((berth) => ({ berth, amount: WORKS[port.yards[berth] as Works].retainer }))
      .filter(({ amount }) => amount && port.reliability >= RETAINER_FLOOR)
  }

  // Money taken in at a port. The company has its cut of it; a cost (a fine, a voyage) falls on the port alone.
  earn(amount: number, port: Port): void {
    const share = companyCut(amount)
    this.company += share
    port.money += amount - share
    port.stats.earned += amount
    port.stats.share += share
  }

  // Money that has to be paid at a port and buys nothing that was priced: repairs, a donation, an inspection. It is no part of what the port
  // makes, so it is not taken for a slower pace. It is owed whatever is in the purse, and in god mode too.
  spend(amount: number, port: Port): void {
    port.money -= amount
  }

  // Puts up the stake for a rush job. Returns false if the port has not the cash for it. God mode stakes nothing,
  // so nothing comes back.
  wager(port: Port, call: Call): boolean {
    const terms = call.urgent!
    if (!this.pay({ cash: terms.stake, permits: 0 }, port)) return false
    port.urgent = { ...call, urgent: { ...terms, stake: this.god ? 0 : terms.stake } }
    this.save()
    return true
  }

  // A rush job is over. The stake comes back with the pay on top, or is lost. Returns what was won or lost.
  settleUp(port: Port, call: Call, onTime: boolean): number {
    const { pay, stake } = call.urgent!
    const sum = onTime ? pay : -stake
    port.money += stake
    this.earn(sum, port)
    port.regauge()
    port.urgent = null
    if (onTime) port.stats.best = Math.max(port.stats.best, pay)
    this.save()
    return sum
  }

  // Keeps a line's ships for one berth, or with null lets them take any.
  setHome(port: Port, line: string, berth: number | null): void {
    if (berth === null) delete port.homes[line]
    else port.homes[line] = berth
    this.save()
  }

  // Gives one berth's cranes the first call on idle tractors, or with null shares them out evenly.
  setFirst(port: Port, berth: number | null): void {
    port.first = berth
    this.save()
  }

  get movePrice(): Price {
    return { cash: CRANE_MOVE, permits: 0 }
  }

  // Sends a crane from one berth to the next along the quay. Returns false when it cannot go or be paid for.
  moveCrane(port: Port, from: number, to: number): boolean {
    if (port.moveBlocker(from, to) !== null || !this.pay(this.movePrice, port)) return false
    port.cranes[from]--
    port.cranes[to]++
    this.save()
    return true
  }

  sign(port: Port, id: string): void {
    if (port.canSign(id)) port.contracts.push(id)
    this.save()
  }

  cancel(port: Port, id: string): void {
    port.contracts = port.contracts.filter((c) => c !== id)
    delete port.homes[id]
    delete port.sailings[id]
    this.save()
  }

  // Advances the clock. Returns true every ten seconds, when it is time to save.
  tick(dt: number): boolean {
    this.time += dt
    this.clock += dt
    if (this.clock < SAVE_EVERY) return false
    for (const port of this.owned) port.gauge(this.clock)
    this.clock = 0
    return true
  }

  save(): void {
    if (!this.persist) return
    const { company, begun, wageLevel, quiet, sound, wide, god, active, hulls, launched, time } = this
    const ports = Object.fromEntries(this.ports.map((port) => [port.def.id, { ...port.toJSON(), clocks: port.clocks(time) }]))
    // What is due is kept as the time it still has to run.
    const fleet = this.fleet.map((vessel) => ({ ...vessel, due: Math.max(0, vessel.due - time) }))
    const { next, open } = this.deciding
    const deciding: Deciding = { next: next === null ? null : Math.max(0, next - time), open: open && { ...open, until: Math.max(0, open.until - time) } }
    const wrong: string[] = []
    const text = JSON.stringify({
      company, begun, wageLevel, quiet, sound, wide, god, active, ports, fleet, hulls, launched, time, deciding, savedAt: Date.now(), chance: chance(),
    }, (key, value: unknown) => {
      if (typeof value === 'number' && !Number.isFinite(value)) wrong.push(key)
      return value
    })
    // A number that is none is written as nothing, and what the player had would be gone from the save as well. The last good one stays.
    if (wrong.length) return this.unsaved(`${wrong.join()} is no number`)
    try {
      localStorage.setItem(SAVE_KEY, text)
      if (Date.now() - this.keptAt > KEEP_EVERY) this.keep(text)
    } catch (error) {
      this.unsaved(error)
    }
  }

  private unsaved(why: unknown): void {
    if (!this.trouble) console.error('The game could not be saved', why)
    this.trouble = 'The game cannot be saved just now. Your last good save is safe: to go on from it, close the game and open it again.'
  }

  // Keeps a save that is known to be good beside the one that is written over every few seconds.
  private keep(text: string): void {
    this.keptAt = Date.now()
    try {
      localStorage.setItem(GOOD_KEY, text)
    } catch (error) {
      console.warn('No room for a second copy of the save', error)
    }
  }

  // The ports keep trading while the game is closed or the computer sleeps, each for itself: half their recent pace
  // (more where the town has homes), for up to eight hours. `seconds` is how long it has been. Says what came of it in `awayNote`, which is left
  // empty when nothing did.
  absence(seconds: number): void {
    this.awayNote = ''
    const away = paidAway(seconds)
    if (!(away >= 120)) return
    let sum = 0
    for (const port of this.owned) {
      const cleared = madeAway(port.steady, away, port.unwatched)
      this.earn(cleared, port)
      port.regauge()
      sum += cleared
    }
    if (!sum) return
    const span = away >= 3600 ? `${Math.round(away / 360) / 10} h` : `${Math.round(away / 60)} min`
    this.awayNote = `While you were away for ${span} your ports earned $${sum.toLocaleString()}.`
  }

  // Opens the last save. One that cannot be read is put aside whole, and the last one known to be good takes its place. What could not be put
  // aside stays where it is, and then nothing is saved over it.
  static load(): Game {
    let lost = 0
    let safe = true
    for (const key of [SAVE_KEY, OLD_SAVE_KEY, GOOD_KEY]) {
      const text = localStorage.getItem(key)
      if (text === null) continue
      try {
        const game = Game.read(text, key === OLD_SAVE_KEY)
        if (key !== GOOD_KEY && !lost) game.keep(text)
        if (lost) game.awayNote = `Your last save could not be read. The one before it is back, and the other has been put aside.${game.awayNote}`
        game.persist = safe
        if (!safe) game.trouble = UNSAFE
        return game
      } catch (error) {
        console.error(`The saved game in ${key} could not be read`, error)
        lost++
        safe = putAside(key, text) && safe
      }
    }
    // Whatever went wrong, the game begins anew rather than with half of what was there.
    const anew = new Game()
    anew.persist = safe
    if (lost) anew.awayNote = 'Your saved game could not be read. It has been put aside, and nothing in it is lost.'
    if (!safe) anew.trouble = UNSAFE
    return anew
  }

  // The game that is written in a save. Throws at anything that cannot be right.
  private static read(text: string, first: boolean): Game {
    const game = new Game()
    const data = JSON.parse(text)
    // A number that has become nothing, or a list that is none, would do its harm later and be saved over what was good.
    fits(data, { company: 0, wageLevel: 1, time: 0, ...(first ? game.port.toJSON() : { ports: {} }) }, 'save')
    if (!first && !data.ports) throw new Error('a save without ports')
    for (const port of game.ports) if (data.ports?.[port.def.id]) fits(data.ports[port.def.id], port.toJSON(), port.def.id)
    for (const key of ['company', 'wageLevel', 'quiet', 'sound', 'wide', 'god', 'hulls', 'launched', 'time'] as const) {
      if (data[key] !== undefined) (game[key] as unknown) = data[key]
    }
    if (data.chance !== undefined) reseed(data.chance)
    const { deciding } = data as { deciding?: Deciding }
    if (deciding) {
      game.deciding = {
        next: deciding.next === null ? null : game.time + deciding.next,
        open: deciding.open && { ...deciding.open, until: game.time + deciding.open.until },
      }
    }
    // A ship that was in port when the game was closed comes in again for what is left to do.
    game.fleet = ((data.fleet ?? []) as Vessel[]).map((vessel) => ({ ...vessel, due: game.time + vessel.due, handled: vessel.handled ?? 0, calling: false }))
    // Wages were once a cut taken out of every box's fee.
    if (data.wage) game.wageLevel = 1 / data.wage
    // A save from before there were several ports holds the first port's state at the top level.
    if (first) game.ports[0].restore(data)
    else for (const port of game.ports) port.restore(data.ports[port.def.id] ?? {})
    if (!game.owned.length) game.ports[0].owned = true
    game.active = game.ports[data.active]?.owned ? data.active : game.ports.indexOf(game.owned[0])
    // A save from before the player could choose where to start began long ago.
    game.begun = data.begun ?? true
    // The ports once shared one purse and one council: what was in them goes to the port on screen.
    for (const key of ['money', 'permits', 'stamps', 'rate'] as const) {
      if (data[key] !== undefined) game.port[key] = data[key]
    }
    // A save from before there was `Port.steady` knows only what came in last, and one great bonus just before closing is not a pace that goes on
    // for hours. So the first time it is held to the fees of a full quay, as time away then was.
    for (const port of game.owned) {
      if (data.ports?.[port.def.id]?.steady === undefined) port.steady = Math.min(port.rate, (FULL_QUAY * port.fee * port.worth * port.appeal) / 60)
    }
    const away = data.savedAt ? Math.max(0, (Date.now() - data.savedAt) / 1000) : 0
    for (const port of game.owned) {
      const clocks = data.ports?.[port.def.id]?.clocks as Clocks | undefined
      if (clocks) port.resume(clocks, game.time, away)
    }
    if (data.savedAt) game.absence(away)
    for (const { def, refunded } of game.owned) {
      if (refunded) game.awayNote += ` ${def.name} has a new town. $${refunded.toLocaleString()} came back for what is gone.`
    }
    return game
  }

  static reset(): void {
    localStorage.removeItem(SAVE_KEY)
    localStorage.removeItem(OLD_SAVE_KEY)
    localStorage.removeItem(GOOD_KEY)
  }
}
