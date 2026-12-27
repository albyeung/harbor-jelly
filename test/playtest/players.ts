// Ways to play. Each is a rule that can be read and argued with, not a claim about how many people play like that.
import type { PortEvent } from '../../src/sim/events'
import { GOODS, TOWN, UPGRADES, type Contract, type UpgradeId } from '../../src/sim/game'
import { CHAIN, Desk, type Fit } from './desk'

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
const SELDOM = every(600, 1800)
// The berths busier than this are taken to have no room for another line, by whoever goes by that figure alone.
const ROOM_TO_GROW = 0.6

// Does what the port's advice says, and nothing it does not. Returns false when there was nothing to be done. `heed` is what the card of the
// line it names has to say as well.
function follow(desk: Desk, mind: Mind, heed: Fit[] = ['fine', 'tight']): boolean {
  const { port } = desk
  const advice = desk.advice()
  switch (advice.kind) {
    case 'sign': {
      const line = port.contract(advice.line)
      if (!port.canSign(line.id) || !heed.includes(desk.fit(line))) return false
      mind.signedAt[id(desk)] = mind.now
      return desk.sign(line)
    }
    case 'more': return desk.sail(advice.line, 1)
    case 'fewer': return desk.sail(advice.line, -1)
    case 'drop':
      desk.drop(advice.line)
      return true
    case 'free':
      for (const line of Object.keys(port.homes)) desk.game.setHome(port, line, null)
      return true
    case 'buy': return desk.buy(advice.id)
    case 'level': return desk.extras().find(({ what }) => what === `city ${advice.level}`)?.buy() ?? false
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
  const named: UpgradeId[] = advice.kind === 'buy' ? [advice.id] : []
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
    const { cash, permits } = game.lacks(offer.price, port)
    // Worth saving for if it is minutes away: nothing dearer to the plan is bought meanwhile.
    if (!permits && cash < gross * 10) return false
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

// Takes the line whose card promises most, whatever the advice says, among those whose cards say what they should.
const lines = (desk: Desk, mind: Mind, heed: Fit[], wait: number): boolean => {
  if (since(desk, mind) < wait) return false
  const best = desk.signable.filter((c) => heed.includes(desk.fit(c))).sort((a, b) => desk.more(b) - desk.more(a))[0]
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

const MOVERS: UpgradeId[] = ['berth', 'crane', 'craneSpeed', 'spreader', 'carrier', 'carrierSpeed', 'trailer', 'yardCrane', 'yardBlock', 'tug']
// Lines taken and let go by somebody who only watches the ships: one more once the port has kept up for a quarter of an hour, the last one gone when it does not.
function unread(desk: Desk, mind: Mind, order: (a: Contract, b: Contract) => number): void {
  const { port, terminal } = desk
  shed(desk, mind, 50)
  if (since(desk, mind) < 900 || port.reliability < 95 || terminal.waiting > 0 || terminal.load > ROOM_TO_GROW) return
  const [next] = desk.signable.sort(order)
  if (next) {
    mind.signedAt[id(desk)] = mind.now
    desk.sign(next)
  } else if (port.def.contracts.some((c) => port.blocker(c.id) === 'Needs dredging')) desk.buy('dredge')
}

const shipowner = (stubborn: boolean): Player => ({
  about: 'Opens the second stretch of quay as a shipyard and builds ships of its own as fast as the slip allows, for as long as the berths are said to be under 60% busy. Otherwise follows the advice.',
  every: every(60), alert: 0.6, answer: weigh, founds: true,
  look: (desk, mind) => {
    const { port, game } = desk
    const yard = port.works.find((berth) => port.yards[berth] === 'shipyard')
    if (yard === undefined) {
      if (port.levels.berth === 0) {
        if (desk.found('shipyard')) return
        // The yard comes first: only what is cheap beside it, or can be had with its price kept back, is bought on the way.
        const advice = desk.advice()
        const next = advice.kind === 'buy' ? desk.cheapest([advice.id]) : null
        const { cash } = game.foundPrice(port, 'shipyard')
        if (next && next !== 'berth' && (game.cost(port, next) < cash * 0.15 || port.money - game.cost(port, next) > cash) && desk.buy(next)) return
        if (advice.kind !== 'buy' && !(stubborn && advice.kind === 'drop')) follow(desk, mind)
        return
      }
    } else {
      const size = port.levels.dredge ? 'panamax' : 'feeder'
      if (port.gangs[yard] < 3) desk.buy('gang', yard)
      if (!port.keels[yard] && desk.terminal.load < 0.6) desk.order(yard, size)
    }
    times(2, () => follow(desk, mind))
  },
})

// `without` leaves one habit out, to see how much of what this player earns hangs on it.
type Habit = 'goods' | 'town' | 'rush' | 'spot' | 'berth' | 'forecast' | 'events'
const enthusiast = (...without: Habit[]): Player => expert(without)
// `seldom` is the same way of playing by somebody who looks in now and then, and does all there is to do when they do.
const expert = (without: Habit[], seldom = false): Player => {
  const does = (habit: Habit) => !without.includes(habit)
  return {
    about: seldom ? 'As the enthusiast, but looks in every 10 to 30 minutes and then does whatever there is to be done.' : 'Looks every 45 seconds. Follows the advice, signs whichever line its card says brings most, lets ships in, takes rush jobs with time to spare, gives the best line a berth of its own, and builds goods yard and town.',
    every: seldom ? SELDOM : every(45), alert: does('events') ? (seldom ? 0.3 : 0.95) : 0, answer: weigh, founds: true,
    look: (desk, mind) => {
      if (does('spot')) desk.letIn(0.6)
      if (does('rush')) desk.dash()
      shed(desk, mind, 50)
      if (does('forecast')) lines(desk, mind, ['fine'], 480)
      times(seldom ? 12 : 3, () => follow(desk, mind))
      if (does('berth')) arrange(desk)
      const advice = desk.advice()
      const saving = advice.kind === 'buy' ? desk.game.cost(desk.port, desk.cheapest([advice.id]) ?? 'tug') : 0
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
    every: every(3600), alert: 0, answer: ignored, founds: true, look: (desk, mind) => void follow(desk, mind),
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
      const { stage, cause, text } = terminal.diagnosis()
      const [cheap] = UPGRADES.filter((u) => game.canBuy(port, u.id) && (!stage || u.stage === stage)).sort((a, b) => game.cost(port, a.id) - game.cost(port, b.id))
      const room = /^There is room for another line/.test(text)
      const next = (room && terminal.nextLine) || port.def.contracts.find((c) => !port.contracts.includes(c.id))
      if (next && room && port.canSign(next.id) && since(desk, mind) > 600) {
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
    about: 'Looks every minute, does what the advice says and nothing else: when it names a line there is room for, signs it. Leaves events to their fallback.',
    every: every(60), alert: 0, answer: ignored, founds: true, look: (desk, mind) => times(3, () => follow(desk, mind)),
  },
  'advice seldom': {
    about: 'Does what the advice says and nothing else, as the advice follower, but looks in every 10 to 30 minutes and then does all of it.',
    every: SELDOM, alert: 0, answer: ignored, founds: true, look: (desk, mind) => times(12, () => follow(desk, mind)),
  },
  // Two who never read the advice, nor what a card foretells: they measure the advice from outside. Both go by what can be seen in the port and by prices.
  cheapest: {
    about: 'Looks every minute. Buys whatever on the quay costs least, and signs the next line on the list once every ship has left on time for a while and none waits.',
    every: every(60), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      unread(desk, mind, (a, b) => desk.port.def.contracts.indexOf(a) - desk.port.def.contracts.indexOf(b))
      times(3, () => { const id = desk.cheapest(CHAIN); return id !== null && desk.buy(id) })
    },
  },
  'by eye': {
    about: 'Looks every minute. While ships wait offshore it buys for the quay whatever costs least of what moves boxes, else what costs least anywhere, goods yard and town too. Signs the richest line by its terms once the port keeps up.',
    every: every(60), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      unread(desk, mind, (a, b) => desk.value(b) - desk.value(a))
      times(3, () => {
        const { port, game, terminal } = desk
        const id = terminal.waiting > 0 ? desk.cheapest(MOVERS) : desk.cheapest([...CHAIN, ...GOODS.map((one) => one.id), ...TOWN.map((one) => one.id)])
        return id !== null && game.canBuy(port, id) && desk.buy(id)
      })
    },
  },
  careful: {
    about: 'As the advice follower, but leaves a line alone whose own card says that ships may leave late.',
    every: every(60), alert: 0, answer: ignored, founds: true, look: (desk, mind) => times(3, () => follow(desk, mind, ['fine'])),
  },
  novice: {
    about: 'Looks every 2 to 5 minutes. Buys something it can afford, seldom what is advised; signs lines without reading their cards; answers events at random.',
    every: every(120, 300), alert: 0.7, answer: (event, _, { roll }) => Math.floor(roll() * event.choices.length), founds: true,
    look: (desk, mind) => {
      const { port, game } = desk
      if (desk.signable.length && mind.roll() < 0.12) desk.sign(desk.signable[Math.floor(mind.roll() * desk.signable.length)])
      else if (port.reliability < 45 && port.contracts.length > 1 && mind.roll() < 0.1) desk.drop(port.contracts.at(-1)!)
      if (mind.roll() < 0.3) desk.letIn(1, true)
      if (mind.roll() < 0.15) desk.dash(true)
      if (mind.roll() < 0.3) return void follow(desk, mind)
      const can = [...CHAIN.filter((u) => game.canBuy(port, u)).map((u) => () => desk.buy(u)), ...desk.extras().filter(({ price }) => price.cash <= port.money).map(({ buy }) => buy)]
      if (can.length && mind.roll() < 0.7) can[Math.floor(mind.roll() * can.length)]()
    },
  },
  enthusiast: enthusiast(),
  'enthusiast seldom': expert([], true),
  optimizer: {
    about: 'Looks every minute and buys whatever its cards suggest will pay back soonest, saving up when that is minutes away. Knows no more than the screen shows.',
    every: every(60), alert: 0.95, answer: weigh, founds: true,
    look: (desk, mind) => {
      desk.letIn(0.65)
      desk.dash()
      shed(desk, mind, 50)
      lines(desk, mind, ['fine'], 420)
      times(3, () => invest(desk, { horizon: 600, town: true }))
    },
  },
  expansionist: {
    about: 'As the optimizer, but for the company\'s cut alone: nothing for the town, nothing that takes over three hours to pay back, and every port the moment it can be had.',
    every: every(60), alert: 0.95, answer: weigh, founds: true,
    look: (desk, mind) => {
      desk.letIn(0.75)
      desk.dash()
      shed(desk, mind, 50)
      lines(desk, mind, ['fine', 'tight'], 420)
      times(3, () => invest(desk, { horizon: 180, town: false }))
    },
  },
  fleet: shipowner(false),
  // As the fleet player, but it holds on to its lines however late their ships are, saving for its yard all the while.
  stubborn: shipowner(true),
}
for (const habit of ['goods', 'town', 'rush', 'spot', 'berth', 'forecast', 'events'] as const) PLAYERS[`no ${habit}`] = enthusiast(habit)

// When the game is open. `always` leaves the strip up; the others close it, in seconds open and seconds shut by turns.
export const HOURS: Record<string, { about: string; turns: [open: number, shut: number][] }> = {
  always: { about: 'Never closed', turns: [] },
  workday: { about: 'Up for eight hours, closed for sixteen', turns: [[8 * 3600, 16 * 3600]] },
  visits: {
    about: 'Four visits of a quarter of an hour a day, four hours apart, and a night',
    turns: [[900, 3.75 * 3600], [900, 3.75 * 3600], [900, 3.75 * 3600], [900, 11.75 * 3600]],
  },
  // Three to four hours a day in two sittings, five hours between them, and a night.
  'day 3h': { about: 'Two hours and one', turns: [[2 * 3600, 5 * 3600], [3600, 16 * 3600]] },
  'day 3.5h': { about: 'Two hours and one and a half', turns: [[2 * 3600, 5 * 3600], [1.5 * 3600, 15.5 * 3600]] },
  'day 4h': { about: 'Two hours, twice', turns: [[2 * 3600, 5 * 3600], [2 * 3600, 15 * 3600]] },
  glances: {
    about: 'Six visits of three minutes a day, three hours apart, and a night',
    turns: [...Array.from({ length: 5 }, (): [number, number] => [180, 3 * 3600 - 180]), [180, 9 * 3600 - 180]],
  },
}
