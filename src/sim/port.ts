// One step of one port: numbers in, numbers out. 168 steps are an hour for a port whose ships are big, and money is in thousands of dollars. The part of a port that
// everything is measured in is the point: `need` in `GOODS` says how many points of each part a ship takes. `docs/planner/model.js` is the mockup this was
// taken from, and `test/port.test.ts` holds it to the same cent.
import { GOODS } from './balance/goods'
import { CARE, CUSTOMS, NEEDED, PACKERS, PARTS, QUAY, ROADS, ROOM, TUGS, nils, ones } from './balance/parts'
import { SHIPS } from './balance/ships'
import type { Place } from './balance/world'
import { shown, turned } from './random'

export const HOUR = 168
const N = GOODS.length, H = PARTS.length, K = SHIPS.length

export const RULES = {
  slack: [1.2, 1.32, 1.19, 1.19, 1.19, 1.1, 1.1, 1.1, 1.1, 1.1, 1.13, 1.13], // How much more each part can really do than its points say, so that ships need not come like clockwork.
  berth: 3, berths: 4, // Points of quay for one berth, and the most berths there are ground for.
  due: 36, more: 1.2, // A ship is on time if she is gone after so many steps and so many times her work.
  book: 36, turn: 6, // Ships are booked so far ahead, and a new plan's first ships come so much later.
  half: 1.2, // How far goods for ships to come may fill the ground that goods from ships need.
  full: 100, lose: 10, most: 2, // Reliability: the most there is, what a ship that is not perfect takes off, and what a ship pays at the most.
  bad: 0.05, // Lose more than this share of a load and the ship was not perfect.
  lump: 0.6, door: 0.6, office: 1.08, burst: 0.35, desk: 30, ahead: 1.3, tugs: 1.2, // How lumpy ships are, one by one: see where each is used.
  team: 0.1, // Points work together: each makes all the others of its part this much better.
}
// What so many points of one part can do.
export const can = (points: number): number => points * (1 + RULES.team * (points - 1))

export interface News {
  in: number[] // Prices, good by good.
  out: number[]
  deep: number[] // Buyers for a good, so how slowly its price falls.
  need: number[] // How much more of a part each ship takes.
  big: number[] // How much more a kind of ship carries.
  gas: number
  run: number // How much a perfect ship counts.
}
export const CALM: News = { in: ones(N), out: ones(N), deep: ones(N), need: ones(H), big: ones(K), gas: 1, run: 1 }

// One fleet: what its ships bring in, what they take out (-1: nothing), and how many come an hour. There may be several of one kind of ship.
export type Line = [comesIn: number, goesOut: number, ships: number]
export interface Plan { points: number[], lines: Line[] }

export type Fate = 'perfect' | 'late' | 'spoilt' | 'gone'
export interface Call {
  id: number, kind: number, in: number, out: number
  quayIn: number, quayOut: number // Quay work for a full load each way.
  big: number // What she carries, as a share of a load.
  at: number // When she comes.
  no: number // The part that had no hands for her when she was booked, or -1.
  due: number
  left: number, load: number, send: number // Still to come off, still to go on, and still to be brought to the port for her.
  pays: number, sells: number, gas: number
  since?: number // When she came alongside.
  why?: number // What keeps her waiting.
  foul?: number // The good she lost too much of.
}
// All that ever went on, only ever counted up: take two of them to know what went on between (`since`).
export interface Log {
  steps: number, calls: number, late: number, gone: number, perfect: number
  lost: number[] // Loads that spoiled, were stolen, burned or broke, good by good.
  turned: number[] // Ships turned away, by the part that was too small.
  short: number[] // Steps each part could not keep up.
  use: number[] // Points of work each part did, all steps together.
  landed: number[], sent: number[], came: number[], left: number[], in: number[], out: number[]
}
export interface PortState {
  t: number
  dice: number
  cash: number // All that was ever made here.
  plan: Plan
  half: number[], active: number[] // Worked out as a plan begins.
  next: number[] // When the next ship of each fleet is due to be booked, in the order of the plan (-1: not known yet).
  tokens: number[]
  sheet: Call[], queue: Call[], berth: Call[] // On her way, waiting offshore, alongside.
  along: number[] // How long each kind has lately lain alongside.
  tug: number // Points of tugs ready to go.
  wait: number[], free: number[], ready: number[] // Goods here: with customs, to be fetched, and for a ship to take out.
  bad: number[] // Loads lost that no ship has yet been docked for.
  day: number[], slow: number[]
  run: number // Reliability.
  stamps: number
  id: number
  turn: { id: number, by: number, points: number[] } | null // While ships booked under the last plan are still to come.
  meter: number[] // How full each part has lately been, as a share of all it can do.
  log: Log
}

