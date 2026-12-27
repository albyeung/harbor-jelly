// Ways to play. Each is a rule that can be read and argued with, not a claim about how many people play like that.
import type { PortEvent } from '../../src/sim/events'
import { UPGRADES, type UpgradeId } from '../../src/sim/game'
import { ROOM_TO_GROW } from '../../src/sim/terminal'
import { CHAIN, Desk } from './desk'

export interface Mind { roll: () => number; signedAt: Record<string, number>; now: number; memo: Record<string, number> }
export interface Player {
  about: string
  // Seconds from one look at the game to the next, while it is open.
  every: (mind: Mind) => number
  // How likely a rare decision, which chimes and sends a notification, brings the player over in time.
  alert: number
  answer: (event: PortEvent, desk: Desk, mind: Mind) => number
  // One look at one port.
  look: (desk: Desk, mind: Mind) => void
  // Whether ports are bought as soon as the company can.
  founds: boolean
}

const every = (from: number, to = from) => ({ roll }: Mind) => from + roll() * (to - from)
const id = ({ port }: Desk) => port.def.id
const since = (desk: Desk, mind: Mind) => mind.now - (mind.signedAt[id(desk)] ?? -Infinity)
const ignored = (event: PortEvent) => event.fallback

// Does what the port's advice says, and nothing it does not. Returns false when there was nothing to be done. `cap` is how
// busy a line's own card may say the berths would get: the advice says there is room without looking at which line is next.
function follow(desk: Desk, mind: Mind, cap = 1): boolean {
  const { port } = desk
  const advice = desk.advice()
  const sign = () => {
    const next = desk.signable.find((c) => desk.then(c) <= cap)
    if (!next || since(desk, mind) < 600) return false
    mind.signedAt[id(desk)] = mind.now
    return desk.sign(next)
  }
  switch (advice.kind) {
    case 'hire': return desk.hire()
    case 'sign': {
      if (sign()) return true
      // Every line left is locked. Where the lock says it needs dredging, dredge.
      if (!desk.signable.length && port.def.contracts.some((c) => port.blocker(c.id) === 'Needs dredging' && !port.contracts.includes(c.id))) return desk.buy('dredge')
      return false
    }
    case 'more': {
      const line = port.contracts.find((one) => (port.sailings[one] ?? 1) < 2)
      if (!line || since(desk, mind) < 600) return false
      mind.signedAt[id(desk)] = mind.now
      return desk.sail(line, 1)
    }
    case 'fewer': {
      if (since(desk, mind) < 900 || port.reliability > 80) return false
      const biggest = [...port.contracts].map((one) => port.contract(one)).sort((a, b) => b.unload + b.load - a.unload - a.load)
        .find((c) => (port.sailings[c.id] ?? 1) > 0)
      if (!biggest) return false
      mind.signedAt[id(desk)] = mind.now
      return desk.sail(biggest.id, -1)
    }
    case 'free':
      for (const line of Object.keys(port.homes)) desk.game.setHome(port, line, null)
      return true
    case 'buy': {
      const next = desk.cheapest(advice.ids)
      if (next && desk.buy(next)) return true
      if (advice.drop && port.contracts.length > 1 && since(desk, mind) > 900) {
        mind.signedAt[id(desk)] = mind.now
        desk.drop(port.contracts.at(-1)!)
        return true
      }
      return false
    }
  }
  return false
}
const times = (n: number, act: () => boolean) => { while (n-- > 0 && act()); }

// Weighs an answer by its card alone.
function weigh(event: PortEvent, desk: Desk): number {
  const minute = Math.max(1, desk.port.rate * 60)
  switch (event.title) {
    case 'Storm front on the forecast': return 0
    // How busy the berths are at a port the player has left since cannot be seen, and then the answer is no.
    case 'Unscheduled call requested': return desk.onScreen && desk.terminal.load < 0.7 && desk.terminal.waiting === 0 ? 0 : 1
    case 'Dockers ask for a raise': return 1
    case 'Customs crackdown': return Math.max(150, desk.port.money * 0.08) < minute * 1.5 ? 0 : 1
    case 'Council hearing on the port': return Math.max(600, desk.port.money * 0.15) < minute * 20 ? 0 : 1
  }
  return event.fallback
}

