// The player's company and its port, on a real clock. Everything goes by beats of some five seconds that the clock pays out, whether the game was open or closed, so an
// hour away is an hour played (`advance`). The player works on a plan of their own, and the port runs the one that was last started (`startPlan`). Money is in thousands of dollars. A port's own money buys its points and never leaves it; the company gets `SHARE` of
// what the port makes, and buys vouchers with that. Only this file moves either.
import { GOODS, goodOf } from './balance/goods'
import { FIRST_POINTS, MOST_POINTS, OPENING, PURSE, SHARE, VOUCHERS, VOUCHER_HOURS, VOUCHER_PAYS, pointPrice, sizeOf, voucherPrice } from './balance/growth'
import type { Story } from './balance/news'
import { PARTS } from './balance/parts'
import { MALAGA, type Place } from './balance/world'
import { news, tellers, type Running } from './news'
import { CARRIES, deal, earns, load, missing, takings } from './plan'
import { CALM, HOUR, adopt, can, gasOf, hands, kindOf, loadOf, multiplier, newLog, newPort, pays, regrow, since, step, takes, trade, welcome, type Fate, type Line, type Log, type News, type PortState } from './port'
import { fits } from './saved'
import { SELF_AFTER, SELF_EVERY, look, nothing, type Did } from './self'
import { STINTS, newStint, note, shipsOf, type Draft, type Stint } from './stint'

// A step of a port with big ships is four beats, and one of a small port is a single beat.
const BEATS = 4
export const BEAT = 3600_000 / HOUR / BEATS // In milliseconds.
const HOUR_BEATS = HOUR * BEATS
const RECENT = 40 // Ships remembered one by one.
const PAST = 24 * 7 // Hours remembered one by one.
const UNDO = 60
export const FLEETS = 12 // The most fleets one port can keep apart.

export interface Voucher { good: number, at: number } // -1: not used yet. `at`: the hour it was last moved.
export interface Gone { kind: number, fate: Fate, part: number, good: number }
export interface Report { hours: number, made: number, calls: number, perfect: number, gone: number, log: Log, did: Did | null, began: { story: Story, ago: number }[] }
interface Seen { hour: number, made: number, log: Log }

const copy = <T>(what: T): T => structuredClone(what)
const total = (points: number[]) => points.reduce((a, b) => a + b, 0)

export class Company {
  money = 0
  vouchers = { spare: 0, bought: 0 }
  beats = 0
  // God mode: nothing is short and nothing is spent.
  free = false
  readonly place: Place = MALAGA
  points = FIRST_POINTS
  // The plan on the table, in ships an hour of the size that comes here now. The port knows nothing of it until it is started.
  placed: number[] = []
  lines: Line[] = []
  purse = PURSE
  used: Voucher[] = []
  made = 0 // All it ever made, the company's part included.
  hours: number[] = [] // What it made in each of the last hours, and what in this one so far.
  thisHour = 0
  recent: Gone[] = [] // How the last ships fared that were sent for under the plan that runs.
  stint: Stint // The plan that runs, and how it does.
  stints: Stint[] = [] // The ones before it, the oldest first.
  lately: [beat: number, paid: number, perfect: number][] = [] // Its ships of the last while, for `live`.
  port: PortState
  touched = 0
  opened = false // Whether the planner was ever opened.
  did: Did | null = null // What it did by itself since it last began to.
  told = newLog() // The log as it stood at the last look by itself.
  seen: Seen
  // Told of each ship as she goes, for the strip.
  onShip: ((gone: Gone & { id: number, paid: number }) => void) | null = null
  private seed: number
  private start: number // When the first beat was due. Counted from here, or rounding would add up over the months.
  private stale = true // A plan was started and the port has not taken it up.
  private mark = 0 // The last ship sent for under an older plan.
  private news: [hour: number, now: News, stories: Running[]] | null = null
  private here: [key: string, place: Place] | null = null
  private back: string[] = []
  private tellers