export const newLog = (): Log => ({
  steps: 0, calls: 0, late: 0, gone: 0, perfect: 0, lost: nils(N), turned: nils(H), short: nils(H), use: nils(H),
  landed: nils(N), sent: nils(N), came: nils(N), left: nils(N), in: nils(N), out: nils(N),
})
export function since(now: Log, was: Log): Log {
  const less = (key: keyof Log) => {
    const [a, b] = [now[key], was[key]]
    return typeof a === 'number' ? a - (b as number) : a.map((value, k) => value - (b as number[])[k])
  }
  return Object.fromEntries((Object.keys(now) as (keyof Log)[]).map((key) => [key, less(key)])) as unknown as Log
}
export const newPort = (seed: number): PortState => ({
  t: 0, dice: seed >>> 0, cash: 0, plan: { points: nils(H), lines: [] }, half: ones(H), active: [], next: [], tokens: Array<number>(H).fill(1e9),
  sheet: [], queue: [], berth: [], along: nils(K), tug: 0, wait: nils(N), free: nils(N), ready: nils(N), bad: nils(N), day: nils(H), slow: nils(H),
  run: 0, stamps: 0, id: 0, turn: null, meter: nils(H), log: newLog(),
})

// The port's own dice, so that a saved port throws on where it stood.
function roll(state: { dice: number }): number {
  state.dice = turned(state.dice)
  return shown(state.dice)
}

export const kindOf = ([comesIn, goesOut]: readonly number[]): number => GOODS[comesIn >= 0 ? comesIn : goesOut].ship
export const loadOf = (place: Place, news: News, kind: number): number => place.big[kind] * news.big[kind]
export const gasOf = (place: Place, news: News, kind: number): number => SHIPS[kind].gas * place.gas * news.gas
// What one load brings when so many ships an hour carry it.
export const pays = (place: Place, news: News, way: 0 | 1, good: number, ships: number): number =>
  GOODS[good].price * (way ? place.sells : place.buys)[good] * (way ? news.out : news.in)[good] * (1 - place.tax)
  / (1 + (ships * loadOf(place, news, GOODS[good].ship)) / (GOODS[good].depth * news.deep[good]))
// Ships an hour that carry a good one way, whichever fleets they belong to. Its price falls with all of them.
export const trade = (lines: Line[], way: 0 | 1, good: number): number => lines.reduce((sum, line) => sum + (line[way] === good ? line[2] : 0), 0)
// Points of a part that one ship an hour takes, before what is odd about this place and these days.
export const takes = (kind: number, comesIn: number, goesOut: number, big: number, part: number): number => part === TUGS ? SHIPS[kind].tug
  : big * ((comesIn >= 0 && part !== PACKERS ? GOODS[comesIn].need[part] : 0) + (goesOut >= 0 && part !== CUSTOMS ? GOODS[goesOut].need[part] : 0))
// What every ship's pay is multiplied by: 1 to 2 as reliability goes from 0 to 100.
export const multiplier = (state: PortState): number => 1 + (RULES.most - 1) * Math.min(1, state.run / RULES.full)

function miss(state: PortState): void {
  state.run = Math.max(0, Math.min(state.run, RULES.full) - RULES.lose)
  state.stamps = Math.max(0, state.stamps - RULES.lose)
}