// What each step on offer would bring a minute, as far as the cards and the advice let anyone tell, and the best for its
// price. A chain upgrade the advice names is taken to be worth some of what the port takes in and some of the next line.
function invest(desk: Desk, { horizon, town }: { horizon: number; town: boolean }): boolean {
  const { port, game } = desk
  const advice = desk.advice()
  const named = advice.kind === 'buy' ? advice.ids : []
  const left = port.def.contracts.filter((c) => !port.contracts.includes(c.id))
  const reach = left.filter((c) => c.minReliability <= port.reliability)
  const next = Math.max(0, ...reach.filter((c) => port.blocker(c.id) === null).map((c) => desk.value(c)))
  const deep = Math.max(0, ...reach.filter((c) => port.blocker(c.id) === 'Needs dredging').map((c) => desk.value(c)))
  const { load } = desk.terminal
  const gross = Math.max(desk.gross, 20)
  const worth = (u: UpgradeId): number => {
    if (u === 'gang' || u === 'tools') return 0
    if (u === 'dredge') return named.includes(u) ? deep : deep * (load < 0.7 ? 0.7 : 0.2)
    if (u === 'berth') return load > 0.6 ? Math.max(next, deep, gross * 0.25) * 0.8 : 0
    return named.includes(u) ? gross * 0.12 + next * 0.3 : gross * 0.015
  }
  const offers = [
    ...CHAIN.filter((u) => desk.open(u)).map((u) => ({ what: u as string, gain: worth(u), price: game.price(port, u), buy: () => desk.buy(u) })),
    ...desk.extras().filter(({ what }) => town || ['cars', 'medicine', 'electronics', 'luxury'].includes(what)),
  ].filter(({ gain, price }) => gain > 0 && price.cash / gain < horizon).sort((a, b) => b.gain / b.price.cash - a.gain / a.price.cash)
  for (const offer of offers) {
    if (offer.buy()) return true
    const { cash, permits, crews } = game.lacks(offer.price, port)
    // Worth saving for if it is minutes away: nothing dearer to the plan is bought meanwhile.
    if (!permits && !crews && cash < gross * 10) return false
  }
  return false
}

// Fits out a berth for the line with the biggest bonus and gives it first call on tractors.
function arrange(desk: Desk): void {
  const { port, game } = desk
  const { quays } = port
  if (quays.length < 2 || port.contracts.length < 4) return
  const biggest = port.contracts.map((one) => port.contract(one)).sort((a, b) => b.bonus - a.bonus)[0]
  const best = [...quays].sort((a, b) => port.cranes[b] - port.cranes[a])[0]
  if (port.home(biggest.id) !== null || Object.keys(port.homes).length) {
    if (port.home(biggest.id) === null) for (const line of Object.keys(port.homes)) game.setHome(port, line, null)
    else return
  }
  game.setHome(port, biggest.id, best)
  game.setFirst(port, best)
}

const lines = (desk: Desk, mind: Mind, cap: number, wait: number): boolean => {
  if (since(desk, mind) < wait) return false
  const best = desk.signable.filter((c) => desk.then(c) <= cap).sort((a, b) => desk.value(b) - desk.value(a))[0]
  if (!best) return false
  mind.signedAt[id(desk)] = mind.now
  return desk.sign(best)
}
// A line that is too much is let go once the port has been in the red for a while.
const shed = (desk: Desk, mind: Mind, floor: number) => {
  const { port } = desk
  if (port.reliability >= floor || port.contracts.length < 2 || since(desk, mind) < 900) return
  mind.signedAt[id(desk)] = mind.now
  desk.drop(port.contracts.at(-1)!)
}

const shipowner = (stubborn: boolean): Player => ({
  about: 'Opens the second stretch of quay as a shipyard and builds ships of its own as fast as the slip allows, for as long as the berths have room for them. Otherwise follows the advice.',
  every: every(60), alert: 0.6, answer: weigh, founds: true,
  look: (desk, mind) => {
    const { port, game } = desk
    desk.hire()
    const yard = port.works.find((berth) => port.yards[berth] === 'shipyard')
    if (yard === undefined) {
      if (port.levels.berth === 0) {
        if (desk.found('shipyard')) return
        // The yard comes first: only what is cheap beside it, or can be had with its price kept back, is bought on the way.
        const advice = desk.advice()
        const next = advice.kind === 'buy' ? desk.cheapest(advice.ids) : null
        const { cash } = game.foundPrice(port, 'shipyard')
        if (next && next !== 'berth' && (game.cost(port, next) < cash * 0.15 || port.money - game.cost(port, next) > cash) && desk.buy(next)) return
        if (advice.kind !== 'buy') follow(desk, mind)
        else if (advice.drop && !stubborn && port.contracts.length > 1 && since(desk, mind) > 900) {
          mind.signedAt[id(desk)] = mind.now
          desk.drop(port.contracts.at(-1)!)
        }
        return
      }
    } else {
      const size = port.levels.dredge ? 'panamax' : 'feeder'
      if (port.gangs[yard] < 3) desk.buy('gang', yard)
      if (!port.keels[yard] && desk.terminal.load + desk.ownLoad(size) < 0.85) desk.order(yard, size)
    }
    times(2, () => follow(desk, mind))
  },
})

