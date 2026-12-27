// One run: a way to play, the hours the game is open, a harbour and a seed. The same four always give the same run.
import { reseed } from '../../src/sim/random'
import { Play } from '../harness'
import { wipe } from './browser'
import { HOURS, type Mind } from './mind'
import { PLAYERS } from './players'
import { Record_ } from './record'

export interface Plan { player: string; hours: string; seed: number; start?: string; days?: number; length: number; every?: number; luck?: number; step?: number; hasty?: boolean; events?: boolean; owned?: string; keep?: number[]; founds?: boolean }

// The players' own chance, kept apart from the game's so that a different player does not get different weather.
function dice(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x9e3779b9) >>> 0
    let t = Math.imul(s ^ (s >>> 16), 0x21f0aaad)
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97)
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296
  }
}

// Sets a run up: the game, what is written down about it, and what the player does each second.
export function begin(plan: Plan) {
  wipe()
  reseed(plan.seed * 7919 + 17)
  const player = PLAYERS[plan.player]
  let play!: Play
  const record = new Record_(() => play, plan.every ?? 300)
  play = new Play({
    start: plan.start, luck: plan.luck, step: plan.step, hasty: plan.hasty, events: plan.events, opened: (terminal) => record.terminal(terminal), rested: (quiet) => record.quiet(quiet),
    // A famous harbour cannot be picked to begin with. To compare them all, any can be given to a new company here.
    prepare: plan.owned ? (game) => {
      for (const port of game.ports) port.owned = port.def.id === plan.owned
      game.active = game.ports.findIndex((port) => port.owned)
    } : undefined,
  })
  record.game(play.game)
  const mind: Mind = { roll: dice(plan.seed + 1000), signedAt: {}, now: 0, memo: {} }
  // `next` is when the player looks again.
  const clock = { next: player.every(mind) * mind.roll() }
  let heard: unknown = null
  let answerAt = Infinity
  // For the record alone: what is asked, whether the player answered, and whether the game has only just been opened.
  let lastAsked = ''
  let answered = false
  let fresh = false
  const saves: Record<number, string> = {}
  const second = () => {
    mind.now = play.played
    if (plan.keep?.includes(Math.round(play.played))) saves[Math.round(play.played)] = play.save()
    record.second(play)
    const { current } = play.events
    if (heard && !answered && current !== heard) record.log.push({ at: play.played, visit: record.visits, port: play.game.port.def.id, kind: 'lapsed', what: lastAsked, money: 0 })
    if (current && current !== heard) {
      record.log.push({ at: play.played, visit: record.visits, port: current.port.def.id, kind: fresh ? 'asked again' : 'asked', what: current.title, money: Math.round(current.port.money) })
      lastAsked = current.title
      answered = false
      heard = current
      answerAt = mind.roll() < player.alert ? play.played + 8 + mind.roll() * 32 : Infinity
    }
    if (current && play.played >= answerAt) {
      answerAt = Infinity
      const choice = player.answer(current, record.desk(play, current.port), mind)
      record.acts++
      record.log.push({ at: play.played, visit: record.visits, port: current.port.def.id, kind: 'event', what: `${current.title}: ${current.choices[choice].label.replace(/ \$.*/, '')}`, money: Math.round(current.port.money) })
      play.events.choose(choice)
      answered = true
    } else if (!current && heard) heard = null
    fresh = false
    if (play.played < clock.next) return
    clock.next = play.played + player.every(mind)
    record.looks++
    if (plan.founds ?? player.founds) {
      const sale = [...play.game.onSale].sort((a, b) => play.game.portPrice(a) - play.game.portPrice(b))[0]
      if (sale && play.game.canExpand(sale)) {
        const cash = play.game.portPrice(sale)
        play.expand(sale)
        record.did(sale, 'found', sale.def.id, { cash, permits: 0 })
      }
    }
    player.look(record.desk(play, play.terminal.port), mind)
    // Whoever has more than one port goes on to the next, and stays there until the next look.
    const { owned, port } = play.game
    if (owned.length > 1) play.travel(owned[(owned.indexOf(port) + 1) % owned.length])
  }
  return { play, record, mind, saves, clock, second, reopened: () => { heard = null; fresh = true } }
}

export function run(plan: Plan) {
  const { play, record, saves, clock, second, reopened } = begin(plan)
  const { turns } = HOURS[plan.hours]
  for (let turn = 0; play.elapsed < plan.length; turn++) {
    const [open, shut] = turns.length ? turns[turn % turns.length] : [Infinity, 0]
    // Someone who has just opened the game looks at it straight away.
    if (turn) clock.next = play.played + 5
    record.open(play)
    play.run(Math.min(open, plan.length - play.elapsed), second)
    record.shut(play)
    if (shut && play.elapsed < plan.length) {
      record.game(play.game)
      const before = play.earned
      play.close(Math.min(shut, plan.length - play.elapsed))
      record.by.offline += play.earned - before
      record.game(play.game)
      reopened()
    }
  }
  const { game } = play
  return {
    plan, saves, milestones: record.milestones, samples: record.samples, log: record.log, spent: record.spent, by: record.by,
    looks: record.looks, acts: record.acts, checks: record.checks, played: play.played, elapsed: play.elapsed, earned: play.earned, offline: play.offline,
    ports: game.owned.map((port) => ({
      id: port.def.id, money: port.money, permits: port.permits, stamps: port.stamps, rate: port.rate * 60, trust: port.reliability, stats: port.stats,
      levels: port.levels, contracts: port.contracts, yards: port.yards, staff: port.machines, payroll: game.payroll(port),
    })), company: game.company, wage: game.wageLevel, fleet: game.fleet.map(({ size, voyages, earned }) => ({ size, voyages, earned })),
  }
}