// Takes up a plan. If goods changed or a part has fewer points, `old` are the points the port keeps until the last ship booked under the old plan has gone.
export function adopt(state: PortState, plan: Plan, old?: number[]): void {
  if (old) {
    // Nothing booked since the last change: the player is still at it, and a ship already due under the new plan stays due.
    const fresh = state.turn && state.turn.id === state.id
    state.turn = { id: state.id, by: state.t + RULES.book + 48, points: state.turn ? state.turn.points.map((points, part) => Math.max(points, old[part])) : old.slice() }
    if (!fresh) state.next = []
  }
  // Each fleet that stays keeps its turn, and one that takes over from another of its kind takes that one's.
  const was = state.plan.lines.map((line, k) => ({ line, next: state.next[k] ?? -1 })), turns = plan.lines.map(() => -1)
  for (const same of [(a: Line, b: Line) => a[0] === b[0] && a[1] === b[1], (a: Line, b: Line) => kindOf(a) === kindOf(b)]) plan.lines.forEach((line, k) => {
    const found = turns[k] < 0 ? was.findIndex((one) => same(one.line, line)) : -1
    if (found >= 0) turns[k] = was.splice(found, 1)[0].next
  })
  state.plan = plan
  state.next = turns
  state.half = PARTS.map((_, part) => {
    let on = 0, off = 0
    for (const [comesIn, goesOut, ships] of plan.lines) {
      if (comesIn >= 0) off += ships * GOODS[comesIn].need[part]
      if (goesOut >= 0) on += ships * GOODS[goesOut].need[part]
    }
    return off + on ? Math.max(0.12, Math.min(1, on / (off + on) * RULES.half)) : 1
  })
  state.active = GOODS.map((_, good) => good).filter((good) => plan.lines.some((line) => line[2] > 0 && (line[0] === good || line[1] === good))
    || state.wait[good] + state.free[good] + state.ready[good] > 1e-9
    || [state.sheet, state.queue, state.berth].some((ships) => ships.some((ship) => ship.in === good || ship.out === good)))
}
// Whether the last ship of the old plan has just gone. Goods the new plan does not land are sent off, for the room that held them may be gone.
function settle(state: PortState): void {
  if (!state.turn) return
  if (state.t < state.turn.by) for (const ships of [state.sheet, state.queue, state.berth]) for (const ship of ships) if (ship.id <= state.turn.id) return
  for (let good = 0; good < N; good++) {
    if (state.plan.lines.some((line) => line[0] === good && line[2] > 0)) continue
    state.log.left[good] += state.wait[good] + state.free[good]
    state.wait[good] = state.free[good] = 0
  }
  state.turn = null
}
// A new port opens with its tugs ready, each line's first ship close by and her goods on the quay, or there would be nothing to see for half an hour.
export function welcome(state: PortState, place: Place): void {
  state.tug = 1
  state.plan.lines.forEach((line, k) => {
    state.next[k] = state.t + 2 + 4 * k
    if (line[1] >= 0) state.ready[line[1]] += place.big[kindOf(line)]
  })
}
// Ships have grown to `times` what they were. Loads are counted in ships, so every load on the ground and at sea counts for less, and none is made or lost.
export function regrow(state: PortState, times: number): void {
  for (const goods of [state.wait, state.free, state.ready, state.bad]) goods.forEach((load, good) => { goods[good] = load / times })
  for (const ships of [state.sheet, state.queue, state.berth]) for (const ship of ships) for (const key of ['big', 'left', 'load', 'send', 'pays', 'sells', 'gas'] as const) ship[key] /= times
}

