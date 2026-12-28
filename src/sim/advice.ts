// What a port would do best to do next. Every step within reach is tried on a likeness of the port, and the averages (`outlook.ts`) say what each
// would bring. So nothing is advised that would change nothing, however long the queues look, and what helps only together with something else is
// seen for what it is. What has been watched at the port (`Port.seen`) says why, in the words of `Terminal.diagnosis`, and never what.
//
// The rule by which one step comes before another: the one that has been paid for and has paid for itself soonest, the time to save up for it
// counted in. While something is being saved for, only what pays for itself before then is worth buying. It is a rule of thumb and not the best
// there is, and it leaves out what is a matter of taste or nerve: other yards, risky goods, ships of one's own, berths kept for a line, rush jobs.
//
// It is a policy worked out from the economy, not a road laid down beforehand and not the truth about how to play: it knows no price and no step by name,
// so whatever is changed in `balance/` it follows by itself. What it takes for worth doing are the limits below, which are its own and no balance.
// Whether it is any good is judged from outside, against players who never hear it (`docs/economy.md`).
import { LEVELS, LEVEL_KINDS, type LevelKind } from './city'
import { keeps } from './economy'
import { GOODS, SAILINGS, STAMPS_LOST, STAMPS_PER_PERMIT, TOWN, UPGRADES, type Game, type Port, type Price, type UpgradeId } from './game'
import { CLASSES } from './layout'
import { outlook } from './outlook'

export type Step =
  | { do: 'buy'; id: UpgradeId }
  | { do: 'level'; kind: LevelKind }
  | { do: 'sign'; line: string }
  | { do: 'drop'; line: string }
  | { do: 'sail'; line: string; by: 1 | -1 }
// Steps to be taken one after the other, and what they come to: the price of all of them, the money a second the port would keep over what it
// keeps now, and the share of its ships that would leave in time.
export interface Plan { steps: Step[]; price: Price; gain: number; onTime: number }
// What a plan is for. `recovery`: the port loses money, is in debt or has its ships leave late, and this is a way out. `growth`: it pays for itself within
// `PATIENCE`. `development`: it does not, so soon, and the advice never names it: there is more to build all the same.
export type Goal = 'recovery' | 'growth' | 'development'
// What to do: the plan, what it is for, the step of it to take now, and whether that has to be saved for first. `wait` is in seconds.
export interface Choice { plan: Plan; goal: Goal; step: Step; save: boolean; wait: number }
// How a port stands: what ails it, if anything, and the plans there are for each end. That there is none for growth only means that nothing the advice
// knows of pays soon. It says nothing of how far the port is built: `unbuilt` counts what is still for sale here, whatever it would bring.
// `beyond` is what would be advised but for `PATIENCE`: worth doing by every other measure, and kept from the player by that limit alone.
export interface Standing { ails: 'debt' | 'losing' | 'late' | null; recovery: Plan[]; growth: Plan[]; development: Plan[]; beyond: Plan[]; unbuilt: number }
// The line that goes and the one that comes, where a plan puts one in the place of another.
export function swapOf({ steps }: Pick<Plan, 'steps'>): { gone: string; line: string } | null {
  const [gone, come] = (['drop', 'sign'] as const).map((what) => steps.find((step) => step.do === what))
  return gone?.do === 'drop' && come?.do === 'sign' ? { gone: gone.line, line: come.line } : null
}

// ---- What the advice goes by. These are its own, and no numbers of the economy. ----

// A step has to add this share of what the port keeps, or it is lost in what the averages cannot tell.
const FELT = 0.005
// Seconds of running within which a step has to pay for itself to be advised at all. Provisional, and never a measure of when a port is finished:
// it only says when the advice has nothing more to say.
export const PATIENCE = 100 * 3600
// A line has to bring this much more, also one in the place of another, and leave this share of the port's ships in time. Below two in three the council's
// stamps run out, and the averages may be off by a good deal, so this is well above.
const LINE_PAYS = 0.1
export const SAFE = 0.8
// More sailings of a line that is there cost nothing and can be taken back, so they need not bring as much as a new line. But they are asked for only where
// this share of the ships would still leave in time, well above where the port would be told to have fewer.
export const EASY = 0.9
// Bundles of steps are looked for among those that cost no more than some limit, which goes up by this much at a time. Of the bundles found so, this
// many are pared down to what they need.
const WIDER = 4
const PARED = 4
// Answers are worked out again after so many seconds, for wages, prices and the yard move by themselves.
const KEPT = 300