  constructor(seed: number, now: number) {
    this.seed = seed
    this.start = now - BEAT
    this.tellers = tellers(seed)
    this.port = newPort(seed * 37 + 1)
    this.seen = { hour: 0, made: 0, log: newLog() }
    const { size } = sizeOf(this.points)
    this.lines = OPENING.map(([comesIn, goesOut, ships]) => [goodOf(comesIn), goodOf(goesOut), ships / size])
    this.placed = deal(this.place, CALM, this.loads(), this.points)
    this.stint = newStint(this, 0)
    this.takeUp()
    welcome(this.port, this.place)
    // The first ships are sent for here and now, or a player who changes the plan at once would send them away.
    this.beat()
  }

  // ---- the clock

  get hour(): number { return Math.floor(this.beats / HOUR_BEATS) }
  // How far into the port's next step it is, from 0 to 1, for whoever draws it.
  ahead(now: number): number {
    const each = BEATS * this.size
    return Math.min(1, ((this.beats % each) + Math.max(0, now - this.start - this.beats * BEAT) / BEAT) / each)
  }
  // Seconds of real time that one step of the port takes just now.
  get pace(): number { return BEAT * BEATS * this.size / 1000 }
  // Beats that the clock has shown and that are not played yet. A clock that was put back owes nothing.
  owed(now: number): number {
    if (now < this.start + this.beats * BEAT - 1) this.start = now - this.beats * BEAT
    return Math.max(0, Math.floor((now - this.start) / BEAT) - this.beats)
  }
  // Plays what is owed, or as much of it as is asked for.
  advance(now: number, most = Infinity): void {
    const beats = Math.min(this.owed(now), most)
    for (let k = 0; k < beats; k++) this.beat()
  }
  // For testing: so many hours go by at once. The beginning is put back by as much, so that they are owed.
  skip(hours: number): void { this.start -= hours * 3600_000 }

  private beat(): void {
    if (this.beats % (BEATS * this.size) === 0) {
      if (this.stale) this.takeUp()
      const { port, stint, days } = this, before = port.cash, used = port.log.use.slice(), points = hands(port), ours = ({ id }: { id: number }) => id > stint.last
      let come = false
      step(this.port, this.site, this.days, (ship, fate, paid, part) => {
        const gone = { kind: ship.kind, fate, part, good: ship.foul ?? -1 }
        this.onShip?.({ ...gone, id: ship.id, paid: paid * this.size })
        if (ours(ship)) {
          come = true
          note(stint, ship, fate, paid * this.size, part)
          this.lately.push([this.beats, paid * this.size, fate === 'perfect' ? 1 : 0])
        }
        if (ship.id <= this.mark) return
        this.recent.push(gone)
        if (this.recent.length > RECENT) this.recent.shift()
      })
      this.earn((port.cash - before) * this.size)
      if (stint.from < 0 && (come || port.queue.some(ours) || port.berth.some(ours))) stint.from = this.beats
      if (stint.from >= 0) points.forEach((own, part) => {
        if (own) stint.full[part] += (port.log.use[part] - used[part]) * this.place.need[part] * days.need[part] / can(own) * BEATS * this.size
      })
      while (this.lately.length && this.lately[0][0] < this.beats - this.window) this.lately.shift()
    }
    this.beats++
    if (this.beats % HOUR_BEATS === 0) this.strike()
  }
  // Once an hour.
  private strike(): void {
    this.hours.push(this.thisHour)
    this.thisHour = 0
    if (this.hours.length > PAST) this.hours.shift()
    const idle = this.hour - this.touched
    if (idle >= SELF_AFTER && (idle - SELF_AFTER) % SELF_EVERY === 0) this.runItself()
  }

  // ---- money