// Ships are booked ahead. One the port has no hands for is told so, and is turned away when she comes.
function book(state: PortState, place: Place, news: News, points: number[]): void {
  for (const part of NEEDED) {
    const work = can(points[part]) * RULES.office / (place.need[part] * news.need[part])
    state.tokens[part] = Math.min(state.tokens[part] + work / HOUR, work * RULES.burst + 0.3)
  }
  // Kind by kind, as in the mockup.
  const { lines } = state.plan, kinds = lines.map(kindOf)
  for (const fleet of lines.map((_, k) => k).sort((a, b) => kinds[a] - kinds[b])) {
    const [comesIn, goesOut, ships] = lines[fleet], kind = kinds[fleet]
    if (ships <= 0) {
      state.next[fleet] = -1
      continue
    }
    const gap = HOUR / ships, big = loadOf(place, news, kind)
    if (state.next[fleet] < 0) state.next[fleet] = state.t + RULES.book + (state.turn ? RULES.turn : 0) + roll(state) * gap
    while (state.next[fleet] <= state.t + RULES.book) {
      const at = state.next[fleet] + (roll(state) - 0.5) * 0.7 * Math.min(gap, 40)
      const quayIn = comesIn >= 0 ? GOODS[comesIn].need[QUAY] : 0, quayOut = goesOut >= 0 ? GOODS[goesOut].need[QUAY] : 0
      let no = -1, worst = 0
      for (const part of NEEDED) {
        const work = takes(kind, comesIn, goesOut, big, part)
        if (work > 0 && state.tokens[part] < work && (work - state.tokens[part]) / work > worst) {
          no = part
          worst = (work - state.tokens[part]) / work
        }
      }
      if (no < 0) for (const part of NEEDED) state.tokens[part] -= takes(kind, comesIn, goesOut, big, part)
      state.sheet.push({
        id: ++state.id, kind, in: comesIn, out: goesOut, quayIn, quayOut, big, at, no,
        due: RULES.due + RULES.more * (quayIn + quayOut) * big * Math.max(1, place.need[QUAY] * news.need[QUAY]) * HOUR / RULES.berth / RULES.slack[QUAY],
        left: comesIn >= 0 ? big : 0, load: goesOut >= 0 ? big : 0, send: goesOut >= 0 ? big : 0,
        pays: comesIn >= 0 ? big * pays(place, news, 0, comesIn, trade(lines, 0, comesIn)) : 0, sells: goesOut >= 0 ? big * pays(place, news, 1, goesOut, trade(lines, 1, goesOut)) : 0,
        gas: gasOf(place, news, kind),
      })
      state.next[fleet] += gap
    }
  }
}

// Told of each ship as she goes: how it went, what she paid, and the part that failed her if one did.
export type Watch = (ship: Call, fate: Fate, paid: number, part: number) => void
export const berthsOf = (points: number): number => Math.min(RULES.berths, Math.max(2, Math.round(can(points) / RULES.berth)))

// The points at work just now. While the last ships of the old plan are here the port has those of both.
export const hands = ({ plan, turn }: PortState): number[] => turn ? plan.points.map((own, part) => Math.max(own, turn.points[part])) : plan.points