// `without` leaves one habit out, to see how much of what this player earns hangs on it.
type Habit = 'goods' | 'town' | 'rush' | 'spot' | 'crew' | 'berth' | 'forecast' | 'events'
const enthusiast = (...without: Habit[]): Player => {
  const does = (habit: Habit) => !without.includes(habit)
  return {
    about: 'Looks every 45 seconds. Follows the advice, signs by the forecast, lets ships in, takes rush jobs with time to spare, promotes and swaps hands, gives the best line a berth of its own, and builds goods yard and town.',
    every: every(45), alert: does('events') ? 0.95 : 0, answer: weigh, founds: true,
    look: (desk, mind) => {
      desk.hire()
      if (does('crew')) {
        desk.promote()
        desk.shuffle()
      }
      if (does('spot')) desk.letIn(0.6)
      if (does('rush')) desk.dash()
      shed(desk, mind, 50)
      if (does('forecast')) lines(desk, mind, 0.85, 480)
      times(3, () => follow(desk, mind))
      if (does('berth')) arrange(desk)
      const advice = desk.advice()
      const saving = advice.kind === 'buy' ? desk.game.cost(desk.port, desk.cheapest(advice.ids) ?? 'tug') : 0
      const isGoods = (what: string) => ['cars', 'medicine', 'electronics', 'luxury'].includes(what)
      const best = desk.extras().filter(({ what }) => does(isGoods(what) ? 'goods' : 'town')).sort((a, b) => b.gain / b.price.cash - a.gain / a.price.cash)[0]
      if (best && desk.port.money > best.price.cash + Math.min(saving, desk.gross * 15)) best.buy()
    },
  }
}