interface State { keeps: number; onTime: number; permits: number }
// `sails` are lines asked for more sailings, once each.
interface Bundle { ids: UpgradeId[]; line: string | null; sails: string[]; price: Price; then: State }
// What a port keeps in the long run. Behind too slow a gate all looks well until the yard is full, so it is taken to be full.
function state(game: Game, port: Port): State {
  let view = outlook(game, port)
  if (view.piling > 1e-9) view = outlook(game, port, Infinity)
  const { pays, prompt, late, diverted } = view
  return {
    keeps: keeps(pays, game.payroll(port)), onTime: prompt / Math.max(1e-9, prompt + late + diverted),
    permits: Math.max(0, prompt - STAMPS_LOST * (late + diverted)) / STAMPS_PER_PERMIT,
  }
}

// A likeness of a port that can be built on without the port knowing.
function likeness(port: Port): Port {
  const { levels, cranes, blocks, yards, gangs, contracts, sailings, homes, city } = port
  return Object.assign(Object.create(port) as Port, {
    levels: { ...levels }, cranes: [...cranes], blocks: [...blocks], yards: [...yards], gangs: [...gangs], contracts: [...contracts],
    sailings: { ...sailings }, homes: { ...homes }, city: city && { ...city, levels: { ...city.levels } },
  })
}
function take(port: Port, step: Step): void {
  switch (step.do) {
    case 'buy':
      port.build({ id: step.id })
      port.settle()
      break
    case 'level': port.city!.levels[step.kind]++; break
    case 'sign': port.contracts.push(step.line); break
    case 'drop': port.contracts = port.contracts.filter((id) => id !== step.line); break
    case 'sail': port.sailings[step.line] = (port.sailings[step.line] ?? 1) + step.by
  }
}
const sailsMore = ({ steps }: Pick<Plan, 'steps'>): boolean => steps.some((step) => step.do === 'sail' && step.by > 0)
// Pays for itself soon enough to be advised.
const soon = ({ price, gain }: Pick<Plan, 'price' | 'gain'>): boolean => gain > 0 && price.cash / gain <= PATIENCE
const FREE: Price = { cash: 0, permits: 0 }
const priceOf = (game: Game, port: Port, step: Step): Price =>
  (game.god ? FREE : step.do === 'buy' ? game.price(port, step.id) : step.do === 'level' ? game.levelPrice(port, step.kind) : FREE)

const QUAY = UPGRADES.map(({ id }) => id)
const SIDE: UpgradeId[] = [...GOODS, ...TOWN].map(({ id }) => id)
const deepEnough = (port: Port, id: string) => port.levels.dredge >= CLASSES[port.contract(id).ship].dredge
const open = (port: Port, id: UpgradeId) => port.levels[id] < port.maxLevel(id) && port.needs({ id }) === null

export class Advisor {
  private state = ''
  private since = 0
  private work: Generator<void, void> | null = null
  private next: Advisor | null = null
  // The port as it is, and everything that could be done, whether or not it is any good.
  private now: State | null = null
  private plans: Plan[] = []
  // The permits that everything still for sale here would take.
  private owed = 0

  constructor(private game: Game, private port: Port) {}

  // Works on the answer for so many looks at the averages, each a millisecond at most. Returns whether it is ready: the panel asks for a few at a
  // time, so that nobody sees the picture stop.
  consider(looks = Infinity): boolean {
    const { game, port } = this
    // The player's own ships take up berths too.
    const state = JSON.stringify([port.makeup, port.reliability < SAFE * 100, game.fleet.map(({ size, home, away }) => [size, home, away]), game.god, game.wageLevel])
    if (state !== this.state) {
      Object.assign(this, { state, since: game.time, now: null, plans: [], next: null })
      this.work = this.weigh()
    } else if (!this.work && !this.next && game.time - this.since >= KEPT) this.next = new Advisor(game, port)
    // Where only time has gone by, the old answer stands until the new one is there.
    if (this.next?.consider(looks)) {
      const { now, plans, owed } = this.next
      Object.assign(this, { now, plans, owed, since: game.time, next: null })
    }
    for (; this.work && looks > 0; looks--) if (this.work.next().done) this.work = null
    return !this.work
  }

  // Works on until there is an answer. One that is only being looked over again will do, or the whole of that would be done in one go.
  private ready(): void {
    if (!this.consider(0)) this.consider()
  }