export function step(state: PortState, place: Place, news: News, watch?: Watch): void {
  const { log, t, active } = state, was = log.use.slice()
  const points = hands(state)
  // What each part can do. One lump more where goods lie, for they come by the shipload.
  const cap = points.map((own, part) => (own > 0 ? can(own) + (part > QUAY && part < CUSTOMS ? RULES.lump : 0) : 0) / (place.need[part] * news.need[part]) * RULES.slack[part])
  book(state, place, news, points)
  const berths = berthsOf(points[QUAY]), rate = cap[QUAY] / HOUR / berths // Quay work in one step at one berth.
  const tugs = cap[TUGS] * RULES.tugs / 6 + 0.2
  state.tug = Math.min(state.tug + cap[TUGS] / HOUR, tugs)
  const away = (ship: Call, part: number) => {
    log.gone++
    log.calls++
    log.late++
    miss(state)
    log.turned[part]++
    watch?.(ship, 'gone', 0, part)
  }
  for (let k = state.sheet.length - 1; k >= 0; k--) {
    const ship = state.sheet[k]
    if (ship.at > t) continue
    state.sheet.splice(k, 1)
    if (ship.no < 0) state.queue.push(ship)
    else away(ship, ship.no)
  }
  if (state.queue.length > 1) state.queue.sort((a, b) => a.at - b.at)

  // What lies here, in points of each part; `kept` is the part of it that waits for a ship to take it out.
  const use = nils(H), kept = nils(H)
  for (const good of active) {
    const here = state.wait[good] + state.free[good] + state.ready[good]
    if (here <= 0) continue
    const { need, stay } = GOODS[good], k = HOUR / stay
    for (let part = 2; part < CUSTOMS; part++) use[part] += (part === PACKERS ? state.ready[good] : here) * need[part] * k
    for (const part of ROOM) kept[part] += state.ready[good] * need[part] * k
  }
  // So much of a good as there is room for.
  const fits = (good: number, load: number, forShip = false): number => {
    const { need, stay } = GOODS[good], k = HOUR / stay
    for (const part of ROOM) {
      if (!need[part]) continue
      const room = (forShip ? Math.min(cap[part] - use[part], cap[part] * state.half[part] - kept[part]) : cap[part] - use[part]) / (need[part] * k)
      if (room < load) load = Math.max(0, room)
    }
    return load
  }
  const papers = () => {
    let work = 0
    for (const good of active) if (state.wait[good] > 0) work += state.wait[good] * GOODS[good].need[CUSTOMS]
    for (const ship of state.berth) if (ship.in >= 0) work += ship.left * GOODS[ship.in].need[CUSTOMS]
    return work * HOUR
  }
  const jammed = (good: number): number => ROADS.find((part) => GOODS[good].need[part] && state.slow[part] > 6) ?? -1
  // Whether a ship may come alongside, and if not, which part of the port is in the way (-1: none).
  const bars = (ship: Call): number => {
    if (state.tug < SHIPS[ship.kind].tug - 1e-9 && state.tug < tugs - 1e-6) return TUGS
    if (ship.in >= 0) {
      const { need, stay } = GOODS[ship.in]
      if (need[CUSTOMS] && papers() > cap[CUSTOMS] * RULES.desk) return CUSTOMS
      for (const part of ROOM) {
        if (!need[part]) continue
        let coming = 0
        for (const other of state.berth) if (other.in >= 0) coming += other.left * GOODS[other.in].need[part] * HOUR / GOODS[other.in].stay
        if (cap[part] - use[part] - coming < need[part] * HOUR / stay * RULES.door * ship.big) {
          const road = jammed(ship.in)
          return road < 0 ? part : road
        }
      }
    }
    if (ship.out >= 0) {
      let promised = 0
      for (const other of state.berth) if (other.out === ship.out) promised += other.load - other.send
      if (state.ready[ship.out] - promised < RULES.door * ship.big && ship.send > 0.05 * ship.big) {
        const road = jammed(ship.out), { need } = GOODS[ship.out]
        return road >= 0 ? road : ROOM.find((part) => need[part]) ?? ROADS.find((part) => need[part])!
      }
    }
    return -1
  }
  for (let k = 0; k < state.queue.length;) {
    const ship = state.queue[k], work = Math.max((ship.quayIn + ship.quayOut) * ship.big / rate, state.along[ship.kind])
    if (t - ship.at + work > ship.due) {
      state.queue.splice(k, 1)
      away(ship, ship.why ?? QUAY)
      continue
    }
    const bar = state.berth.length < berths ? bars(ship) : QUAY
    if (state.berth.length < berths && bar < 0) {
      ship.since = t
      state.tug -= SHIPS[ship.kind].tug
      log.use[TUGS] += SHIPS[ship.kind].tug * HOUR
      state.berth.push(ship)
      state.queue.splice(k, 1)
      continue
    }
    ship.why = bar
    k++
  }
  for (let kind = 0; kind < K; kind++) state.along[kind] *= 1 - 1 / 72
  const put = (good: number, load: number, forShip = false) => {
    const { need, stay } = GOODS[good], k = HOUR / stay
    for (let part = 2; part < CUSTOMS; part++) if (part !== PACKERS || forShip) use[part] += load * need[part] * k
    if (forShip) for (const part of ROOM) kept[part] += load * need[part] * k
  }

  for (let k = 0; k < state.berth.length;) {
    const ship = state.berth[k]
    let work = rate, stuck = false
    // One that has lain here far too long sails as she is, paid for what was moved. So nothing can block a berth for good.
    if (t - ship.at > ship.due * 2) {
      if (ship.left > 0) {
        ship.pays *= 1 - ship.left / ship.big
        ship.left = 0
      }
      if (ship.load > 0) {
        ship.sells *= 1 - ship.load / ship.big
        ship.load = 0
        ship.send = 0
      }
    }
    if (ship.left > 1e-9) {
      const want = Math.min(ship.left, work / ship.quayIn), load = fits(ship.in, want)
      ship.left -= load
      state.wait[ship.in] += load
      put(ship.in, load)
      log.landed[ship.in] += load
      log.use[QUAY] += load * ship.quayIn * HOUR
      work -= want * ship.quayIn
      if (load < want - 1e-9) {
        stuck = true
        work = 0
      }
    }
    if (!stuck && ship.left <= 1e-9 && ship.load > 1e-9 && work > 1e-9) {
      const want = Math.min(ship.load, work / ship.quayOut), load = Math.min(want, state.ready[ship.out])
      ship.load -= load
      state.ready[ship.out] -= load
      put(ship.out, -load, true)
      log.sent[ship.out] += load
      log.use[QUAY] += load * ship.quayOut * HOUR
      // Nothing more is coming: she sails with what she has.
      if (load < want - 1e-9 && ship.send < 1e-6 && state.ready[ship.out] < 1e-6) ship.load = 0
    }
    if (ship.left > 1e-9 || ship.load > 1e-9) {
      k++
      continue
    }
    const stay = t + 1 - ship.at, late = stay > ship.due, times = multiplier(state)
    const paid = (good: number, value: number): number => {
      if (good < 0) return 0
      const lost = Math.min(ship.big, state.bad[good])
      state.bad[good] -= lost
      if (lost / ship.big > RULES.bad) ship.foul = good
      log.lost[good] += lost / ship.big
      return value * (1 - lost / ship.big)
    }
    const landed = paid(ship.in, ship.pays), sold = paid(ship.out, ship.sells)
    // A ship that brings less than her gas earns nothing, but never costs the port money.
    const got = Math.max(0, landed + sold - ship.gas) * times
    if (ship.in >= 0) log.in[ship.in]++
    if (ship.out >= 0) log.out[ship.out]++
    state.cash += got
    log.calls++
    if (late) log.late++
    if (late || ship.foul !== undefined) miss(state)
    else {
      state.run = Math.min(RULES.full, state.run + news.run)
      state.stamps += news.run
      log.perfect++
    }
    const { foul } = ship, strain = (part: number) => state.day[part] / Math.max(1e-9, cap[part])
    const blame = late ? ship.why ?? ROADS.find((part) => state.slow[part] > 0) ?? QUAY
      : foul === undefined ? -1 : CARE.filter((part) => GOODS[foul].need[part]).reduce((a, b) => strain(b) > strain(a) ? b : a)
    watch?.(ship, late ? 'late' : foul === undefined ? 'perfect' : 'spoilt', got, blame)
    state.along[ship.kind] += (t + 1 - ship.since! - state.along[ship.kind]) * 0.4
    state.berth.splice(k, 1)
  }

  // Customs clears what has landed; buyers fetch it; goods for the ships to come are brought in. Trains and trucks are shared by all who want them.
  let paper = 0
  for (const good of active) {
    if (state.wait[good] <= 0) continue
    if (GOODS[good].need[CUSTOMS] === 0) {
      state.free[good] += state.wait[good]
      state.wait[good] = 0
    } else paper += state.wait[good] * GOODS[good].need[CUSTOMS] / 4
  }
  if (paper > 0) {
    const share = Math.min(1, cap[CUSTOMS] / HOUR / paper) / 4
    if (share < 0.2499) log.short[CUSTOMS]++
    for (const good of active) {
      if (state.wait[good] <= 0) continue
      const load = state.wait[good] * share
      state.wait[good] -= load
      state.free[good] += load
      log.use[CUSTOMS] += load * GOODS[good].need[CUSTOMS] * HOUR
    }
  }
  const fetch: [good: number, load: number][] = [], bring: [ship: Call, load: number, alongside: boolean][] = [], want = nils(H)
  const ask = (good: number, load: number) => { for (const part of ROADS) want[part] += load * GOODS[good].need[part] }
  for (const good of active) {
    if (state.free[good] <= 1e-12) continue
    const { need, stay } = GOODS[good], load = state.free[good] / Math.max(4, need[CUSTOMS] ? stay - 8 : stay)
    fetch.push([good, load])
    ask(good, load)
  }
  for (const ships of [state.berth, state.queue, state.sheet]) {
    for (const ship of ships) {
      if (ship.send <= 1e-9 || ship.no >= 0) continue
      const { stay } = GOODS[ship.out], alongside = ships === state.berth && ship.left <= 1e-9
      if (!alongside && t < ship.at - RULES.ahead * stay) continue
      const load = Math.min(ship.send, (alongside ? 4 : 1) / stay * ship.big)
      bring.push([ship, load, alongside])
      ask(ship.out, load)
    }
  }
  const road = nils(H)
  for (const part of ROADS) {
    road[part] = want[part] > cap[part] / HOUR ? cap[part] / HOUR / want[part] : 1
    log.use[part] += want[part] * road[part] * HOUR
    state.slow[part] = road[part] < 0.999 ? state.slow[part] + 1 : Math.max(0, state.slow[part] - 2)
    if (road[part] < 0.999) log.short[part]++
  }
  const by = (good: number): number => Math.min(...ROADS.map((part) => GOODS[good].need[part] ? road[part] : 1))
  for (const [good, load] of fetch) {
    const gone = load * by(good)
    state.free[good] -= gone
    log.left[good] += gone
    put(good, -gone)
  }
  for (const [ship, load, alongside] of bring) {
    let come = load * by(ship.out)
    if (!alongside) come = fits(ship.out, come, true)
    ship.send -= come
    state.ready[ship.out] += come
    log.came[ship.out] += come
    put(ship.out, come, true)
  }
  // Goods brought for a ship that sailed on go home again.
  if (t % 6 === 0) {
    for (const good of active) {
      if (state.ready[good] <= 0.01) continue
      let due = 0
      for (const ships of [state.berth, state.queue, state.sheet]) for (const ship of ships) if (ship.out === good && ship.no < 0) due += ship.load - ship.send
      const back = Math.max(0, state.ready[good] - due) / 3
      state.ready[good] -= back
      log.came[good] -= back
    }
  }
  // What has no cold room spoils, what has no guard goes missing, what has no fire crew by it burns, what has no packer breaks. It is the average of 24 steps that
  // counts, not one busy moment.
  for (const part of CARE) {
    state.day[part] += (use[part] - state.day[part]) / 24
    if (state.day[part] <= cap[part] || use[part] <= 1e-9) continue
    log.short[part]++
    const bare = 1 - cap[part] / state.day[part]
    for (const good of active) {
      const { need, stay } = GOODS[good], here = part === PACKERS ? state.ready[good] : state.wait[good] + state.free[good] + state.ready[good]
      if (need[part] && here > 0) state.bad[good] += here / stay * bare / 2
    }
  }
  for (let part = 2; part < CUSTOMS; part++) log.use[part] += use[part]
  // How full each part is, over the last half an hour or so of a grown port and the last few minutes of a small one.
  for (let part = 0; part < H; part++) {
    const full = fullness(log.use[part] - was[part], part, points, place, news)
    state.meter[part] += (full - state.meter[part]) / 84
  }
  log.steps++
  state.t++
  settle(state)
}

// How full so much work makes a part, as a share of all it can do in a step. One that has no points is never full.
export const fullness = (use: number, part: number, points: number[], place: Place, news: News): number => points[part] ? use * place.need[part] * news.need[part] / can(points[part]) : 0
// How much of each part was in use, as a share of all it can do, from what went on.
export const busy = (log: Log, points: number[], place: Place, news: News): number[] =>
  log.use.map((use, part) => fullness(use / Math.max(1, log.steps), part, points, place, news))
// The goods of which more than a fiftieth was lost, most first, each with the part that was shortest of those that look after it.
export const losses = (log: Log): { good: number, share: number, part: number }[] => log.lost
  .map((loads, good) => ({ good, share: loads / Math.max(1, log.in[good] + log.out[good]) }))
  .filter(({ share }) => share > 0.02).sort((a, b) => b.share - a.share)
  .map((loss) => ({ ...loss, part: CARE.filter((part) => GOODS[loss.good].need[part]).reduce((a, b) => log.short[b] > log.short[a] ? b : a) }))