  private earn(money: number): void {
    this.made += money
    this.thisHour += money
    this.purse += money * (1 - SHARE)
    this.money += money * SHARE
  }
  get pointPrice(): number { return pointPrice(this.points) }
  // How many points the port can pay for now.
  get affords(): number {
    let points = this.points, purse = this.purse
    while (points < MOST_POINTS && (this.free || purse >= pointPrice(points))) purse -= pointPrice(points++)
    return points - this.points
  }
  get spare(): number { return this.points - total(this.placed) }
  buyPoint(): boolean {
    if (!this.affords) return false
    this.touch()
    this.addPoint()
    return true
  }
  private addPoint(): void {
    if (!this.free) this.purse -= this.pointPrice
    const was = this.size
    this.points++
    const times = this.size / was
    if (times === 1) return
    this.back = []
    this.lines = this.grown(this, times)
    this.stint.plan.lines = this.grown(this.stint.plan, times)
    regrow(this.port, times)
    this.stale = true
  }
  // Bigger ships from now on, so fewer of them. An odd one more, if the port has the points for it.
  private grown({ lines: old, placed }: Draft, times: number): Line[] {
    const lines = old.map((line): Line => [line[0], line[1], Math.max(1, Math.floor(line[2] / times))])
    const work = (ships: Line[]) => load(this.site, this.days, ships.map((line): Line => [line[0], line[1], line[2] * this.size]))
    const over = (ships: Line[]) => work(ships).some((need, part) => need > can(placed[part]) * 1.02)
    old.forEach((line, k) => {
      if (line[2] % times === 0) return
      lines[k][2]++
      if (over(lines)) lines[k][2]--
    })
    // A fleet of one ship stays one ship, and she carries twice as much. If that is too much for a port that was doing well, the largest fleets send one fewer.
    if (!over(old.map((line): Line => [line[0], line[1], line[2] / times]))) {
      for (let most = lines[0]; over(lines); most[2]--) {
        most = lines.reduce((a, b) => b[2] > a[2] ? b : a)
        if (most[2] < 2) break
      }
    }
    return lines
  }
  get voucherPrice(): number { return voucherPrice(this.vouchers.bought) }
  buyVoucher(): boolean {
    if (!this.free && this.money < this.voucherPrice) return false
    if (!this.free) this.money -= this.voucherPrice
    this.vouchers.bought++
    this.vouchers.spare++
    return true
  }
  useVoucher(): boolean {
    if (this.vouchers.spare < 1 || this.used.length >= VOUCHERS) return false
    this.vouchers.spare--
    this.used.push({ good: -1, at: -VOUCHER_HOURS })
    return true
  }
  // Hours until a voucher may move again.
  locked({ at }: Voucher): number { return Math.max(0, at + VOUCHER_HOURS - this.hour) }
  moveVoucher(place: number, good: number): boolean {
    const voucher = this.used[place]
    if (!voucher || this.locked(voucher) || this.used.some((one) => one.good === good)) return false
    voucher.good = good
    voucher.at = this.hour
    this.touch()
    return true
  }
  takeBack(place: number): boolean {
    if (!this.used[place] || this.locked(this.used[place])) return false
    this.used.splice(place, 1)
    this.vouchers.spare++
    return true
  }

  // ---- the plan