  private *weigh(): Generator<void, void> {
    const { game, port } = this
    const now = (this.now = state(game, port))
    this.owed = this.owing()
    yield
    const add = (steps: Step[], price: Price, then: State): Plan => {
      const plan = { steps, price, gain: then.keeps - now.keeps, onTime: then.onTime }
      this.plans.push(plan)
      return plan
    }
    const from = (base: Port, done: Step[], paid: Price, step: Step): { port: Port; steps: Step[]; price: Price } => {
      const { cash, permits } = priceOf(game, base, step)
      const then = likeness(base)
      take(then, step)
      return { port: then, steps: [...done, step], price: { cash: paid.cash + cash, permits: paid.permits + permits } }
    }
    const first = (step: Step) => from(port, [], FREE, step)

    // What costs nothing: a line more, and what the lines there are could do.
    const unsigned = port.def.contracts.filter(({ id }) => !port.contracts.includes(id)).map(({ id }) => id)
    const lines: { line: string; gain: number }[] = []
    for (const line of unsigned.filter((id) => deepEnough(port, id))) {
      const one = first({ do: 'sign', line })
      lines.push({ line, gain: add(one.steps, one.price, state(game, one.port)).gain })
      yield
    }
    lines.sort((a, b) => b.gain - a.gain)
    const oftener: { line: string; gain: number }[] = []
    for (const line of port.contracts) {
      const sails = port.sailings[line] ?? 1
      const free: Step[] = []
      if (sails < SAILINGS.length - 1) free.push({ do: 'sail', line, by: 1 })
      // Sending ships away is only looked at where they really leave late.
      if (this.late && sails > 0) free.push({ do: 'sail', line, by: -1 })
      for (const step of free) {
        const { gain } = add([step], FREE, state(game, first(step).port))
        if (step.do === 'sail' && step.by > 0) oftener.push({ line, gain })
        yield
      }
    }

    // With far too many ships, letting one line go changes nothing yet. So they go one after another, whichever is missed least, until the rest fit.
    for (let { contracts } = port, gone: Step[] = [], fits = !this.late; !fits && contracts.length > 1; ) {
      let least: { line: string; then: State } | null = null
      for (const line of contracts) {
        const less = likeness(port)
        less.contracts = contracts.filter((id) => id !== line)
        const then = state(game, less)
        yield
        if (!least || then.keeps > least.then.keeps) least = { line, then }
      }
      const { line, then } = least!
      contracts = contracts.filter((id) => id !== line)
      gone = [...gone, { do: 'drop', line }]
      add(gone, FREE, then)
      fits = then.onTime >= SAFE
    }

    // One line in the place of another, with the depth she needs and nothing more. Letting a line go costs nothing by itself, and what is lost by it is all in
    // what the port then keeps: the pay of the ships that no longer come, and the company's share and the wages of what is left.
    for (const line of unsigned) {
      const dig = Array<UpgradeId>(Math.max(0, CLASSES[port.contract(line).ship].dredge - port.levels.dredge)).fill('dredge')
      let best: { gone: string; bundle: Bundle } | null = null
      // A line that the player keeps a berth for stays: the averages do not see what that berth is worth to it.
      for (const gone of port.contracts.filter((id) => port.home(id) === null)) {
        const bundle = this.bundle(dig, line, gone)
        if (!bundle) break
        yield
        if (this.named(bundle.then, line, gone) && (!best || bundle.then.keeps > best.bundle.then.keeps)) best = { gone, bundle }
      }
      if (best) add([...dig.map((id): Step => ({ do: 'buy', id })), { do: 'drop', line: best.gone }, { do: 'sign', line }], best.bundle.price, best.bundle.then)
    }

    // Each step by itself.
    for (const id of [...QUAY, ...SIDE].filter((one) => open(port, one))) {
      const one = first({ do: 'buy', id })
      add(one.steps, one.price, state(game, one.port))
      yield
    }
    if (port.city) for (const kind of LEVEL_KINDS.filter((one) => port.city!.levels[one] < LEVELS[one].max)) {
      const one = first({ do: 'level', kind })
      add(one.steps, one.price, state(game, one.port))
      yield
    }

    oftener.sort((a, b) => b.gain - a.gain)

    // Several steps of the quay for one end: to make room for a line or for more sailings, or because they do little or nothing without each other. Looking for them one
    // at a time leads nowhere where several things are short at once. So everything up to some price is taken to be there, and then whatever is not
    // needed is left out again.
    const found: Bundle[] = []
    for (const line of [null, ...unsigned]) {
      let size = -1
      for (let limit = 100; ; limit *= WIDER) {
        const { ids, more } = this.within(limit)
        if (ids.length > size && ids.length) {
          size = ids.length
          const bundle = this.bundle(ids, line)
          if (bundle) {
            yield
            if (line === null || bundle.then.onTime >= SAFE) found.push(bundle)
            if (line === null) {
              const more = yield* this.sail(bundle, oftener.map((one) => one.line))
              if (more.sails.length) found.push(more)
            }
            if (line !== null && bundle.then.onTime >= SAFE) break
          }
        }
        if (!more) break
      }
    }
    found.sort((a, b) => this.due(a) - this.due(b))
    const alone = found.filter(({ line }) => line === null)
    const pick = [...alone.filter(({ sails }) => !sails.length).slice(0, 2), ...alone.filter(({ sails }) => sails.length).slice(0, 2), ...found.filter(({ line }) => line !== null).slice(0, PARED)]
    for (const one of pick) {
      const { ids, line, sails, price, then } = yield* this.pare(one)
      const steps = ids.map((id): Step => ({ do: 'buy', id }))
      if (line !== null) steps.push({ do: 'sign', line })
      for (const often of sails) steps.push({ do: 'sail', line: often, by: 1 })
      // More sailings that need nothing built have been looked at above, each by itself.
      if (ids.length && steps.length > 1) add(steps, price, then)
    }
  }

