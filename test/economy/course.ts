// A company played through whole days by the averages: no ship and no crane, and no chance. Every port is a `Quiet`, so takings, stamps, name, wages and time
// away keep the game's own rules, and what is bought is what the advice (`Advisor`) says. It takes seconds where a played game takes minutes, and it
// is blind to whatever the averages are blind to: jams, events, rush jobs, ships asking to call. For those there are played games (`played.mjs`).
import { Advisor, type Step } from '../../src/sim/advice'
import { Game, GOODS, TOWN, UPGRADES, type Port } from '../../src/sim/game'
import { keeps } from '../../src/sim/economy'
import { Quiet } from '../../src/sim/quiet'
import { reseed } from '../../src/sim/random'
import { HOURS } from '../playtest/mind'

export interface Course { hours: string; days: number; start: string; founds: boolean }
// How a port stands at some moment. `keeps` is what it has left a minute for itself, `takes` what comes in, `clears` what comes in less
// the wages, of which time away brings the share `away`; `spent` everything paid for building so far.
export interface Point { played: number; day: number; keeps: number; takes: number; clears: number; away: number; trust: number; money: number; permits: number; spent: number; quay: number; goods: number; town: number; lines: number }
export interface Buy { played: number; day: number; port: string; what: string; cash: number; goal: string; payback: number }
// Something still for sale at the end: what it costs with all that has to come before it, and what it would add a minute.
export interface Left { what: string; cash: number; gain: number }
export interface Result { course: Course; points: Record<string, Point[]>; buys: Buy[]; company: { played: number; day: number; money: number; ports: number }[]; founded: { port: string; day: number; played: number; cash: number }[]; idle: Record<string, number>; left: Record<string, { unbuilt: number; plans: Left[] }> }

const BEAT = 10
const LOOK = 60
const DAY = 86400
const count = (port: Port, list: { id: string }[]): number => list.reduce((sum, { id }) => sum + port.levels[id as keyof typeof port.levels], 0)

const nameOf = (step: Step): string => ('id' in step ? step.id : 'kind' in step ? step.kind : `${step.do} ${step.line}`)

export function act(game: Game, port: Port, step: Step): void {
  if (step.do === 'buy') game.buy(port, step.id)
  else if (step.do === 'level') game.level(port, step.kind)
  else if (step.do === 'sign') game.sign(port, step.line)
  else if (step.do === 'drop') game.cancel(port, step.line)
  else game.setSailings(port, step.line, (port.sailings[step.line] ?? 1) + step.by)
}

export function course(plan: Course): Result {
  reseed(1)
  const game = new Game()
  game.persist = false
  game.begun = true
  for (const port of game.ports) port.owned = port.def.id === plan.start
  game.active = game.ports.findIndex(({ owned }) => owned)
  const hands = new Map<Port, { quiet: Quiet; advisor: Advisor; spent: number }>()
  const result: Result = { course: plan, points: {}, buys: [], company: [], founded: [], idle: {}, left: {} }
  let [played, elapsed] = [0, 0]
  const now = () => ({ played: played / 3600, day: elapsed / DAY })
  const take = (port: Port) => hands.get(port) ?? hands.set(port, { quiet: new Quiet(game, port), advisor: new Advisor(game, port), spent: 0 }).get(port)!

  const look = () => {
    if (plan.founds) {
      const [sale] = [...game.onSale].sort((a, b) => game.portPrice(a) - game.portPrice(b))
      if (sale && game.canExpand(sale)) {
        result.founded.push({ port: sale.def.id, ...now(), cash: game.portPrice(sale) })
        game.expand(sale)
      }
    }
    for (const port of game.owned) {
      const hand = take(port)
      let choice = hand.advisor.choose()
      for (let n = 0; n < 3 && choice && !choice.save; n++) {
        const before = port.money
        const { step, plan: { gain, price }, goal } = choice
        act(game, port, step)
        hand.spent += before - port.money
        result.buys.push({ ...now(), port: port.def.id, what: nameOf(step), cash: before - port.money, goal, payback: price.cash / gain / 3600 })
        choice = hand.advisor.choose()
      }
      // Minutes at which the advice had nothing to say. That is no port fully built.
      if (!choice) result.idle[port.def.id] = (result.idle[port.def.id] ?? 0) + LOOK / 60
    }
  }
  const write = () => {
    for (const port of game.owned) {
      const { quiet, spent } = take(port)
      const { pays } = quiet.outlook
      ;(result.points[port.def.id] ??= []).push({
        ...now(), keeps: keeps(pays, game.payroll(port)) * 60, takes: pays * 60, clears: port.steady * 60, away: port.unwatched, trust: port.reliability, money: port.money, permits: port.permits, spent,
        quay: count(port, UPGRADES), goods: count(port, GOODS), town: port.city ? port.townSteps : count(port, TOWN), lines: port.contracts.length,
      })
    }
    result.company.push({ ...now(), money: game.company, ports: game.owned.length })
  }

  const { turns } = HOURS[plan.hours]
  const end = plan.days * DAY
  for (let turn = 0; elapsed < end; turn++) {
    const [open, shut] = turns.length ? turns[turn % turns.length] : [Infinity, 0]
    for (let left = Math.min(open, end - elapsed); left > 0; left -= BEAT) {
      if (played % LOOK === 0) look()
      if (played % 600 === 0) write()
      game.tick(BEAT)
      for (const port of game.owned) take(port).quiet.tick(BEAT)
      played += BEAT
      elapsed += BEAT
    }
    const away = Math.min(shut, end - elapsed)
    if (away > 0) game.absence(away)
    elapsed += Math.max(0, away)
  }
  write()
  for (const port of game.owned) {
    const { unbuilt, development } = take(port).advisor.standing
    result.left[port.def.id] = { unbuilt, plans: development.map(({ steps, price, gain }) => ({ what: steps.map(nameOf).join(' + '), cash: price.cash, gain: gain * 60 })) }
  }
  return result
}