  get size(): number { return sizeOf(this.points).size }
  // The lines in loads, as the port counts them.
  loads(lines = this.lines): Line[] { return lines.map((line) => [line[0], line[1], line[2] * this.size]) }
  // The place with its vouchers.
  get site(): Place {
    const key = this.used.map(({ good }) => good).join()
    if (this.here?.[0] !== key) {
      const up = (prices: number[]) => prices.map((price, good) => this.used.some((one) => one.good === good) ? price * VOUCHER_PAYS : price)
      this.here = [key, { ...this.place, buys: up(this.place.buys), sells: up(this.place.sells) }]
    }
    return this.here[1]
  }
  private touch(): void {
    this.touched = this.hour
    this.did = null
    this.told = copy(this.port.log)
  }
  private keep(): void {
    this.touch()
    this.back.push(JSON.stringify([this.lines, this.placed]))
    if (this.back.length > UNDO) this.back.shift()
  }
  get canUndo(): boolean { return this.back.length > 0 }
  undo(): void {
    const last = this.back.pop()
    if (!last) return
    this.touch();
    [this.lines, this.placed] = JSON.parse(last) as [Line[], number[]]
  }
  // Whether the plan on the table is another than the one that runs.
  get changed(): boolean { return JSON.stringify([this.lines, this.placed]) !== JSON.stringify([this.stint.plan.lines, this.stint.plan.placed]) }
  // The port runs the plan on the table from now on, and how it does is counted anew. If it is the one that runs already, only the counting begins again.
  startPlan(): boolean {
    const { changed, stint } = this
    if (!changed && stint.from < 0) return false
    this.touch()
    this.begin(changed ? newStint(this, this.port.id) : newStint(this, this.mark, this.beats))
    this.stale ||= changed
    return true
  }
  // Back to the plan that runs.
  revert(): void {
    if (!this.changed) return
    this.keep()
    Object.assign(this, copy(this.stint.plan))
  }
  // A plan that not one ship came under is not worth remembering.
  private begin(stint: Stint): void {
    if (shipsOf(this.stint)) this.stints.push({ ...this.stint, to: this.beats })
    if (this.stints.length > STINTS) this.stints.shift()
    this.stint = stint
    this.lately = []
  }
  move(part: number, by: 1 | -1): boolean {
    if (by > 0 ? this.spare < 1 : this.placed[part] < 1) return false
    this.keep()
    this.placed[part] += by
    return true
  }
  send(line: number, by: number): boolean {
    const ships = (this.lines[line]?.[2] ?? 0) + by
    if (ships < 1 || ships > 60 / this.size) return false
    this.keep()
    this.lines[line][2] = ships
    return true
  }
  // Another good one way. If it already goes the other way, that way takes the best paying of the rest.
  carry(line: number, way: 0 | 1, good: number): boolean {
    const old = this.lines[line]
    if (!old || (good < 0 && old[1 - way] < 0) || (good >= 0 && GOODS[good].ship !== kindOf(old))) return false
    this.keep()
    if (old[1 - way] === good) old[1 - way] = this.dearest(kindOf(old), way ? 0 : 1, [good], old[2], line)
    old[way] = good
    return true
  }
  // Another fleet: of a kind that does not come yet, or one more of a kind that does, with goods that kind does not carry yet.
  addFleet(kind: number): boolean {
    if (this.lines.length >= FLEETS) return false
    this.keep()
    // Beside the others of its kind.
    const last = this.lines.map(kindOf).lastIndexOf(kind)
    this.lines.splice(last < 0 ? this.lines.length : last + 1, 0, this.fresh(kind, Math.round(2 / this.size)))
    return true
  }
  // Half of a fleet turns to other goods. As many ships come as before.
  split(line: number): boolean {
    const old = this.lines[line]
    if (!old || old[2] < 2 || this.lines.length >= FLEETS) return false
    this.keep()
    const half = Math.floor(old[2] / 2)
    old[2] -= half
    this.lines.splice(line + 1, 0, this.fresh(kindOf(old), half))
    return true
  }
  private fresh(kind: number, ships: number): Line {
    const carried = (way: 0 | 1) => this.lines.filter((line) => line[way] >= 0 && kindOf(line) === kind).map((line) => line[way])
    const comesIn = this.dearest(kind, 0, carried(0), ships)
    return [comesIn, this.dearest(kind, 1, [comesIn, ...carried(1)], ships), ships]
  }
  dropFleet(line: number): boolean {
    if (this.lines.length < 2 || !this.lines[line]) return false
    this.keep()
    this.lines.splice(line, 1)
    return true
  }
  // The best paying good for a fleet of so many ships, beside what the other fleets trade. `not`: goods to leave out, the first of them whatever happens.
  private dearest(kind: number, way: 0 | 1, not: number[], ships: number, line = -1): number {
    const others = this.lines.filter((_, k) => k !== line), pays = (good: number) => this.pays(way, good, trade(others, way, good) + ships)
    const left = CARRIES[kind].filter((good) => !not.includes(good))
    return (left.length ? left : CARRIES[kind].filter((good) => good !== not[0])).reduce((a, b) => pays(b) > pays(a) ? b : a)
  }