  // A port's name comes to what share of its ships leave in time. Whether that stays good enough for each of some lines to be signed anew.
  private named({ onTime }: Pick<State, 'onTime'>, ...lines: string[]): boolean {
    return lines.every((id) => onTime >= Math.max(SAFE, this.port.contract(id).minReliability / 100))
  }
  private owing(): number {
    const { game, port } = this
    const then = likeness(port)
    let sum = 0
    const sold = [...QUAY, ...SIDE].filter((id) => id !== 'gang' && !(port.city && TOWN.some((one) => one.id === id)))
    for (const id of sold) for (; then.levels[id] < port.maxLevel(id); then.levels[id]++) sum += priceOf(game, then, { do: 'buy', id }).permits
    if (then.city) for (const kind of LEVEL_KINDS) for (; then.city.levels[kind] < LEVELS[kind].max; then.city.levels[kind]++) sum += priceOf(game, then, { do: 'level', kind }).permits
    return sum
  }

  // Every step of the quay that costs no more than `limit`, in an order they can be taken in, and whether there are dearer ones.
  private within(limit: number): { ids: UpgradeId[]; more: boolean } {
    const then = likeness(this.port)
    const ids: UpgradeId[] = []
    let more = false
    for (let grown = true; grown; ) {
      grown = more = false
      for (const id of QUAY) while (open(then, id)) {
        if (this.game.price(then, id).cash > limit) {
          more = true
          break
        }
        take(then, { do: 'buy', id })
        ids.push(id)
        grown = true
      }
    }
    return { ids, more }
  }
  // What some steps come to, whatever order they are named in, with a line that they are for and one that makes way for it. Null if they cannot be taken
  // without others.
  private bundle(wanted: UpgradeId[], line: string | null, gone: string | null = null, sails: string[] = []): Bundle | null {
    const { game, port } = this
    const then = likeness(port)
    const price = { ...FREE }
    const left = [...wanted]
    const ids: UpgradeId[] = []
    while (left.length) {
      const n = left.findIndex((id) => open(then, id))
      if (n < 0) return null
      const [id] = left.splice(n, 1)
      const { cash, permits } = priceOf(game, then, { do: 'buy', id })
      price.cash += cash
      price.permits += permits
      take(then, { do: 'buy', id })
      ids.push(id)
    }
    if (gone !== null) take(then, { do: 'drop', line: gone })
    if (line !== null) {
      if (!deepEnough(then, line)) return null
      take(then, { do: 'sign', line })
    }
    for (const often of sails) take(then, { do: 'sail', line: often, by: 1 })
    return { ids, line, sails, price, then: state(game, then) }
  }
  // Has a bundle's port ask one line after another for more sailings, where each brings something and leaves the ships in time.
  private *sail(bundle: Bundle, lines: string[]): Generator<void, Bundle> {
    let best = bundle
    for (const line of lines) {
      const more = this.bundle(best.ids, best.line, null, [...best.sails, line])!
      yield
      if (this.easy(more.then, best.then)) best = more
    }
    return best
  }
  private easy(then: State, now: State): boolean {
    return then.onTime >= EASY && then.keeps - now.keeps > Math.max(1e-6, Math.abs(now.keeps)) * FELT
  }
  // Leaves out every step that a bundle is better without: the dearest kinds first, from the top of each.
  private *pare(bundle: Bundle): Generator<void, Bundle> {
    let best = bundle
    for (let better = true; better; ) {
      better = false
      const dear = (id: UpgradeId) => this.game.cost(this.port, id)
      for (const id of [...new Set(best.ids)].sort((a, b) => dear(b) - dear(a))) {
        for (;;) {
          const n = best.ids.lastIndexOf(id)
          if (n < 0) break
          const less = this.bundle(best.ids.filter((_, k) => k !== n), best.line, null, best.sails)
          if (!less) break
          yield
          if ((best.line !== null && less.then.onTime < SAFE) || (best.sails.length && less.then.onTime < EASY) || this.due(less) > this.due(best)) break
          best = less
          better = true
        }
      }
    }
    // What was left out may have made one of the sailings too many.
    for (const line of best.sails) {
      const less = this.bundle(best.ids, best.line, null, best.sails.filter((one) => one !== line))!
      yield
      if (!this.easy(best.then, less.then)) best = less
    }
    return best
  }

