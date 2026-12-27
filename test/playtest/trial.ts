// Matched trials: the same port from the same seed, once as it is and once with something changed, to see what the change is
// worth. The two draw on the same chance until they part, and are compared over many seeds.
import './browser'
import { reseed } from '../../src/sim/random'
import { UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { hand } from '../../src/sim/crew'
import { Play } from '../harness'
import { wipe } from './browser'
import { PLAYERS, type Mind } from './players'
import { Record_ } from './record'
import { begin } from './session'

export type Change =
  | { buy: UpgradeId; at?: number }
  | { found: 'shipyard' | 'repair' | 'navy' | 'ferry' }
  | { sign: string } | { drop: string } | { trust: number } | { cash: number } | { wage: number } | { pay: number } | { hands: number } | { own: string }
  | { ship: 'feeder' | 'panamax' }
  // Closed and opened again at once.
  | { reopen: true }
  // A present, to see which purse was the one that held the port back.
  | { give: { cash?: number; permits?: number; hands?: number } }
export interface Trial {
  name: string; arm: string; seed: number
  // Where it starts: a save of an earlier run, or a port set up by hand.
  save?: string
  // Or a run played up to that many seconds and gone on with as it stands, ships in the queue and all. A save has none of them.
  prior?: { player: string; seed: number; until: number }
  setup?: { port?: string; levels?: Partial<Record<UpgradeId, number>>; lines?: string[]; trust?: number; cash?: number }
  changes: Change[]
  // Changed so many seconds after that.
  later?: { at: number; changes: Change[] }
  // Seconds to settle down before the change, and to be measured after it.
  warm: number; length: number; every?: number
  step?: number; hasty?: boolean; events?: boolean
  // Who goes on playing after the change. Nobody, unless named: then the figures are what the change does by itself.
  player?: string
  // That player signs nothing for so many seconds.
  unsigned?: number
}

// `$last` stands for the line signed last, and `$best` for the one on offer that would bring the most a minute by its card.
// Both are looked up before anything is changed, so that every arm of a trial means the same line by them.
let last = ''
let best = ''
const lineOf = (id: string) => (id === '$last' ? last : id === '$best' ? best : id)

// Has the port buy something in the ordinary way, with exactly what it costs put in its hands first.
function change(play: Play, port: Port, one: Change): number {
  const { game } = play
  if ('buy' in one || 'found' in one) {
    const price = 'buy' in one ? game.price(port, one.buy) : game.foundPrice(port, one.found)
    port.money += price.cash
    port.permits += price.permits
    if (price.crews && !port.crews) port.applicants.push(hand(900000 + port.staff))
    const before = port.money
    if ('buy' in one) game.buy(port, one.buy, one.at)
    else game.found(port, one.found)
    if (port.money === before) throw new Error(`Could not buy ${JSON.stringify(one)}: ${'buy' in one ? port.needs({ id: one.buy, at: one.at }) : ''}`)
    return price.cash
  }
  if ('sign' in one) game.sign(port, lineOf(one.sign))
  if ('drop' in one) game.cancel(port, lineOf(one.drop))
  if ('trust' in one) port.reliability = one.trust
  if ('cash' in one) port.money = one.cash
  if ('wage' in one) game.wageLevel *= one.wage
  if ('pay' in one) for (const worker of port.workers) worker.pay = one.pay
  if ('hands' in one) for (let k = 0; k < one.hands; k++) port.workers.push(hand(910000 + k))
  if ('reopen' in one) play.close(0)
  if ('give' in one) {
    port.money += one.give.cash ?? 0
    port.permits += one.give.permits ?? 0
    for (let k = 0; k < (one.give.hands ?? 0); k++) port.applicants.push(hand(920000 + k))
  }
  if ('ship' in one) game.commission(port, { name: '', hull: '#000000', size: one.ship, engine: 1, fit: 'goods' }).due = game.time + 5
  return 0
}

export function trial(plan: Trial) {
  const earlier = plan.prior && begin({ hours: 'always', length: 0, player: plan.prior.player, seed: plan.prior.seed })
  if (earlier) earlier.play.run(plan.prior!.until, earlier.second)
  else wipe()
  reseed(plan.seed * 104729 + 7)
  const options = { step: plan.step, hasty: plan.hasty, events: plan.events ?? false }
  const heard = { opened: (terminal: Play['terminal']) => record.terminal(terminal), rested: (quiet: Parameters<Record_['quiet']>[0]) => record.quiet(quiet) }
  const { setup } = plan
  let play!: Play
  const record = earlier?.record ?? new Record_(() => play, plan.every ?? 600)
  play = earlier?.play ?? new Play(plan.save ? { ...options, from: { save: plan.save, away: 0 }, ...heard } : {
    ...options, ...heard,
    prepare: (game) => {
      if (setup?.port) {
        for (const port of game.ports) port.owned = port.def.id === setup.port
        game.active = game.ports.findIndex((port) => port.owned)
      }
      const [port] = game.owned
      Object.assign(port.levels, setup?.levels)
      for (const u of UPGRADES) port.levels[u.id] = Math.min(port.levels[u.id], port.maxLevel(u.id))
      if (setup?.lines) port.contracts = setup.lines
      if (setup?.trust !== undefined) port.reliability = setup.trust
      if (setup?.cash !== undefined) port.money = setup.cash
    },
  })
  if (!earlier) record.game(play.game)
  // A save brings its own dice along. Every seed is to have others.
  if (plan.save) reseed(plan.seed * 104729 + 7)
  play.run(plan.warm)
  let cost = 0
  const { save: _, ...rest } = plan
  last = play.game.owned[0].contracts.at(-1) ?? ''
  const desk = record.desk(play, play.game.owned[0])
  const [offer] = desk.signable.sort((a, b) => desk.value(b) - desk.value(a))
  best = offer?.id ?? ''
  const then = offer && desk.then(offer)
  // What the screen said just before: the advice, and each line's card.
  const advice = desk.advice()
  const said = { text: advice.text, names: advice.kind === 'buy' ? advice.ids : [], cards: Object.fromEntries(desk.signable.map((c) => [c.id, desk.then(c)])) }
  try {
    for (const one of plan.changes) cost += change(play, play.game.owned[0], one)
  } catch (error) {
    return { plan: rest, cannot: (error as Error).message, cost, marks: [] }
  }
  const [port] = play.game.owned
  const total = () => ({
    earned: play.earned, wages: play.game.ports.reduce((sum, p) => sum + p.stats.wages, 0), boxes: port.stats.boxes, onTime: port.stats.onTime, late: port.stats.late,
    jobs: port.stats.jobs, by: { ...record.by }, permits: port.permits * 10 + port.stamps, trust: port.reliability,
  })
  const start = total()
  const marks: (ReturnType<typeof total> & { at: number; load: number; rate: number; lines: number; money: number })[] = []
  const player = plan.player ? PLAYERS[plan.player] : null
  let next = 0
  let s = plan.seed + 5
  const mind: Mind = { roll: () => (s = (s * 48271) % 2147483647) / 2147483647, signedAt: {}, now: 0, memo: {} }
  const from = play.played
  // The advice follower lets ten minutes go by between two lines.
  if (plan.unsigned) mind.signedAt[play.game.port.def.id] = plan.unsigned - 600
  play.run(plan.length, () => {
    const at = play.played - from
    if (player && at >= next) {
      next = at + player.every(mind)
      mind.now = at
      player.look(record.desk(play, play.terminal.port), mind)
    }
    if (at === plan.later?.at) for (const one of plan.later.changes) change(play, port, one)
    if (at % (plan.every ?? 600)) return
    const now = total()
    marks.push({
      at, load: play.terminal.load, rate: port.rate * 60, lines: port.contracts.length, money: port.money, earned: now.earned - start.earned, wages: now.wages - start.wages, boxes: now.boxes - start.boxes,
      onTime: now.onTime - start.onTime, late: now.late - start.late, jobs: now.jobs - start.jobs, permits: now.permits - start.permits, trust: now.trust,
      by: Object.fromEntries(Object.entries(now.by).map(([k, v]) => [k, v - start.by[k as keyof typeof start.by]])) as typeof now.by,
    })
  })
  return { plan: rest, best, then, said, cost, marks }
}

declare const process: { on: (event: 'message', heard: (plan: Trial) => void) => void; send?: (message: unknown) => void }
process.on('message', (plan) => process.send!(trial(plan)))
process.send?.('ready')
