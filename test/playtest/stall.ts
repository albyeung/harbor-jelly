// Do later ports stall because of how a player goes round them? Companies the advice follower had built in three workdays, each with a second port that
// had stopped growing, are put together again from their records and played on for some hours. The player and the number of looks are the same: only how
// many looks in a row a port gets differs. One line of JSON a trial, by `run.mjs --worker=stall.ts --plans=<file>`.
import './browser'
import { wipe } from './browser'
import { reseed } from '../../src/sim/random'
import type { Game, Port, UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
import { Play } from '../harness'
import { Desk } from './desk'
import { PLAYERS, type Mind } from './players'

interface Entry { port: string; kind: string; what: string }
interface Kept { id: string; money: number; permits: number; stamps: number; rate: number; trust: number; levels: Record<UpgradeId, number>; contracts: string[]; stats: Port['stats'] }
export interface Stall { from: number; seed: number; stay: number; minutes: number; wage: number; ports: Kept[]; log: Entry[] }

function rebuild(game: Game, { ports, log, wage }: Stall): string[] {
  const wrong: string[] = []
  game.wageLevel = wage
  for (const kept of ports) {
    const port = game.ports.find(({ def }) => def.id === kept.id)!
    port.owned = true
    for (const { kind, what } of log.filter((e) => e.port === kept.id)) {
      port.money = 1e12
      port.permits = 999
      const [line, by] = what.split(' ')
      if (kind === 'buy') game.buy(port, what as UpgradeId)
      else if (kind === 'sign') { if (!port.contracts.includes(line)) port.contracts.push(line) }
      else if (kind === 'drop') game.cancel(port, what)
      else if (kind === 'sail') game.setSailings(port, line, (port.sailings[line] ?? 1) + (by === '+' ? 1 : -1))
    }
    for (const [id, n] of Object.entries(kept.levels)) if (port.levels[id as UpgradeId] !== n) wrong.push(`${kept.id} ${id} ${port.levels[id as UpgradeId]} for ${n}`)
    if ([...port.contracts].sort().join() !== [...kept.contracts].sort().join()) wrong.push(`${kept.id} lines`)
    Object.assign(port, { money: kept.money, permits: kept.permits, stamps: kept.stamps, rate: kept.rate / 60, reliability: kept.trust, stats: { ...kept.stats } })
  }
  game.active = game.ports.findIndex(({ def }) => def.id === ports[0].id)
  return wrong
}

export function stall(plan: Stall) {
  wipe()
  reseed(plan.seed * 7919 + plan.from)
  let wrong: string[] = []
  const play = new Play({ start: 'sound', luck: plan.seed, prepare: (game) => { wrong = rebuild(game, plan) } })
  const { game } = play
  let s = plan.seed * 7 + 5
  const mind: Mind = { roll: () => (s = (s * 48271) % 2147483647) / 2147483647, signedAt: {}, now: 0, memo: {} }
  const looks: { at: number; port: string; here: number; kind: string; text: string; did: string[]; cash: number; permits: number; short: string | null }[] = []
  const trace: { at: number; ports: { able: number; rate: number; lines: number; trust: number; money: number; permits: number }[] }[] = []
  let inRow = 0
  let came = 0
  const note = () => trace.push({ at: play.played / 60, ports: game.owned.map((port) => ({ able: Math.round(outlook(game, port).pays * 60), rate: Math.round(port.rate * 60), lines: port.contracts.length, trust: Math.round(port.reliability), money: Math.round(port.money), permits: port.permits })) })
  note()
  play.run(plan.minutes * 60, () => {
    if (play.played % 900 === 0) note()
    if (play.played % 60) return
    mind.now = play.played
    const { port } = play.terminal
    const did: string[] = []
    const desk = new Desk(play, port, (kind, what) => did.push(`${kind} ${what}`))
    const advice = desk.advice()
    const next = advice.kind === 'buy' ? desk.cheapest(advice.ids) : null
    const short = next ? desk.short(next) : advice.kind === 'buy' ? 'max' : null
    PLAYERS.advice.look(desk, mind)
    looks.push({ at: play.played / 60, port: port.def.id, here: play.played - came, kind: advice.kind, text: advice.text, did, cash: Math.round(port.money), permits: port.permits, short })
    if (++inRow < plan.stay) return
    inRow = 0
    came = play.played
    const { owned } = game
    play.travel(owned[(owned.indexOf(port) + 1) % owned.length])
  })
  const { log: _log, ports: _ports, ...about } = plan
  return { plan: about, wrong, looks, trace, end: game.owned.map((port) => ({ id: port.def.id, levels: port.levels, contracts: port.contracts, sailings: port.sailings })) }
}

declare const process: { on: (event: 'message', heard: (plan: Stall) => void) => void; send?: (message: unknown) => void }
process.on('message', (plan) => { const began = performance.now(); process.send!({ ...stall(plan), seconds: (performance.now() - began) / 1000 }) })
process.send?.('ready')