  // Seconds until some steps could be paid for.
  private wait({ cash, permits }: Price): number {
    const { game, port } = this
    const now = this.now!
    const short = game.lacks({ cash, permits }, port)
    return Math.max(short.cash ? (now.keeps > 0 ? short.cash / now.keeps : Infinity) : 0, short.permits ? (now.permits > 0 ? short.permits / now.permits : Infinity) : 0)
  }
  // How long some steps take to be paid for from nothing, and then to bring in what they cost: what bundles are compared by. It leaves out the cash in
  // hand, which changes all the time, so that what has been worked out holds for as long as the port stays as it is.
  private due({ price, then }: { price: Price; then: State }): number {
    const { keeps, permits } = this.now!
    const gain = then.keeps - keeps
    // What brings nothing yet comes after all that does, the least bad first.
    if (gain <= 0) return 1e12 - gain
    return Math.max(keeps > 0 ? price.cash / keeps : 0, permits > 0 ? price.permits / permits : 0) + price.cash / gain
  }

  // What is wrong at the port just now, the worst first.
  private get ails(): Standing['ails'] {
    return this.port.money < 0 ? 'debt' : this.now!.keeps < 0 ? 'losing' : this.late ? 'late' : null
  }
  private goal(plan: Plan): Goal {
    return this.ails ? 'recovery' : soon(plan) ? 'growth' : 'development'
  }
  // Everything that was looked at, by what it would be for. For the tools that judge the advice and for tests: the panel shows none of it yet.
  get standing(): Standing {
    this.ready()
    const { port, ails } = this
    const worthy = this.worthy()
    const sold = [...QUAY, ...SIDE].reduce((sum, id) => sum + (id === 'gang' || (port.city && TOWN.some((one) => one.id === id)) ? 0 : port.maxLevel(id) - port.levels[id]), 0)
    const levels = port.city ? LEVEL_KINDS.reduce((sum, kind) => sum + LEVELS[kind].max - port.city!.levels[kind], 0) : 0
    return {
      ails, recovery: ails ? worthy : [], growth: ails ? [] : worthy,
      development: this.plans.filter((plan) => plan.price.cash > 0 && !soon(plan)),
      beyond: this.worthy(true, true).filter((plan) => !soon(plan)), unbuilt: sold + levels,
    }
  }

  // Ships leave late here, by the averages and by what has happened.
  private get late(): boolean {
    return this.now!.onTime < SAFE && this.port.reliability < SAFE * 100
  }

  // The lines that can be signed now and would do the port good, the best first.
  get lines(): string[] {
    this.ready()
    return this.worthy().filter(({ steps }) => steps.length === 1 && steps[0].do === 'sign').sort((a, b) => b.gain - a.gain)
      .map(({ steps: [step] }) => (step as { line: string }).line)
  }
  // A line that would do the port good, once it is thought well enough of.
  get locked(): string | null {
    const { port } = this
    return this.worthy(false).find(({ steps: [step] }) => step.do === 'sign' && !port.canSign(step.line))?.steps.map((step) => (step as { line: string }).line)[0] ?? null
  }