export const PLAYERS: Record<string, Player> = {
  idle: { about: 'Never touches anything. A control, not a way to play.', every: every(3600), alert: 0, answer: ignored, founds: false, look: () => {} },
  spectator: {
    about: 'Looks in once an hour and does the one thing the advice says. Never answers an event.',
    every: every(3600), alert: 0, answer: ignored, founds: true, look: (desk, mind) => void follow(desk, mind, Infinity),
  },
  casual: {
    about: 'Looks in every 10 to 30 minutes, does up to four things the advice says, and spends what is left over on the goods yard or the town.',
    every: every(600, 1800), alert: 0.3, answer: (event, _, { roll }) => (roll() < 0.5 ? event.fallback : Math.floor(roll() * event.choices.length)), founds: true,
    look: (desk, mind) => {
      let left = 4
      while (left > 0 && follow(desk, mind)) left--
      const [cheap] = desk.extras().sort((a, b) => a.price.cash - b.price.cash)
      if (left && cheap && cheap.price.cash < desk.port.money * 0.5) cheap.buy()
    },
  },
  rule: {
    about: 'The rule in `test/sim.test.ts`, every ten seconds: the cheapest thing in the stage the advice names, and the next line whenever it says there is room.',
    every: every(10), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      const { port, game, terminal } = desk
      const { stage, cause } = terminal.diagnosis()
      const [cheap] = UPGRADES.filter((u) => game.canBuy(port, u.id) && (!stage || u.stage === stage)).sort((a, b) => game.cost(port, a.id) - game.cost(port, b.id))
      const next = port.def.contracts.find((c) => !port.contracts.includes(c.id))
      if (next && cause === null && terminal.load < ROOM_TO_GROW && port.canSign(next.id) && since(desk, mind) > 600) {
        mind.signedAt[id(desk)] = mind.now
        return void desk.sign(next)
      }
      if (next && port.blocker(next.id) === 'Needs dredging' && cause === null) return void desk.buy('dredge')
      if (stage && cheap) return void desk.buy(cheap.id)
      if (stage && port.reliability < 50 && port.contracts.length > 1 && since(desk, mind) > 900) {
        mind.signedAt[id(desk)] = mind.now
        desk.drop(port.contracts.at(-1)!)
      }
    },
  },
  advice: {
    about: 'Looks every minute, does what the advice says and nothing else: when it says there is room for a line, signs the next. Leaves events to their fallback.',
    every: every(60), alert: 0, answer: ignored, founds: true, look: (desk, mind) => times(3, () => follow(desk, mind, Infinity)),
  },
  careful: {
    about: 'As the advice follower, but signs no line whose own card says the berths would be more than full.',
    every: every(60), alert: 0, answer: ignored, founds: true, look: (desk, mind) => times(3, () => follow(desk, mind)),
  },
  novice: {
    about: 'Looks every 2 to 5 minutes. Buys something it can afford, seldom what is advised; signs lines without reading the forecast; takes on anyone who asks now and then; answers events at random.',
    every: every(120, 300), alert: 0.7, answer: (event, _, { roll }) => Math.floor(roll() * event.choices.length), founds: true,
    look: (desk, mind) => {
      const { port, game } = desk
      if (desk.advice().kind === 'hire' && mind.roll() < 0.7) desk.hire()
      if (desk.signable.length && mind.roll() < 0.12) desk.sign(desk.signable[Math.floor(mind.roll() * desk.signable.length)])
      else if (port.reliability < 45 && port.contracts.length > 1 && mind.roll() < 0.1) desk.drop(port.contracts.at(-1)!)
      if (mind.roll() < 0.04 && port.applicants.length) {
        port.hire(port.applicants[0].id)
      }
      if (mind.roll() < 0.3) desk.letIn(1, true)
      if (mind.roll() < 0.15) desk.dash(true)
      if (mind.roll() < 0.3) return void follow(desk, mind)
      const can = [...CHAIN.filter((u) => game.canBuy(port, u)).map((u) => () => desk.buy(u)), ...desk.extras().filter(({ price }) => price.cash <= port.money).map(({ buy }) => buy)]
      if (can.length && mind.roll() < 0.7) can[Math.floor(mind.roll() * can.length)]()
    },
  },
  enthusiast: enthusiast(),
  optimizer: {
    about: 'Looks every minute and buys whatever its cards suggest will pay back soonest, saving up when that is minutes away. Knows no more than the screen shows.',
    every: every(60), alert: 0.95, answer: weigh, founds: true,
    look: (desk, mind) => {
      desk.hire()
      desk.promote()
      desk.letIn(0.65)
      desk.dash()
      shed(desk, mind, 50)
      lines(desk, mind, 0.9, 420)
      times(3, () => invest(desk, { horizon: 600, town: true }))
    },
  },
  expansionist: {
    about: 'As the optimizer, but for the company\'s cut alone: nothing for the town, nothing that takes over three hours to pay back, and every port the moment it can be had.',
    every: every(60), alert: 0.95, answer: weigh, founds: true,
    look: (desk, mind) => {
      desk.hire()
      desk.promote()
      desk.letIn(0.75)
      desk.dash()
      shed(desk, mind, 50)
      lines(desk, mind, 0.95, 420)
      times(3, () => invest(desk, { horizon: 180, town: false }))
    },
  },
  fleet: shipowner(false),
  // As the fleet player, but it holds on to its lines however late their ships are, saving for its yard all the while.
  stubborn: shipowner(true),
}
for (const habit of ['goods', 'town', 'rush', 'spot', 'crew', 'berth', 'forecast', 'events'] as const) PLAYERS[`no ${habit}`] = enthusiast(habit)

// When the game is open. `always` leaves the strip up; the others close it, in seconds open and seconds shut by turns.
export const HOURS: Record<string, { about: string; turns: [open: number, shut: number][] }> = {
  always: { about: 'Never closed', turns: [] },
  workday: { about: 'Up for eight hours, closed for sixteen', turns: [[8 * 3600, 16 * 3600]] },
  visits: {
    about: 'Four visits of a quarter of an hour a day, four hours apart, and a night',
    turns: [[900, 3.75 * 3600], [900, 3.75 * 3600], [900, 3.75 * 3600], [900, 11.75 * 3600]],
  },
}