  // The port takes the plan up at its next step. It serves the ships it sent for under the old plan with the points it had for them.
  private takeUp(): void {
    const old = this.port.plan, { lines, placed } = this.stint.plan, plan = { points: placed.slice(), lines: this.loads(lines) }
    const other = old.lines.some((line) => !plan.lines.some((one) => one[0] === line[0] && one[1] === line[1])) || plan.points.some((points, part) => points < old.points[part])
    adopt(this.port, plan, other && old.lines.length ? old.points : undefined)
    this.mark = this.port.id
    if (this.stint.from < 0) this.stint.last = this.mark
    this.recent = []
    this.stale = false
  }
  // Minutes until the first ship sent for under the plan that runs has come and gone, or 0 once one has.
  get settling(): number {
    if (!this.stale && (this.recent.length || !this.hour && this.beats < 60)) return 0
    const first = this.stale ? [] : this.port.sheet.filter(({ id }) => id > this.mark).map(({ at }) => at)
    const steps = first.length ? Math.max(0, Math.min(...first) - this.port.t) + 8 : !this.stale && [...this.port.queue, ...this.port.berth].some(({ id }) => id > this.mark) ? 6 : 50
    return Math.max(1, Math.round(steps * this.pace / 60))
  }

  // Beats that count as `lately`: an hour of a port with big ships, and a quarter of one where small ones come and go so much quicker.
  private get window(): number { return HOUR_BEATS * this.size }
  // What the plan that runs did lately. `window`: how many hours that is, once it has run for so long.
  get live(): { window: number, hours: number, made: number, ships: number, perfect: number } {
    const ships = this.lately.filter(([beat]) => beat >= this.beats - this.window), sum = (of: 1 | 2) => ships.reduce((all, ship) => all + ship[of], 0)
    return { window: this.window / HOUR_BEATS, hours: Math.min(this.window / HOUR_BEATS, this.ran(this.stint)), made: sum(1), ships: ships.length, perfect: sum(2) }
  }
  // Hours a plan ran, from its first ship.
  ran({ from, to }: Stint): number { return from < 0 ? 0 : ((to < 0 ? this.beats : to) - from) / HOUR_BEATS }
  // Hours since a beat.
  ago(beat: number): number { return (this.beats - beat) / HOUR_BEATS }
  // How full a part was all the time a plan ran, as a share.
  filled(stint: Stint, part: number): number { return stint.full[part] / Math.max(1, this.ran(stint) * HOUR_BEATS) }

  // ---- what the planner asks

  get stories(): Running[] { return this.running[2] }
  get days(): News { return this.running[1] }
  private get running(): [number, News, Running[]] {
    if (this.news?.[0] !== this.hour) {
      const stories = this.tellers.map((tell) => tell(this.hour))
      this.news = [this.hour, news(stories.map(({ story }) => story)), stories]
    }
    return this.news
  }
  // The stories that began in a given hour.
  changes(hour: number): Story[] {
    return this.tellers.filter((tell) => hour > 0 && tell(hour - 1).ends === hour).map((tell) => tell(hour).story)
  }
  get multiplier(): number { return multiplier(this.port) }
  // What one ship's load of a good brings, for so many ships an hour. In thousands of dollars.
  pays(way: 0 | 1, good: number, ships: number): number {
    return pays(this.site, this.days, way, good, ships * this.size) * loadOf(this.site, this.days, GOODS[good].ship) * this.size
  }
  // What one ship burns.
  gas(kind: number): number { return gasOf(this.site, this.days, kind) * this.size }
  // How much of a full big load one ship carries here and now.
  holds(kind: number): number { return loadOf(this.site, this.days, kind) * this.size }
  // Ships an hour that carry just these goods, by the plan on the table or by another.
  trades([comesIn, goesOut]: Line, lines = this.lines): number { return lines.reduce((sum, line) => sum + (line[0] === comesIn && line[1] === goesOut ? line[2] : 0), 0) }
  // Ships an hour that carry a good one way. `but`: the fleet to leave out.
  trade(way: 0 | 1, good: number, but = -1): number { return trade(this.lines.filter((_, k) => k !== but), way, good) }
  // What one fleet makes in an hour beside the others.
  earns(line: number) {
    const lines = this.loads()
    return earns(this.site, this.days, lines[line], lines)
  }
  // An hour's takings if every ship is served, reliability counted in: by the plan on the table, or by another.
  get expected(): number { return this.expects(this.lines) }
  expects(lines: Line[]): number { return takings(this.site, this.days, this.loads(lines)) * this.multiplier }
  get missing() { return missing(this.lines, this.placed) }
  // Whether any ship of the plan uses a part.
  uses(part: number, lines = this.lines): boolean { return lines.some((line) => takes(kindOf(line), line[0], line[1], 1, part) > 0) }
  get alone(): boolean { return this.hour - this.touched >= SELF_AFTER }