  // What is worth doing at all. `allowed` leaves out lines that want a better name than the port has. `whenever` asks for what never pays soon as well.
  private worthy(allowed = true, whenever = false): Plan[] {
    const { port, now } = this
    if (!now) return []
    // The averages may think better of a port than it does: where ships have been leaving late, no more are asked for.
    const well = port.reliability / 100 >= SAFE
    const fit = this.plans.filter((plan) => {
      const { steps, price, gain, onTime } = plan
      const swap = swapOf(plan)
      const more = steps.some((step) => step.do === 'sign') || sailsMore(plan)
      const reach = steps.every((step) => step.do !== 'sign' || port.reliability >= port.contract(step.line).minReliability)
      if (more && (onTime < SAFE || (allowed && (!reach || (!well && (steps.length === 1 || swap || sailsMore(plan))))))) return false
      // Whoever is let go has to be willing to come back. And stamps are given by the ship, not by the box: a big ship in place of small ones brings fewer, and
      // the whole port then waits for its permits. That costs far more than any swap brings in, so there is none before the permits for all that can still be
      // built are in hand (`docs/economy.md`).
      if (swap && (port.reliability < port.contract(swap.gone).minReliability || port.permits < this.owed)) return false
      // Nothing that is paid for may make ships late either.
      if (!more && onTime < Math.min(SAFE, now.onTime) - 0.02) return false
      return gain > Math.max(1e-6, Math.abs(now.keeps)) * ((price.cash && !swap) || (steps[0].do === 'sail' && onTime >= EASY) ? FELT : LINE_PAYS) && (whenever || soon(plan))
    })
    // More ships of a line take the room that another line would need, so they come after every line worth having, also one in
    // the place of another: that brings several times as much, and once the berths are full of more ships it no longer looks worth it.
    const room = fit.some((plan) => plan.steps.at(-1)!.do === 'sign')
    // Where a line does well on top of the others, letting one go has to bring as much again as a line has to. Without that, whoever has let one go for her is
    // told to let another go before she has come.
    const top = Math.max(-Infinity, ...fit.map(({ steps: [step], onTime, gain }) => (step.do === 'sign' && this.named({ onTime }, step.line) ? gain : -Infinity)))
    return fit.filter((plan) => !(room && sailsMore(plan)) && !(swapOf(plan) && plan.gain < top + LINE_PAYS * Math.abs(now.keeps)))
  }

  choose(): Choice | null {
    this.ready()
    const { game, port, now } = this
    const good = this.worthy()
    if (!now || !good.length) return null
    const wait = (price: Price) => this.wait(price)
    const back = ({ price, gain }: Plan) => price.cash / gain
    const soonest = (plans: Plan[], by: (plan: Plan) => number) => plans.reduce<Plan | null>((best, one) =>
      (!best || by(one) < by(best) || (by(one) === by(best) && one.gain > best.gain) ? one : best), null)
    const can = (step: Step) => (step.do !== 'buy' || open(port, step.id)) && wait(priceOf(game, port, step)) === 0
    const start = (plan: Plan | null): Choice | null => plan && { plan, goal: this.goal(plan), step: plan.steps[0], save: false, wait: 0 }
    const best = soonest(good.filter(({ price }) => wait(price) < Infinity), (plan) => wait(plan.price) + back(plan))
    // Nothing can ever be saved up for: whatever can be paid for and helps is a way out.
    if (!best) return start(soonest(good.filter(({ price }) => wait(price) === 0), back))
    const left = wait(best.price)
    if (!left) return start(best)
    // What has paid for itself by then does not put it off. It must not use up permits that are being saved.
    const meanwhile = soonest(good.filter((plan) => !wait(plan.price) && back(plan) < left && !(plan.price.permits && best.price.permits)), back)
    if (meanwhile) return start(meanwhile)
    // The way there is begun with whatever of it can be had.
    const step = best.steps.find((one) => one.do === 'buy' && can(one))
    const goal = this.goal(best)
    return step ? { plan: best, goal, step, save: false, wait: left } : { plan: best, goal, step: best.steps[0], save: true, wait: wait(priceOf(game, port, best.steps[0])) }
  }
}