  private runItself(): void {
    this.did ??= nothing()
    // A plan the player left on the table stays there. If there is none, what is on it goes on being what runs.
    const { changed } = this
    if (!this.stint.self) this.begin(newStint(this.stint.plan, this.port.id, -1, true))
    const { plan } = this.stint, spare = () => this.points > total(plan.placed)
    const log = since(this.port.log, this.told), buys = !spare() && !this.free && this.points < MOST_POINTS && this.purse >= this.pointPrice
    this.told = copy(this.port.log)
    if (buys) this.addPoint()
    const lines = this.loads(plan.lines)
    look(this.site, this.days, plan.placed, lines, log, spare(), this.did)
    plan.lines = lines.map((line) => [line[0], line[1], Math.max(1, Math.round(line[2] / this.size))])
    if (!changed) Object.assign(this, copy(plan))
    this.back = []
    this.stale = true
  }

  // ---- since the player last looked

  // `null` if that was only a moment ago.
  report(least = 0.5): Report | null {
    const hours = this.beats / HOUR_BEATS - this.seen.hour
    if (hours < least) return null
    const log = since(this.port.log, this.seen.log), began: Report['began'] = []
    this.tellers.forEach((tell) => {
      const now = tell(this.hour)
      let from = Math.floor(this.seen.hour)
      while (tell(from).ends <= this.hour) from = tell(from).ends
      if (from > this.seen.hour) began.push({ story: now.story, ago: this.hour - from })
    })
    return { hours, made: this.made - this.seen.made, calls: log.calls, perfect: log.perfect, gone: log.gone, log, did: this.did, began }
  }
  looked(): void { this.seen = { hour: this.beats / HOUR_BEATS, made: this.made, log: copy(this.port.log) } }

  // ---- the save

  toJSON() {
    const { seed, start, beats, money, vouchers, free, points, placed, lines, purse, used, made, hours, thisHour, recent, stint, stints, lately, port, touched, opened, did, told, seen, mark, stale } = this
    return { version: 3, seed, start, beats, money, vouchers, free, points, placed, lines, purse, used, made, hours, thisHour, recent, stint, stints, lately, port, touched, opened, did, told, seen, mark, stale }
  }
  // The company in a save. Throws at anything that cannot be right: half of what was there would be saved over the whole.
  static read(text: string): Company {
    const data = JSON.parse(text) as ReturnType<Company['toJSON']>
    // Before there could be two fleets of one kind, the next ships were kept kind by kind.
    if (data?.version === 1) {
      data.port.next = data.port.plan.lines.map((line) => data.port.next[kindOf(line)])
      data.version = 2
    }
    // And before a plan had to be started, no plan had a record of its own: it begins here.
    if (data?.version === 2) {
      data.stint ??= newStint(data, data.mark, data.beats)
      data.stints ??= []
      data.lately ??= []
      data.version = 3
    }
    if (data?.version !== 3) throw new Error('a save of another kind')
    const company = new Company(data.seed, data.start)
    fits(data, company.toJSON(), 'save')
    const { version: _, ...rest } = data
    Object.assign(company, rest)
    if (company.placed.length !== PARTS.length || !company.lines.length || total(company.placed) > company.points || total(company.stint.plan.placed) > company.points) throw new Error('a plan that cannot be')
    return company
  }
}
