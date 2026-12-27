// What it takes a port to get over something. A port that a player has built up is spoilt in one way or another and left like that for a while; then
// somebody comes back to it, or nobody does. One line of JSON a trial, played by `run.mjs --worker=recover.ts --plans=<file>`.
import './browser'
import type { Port } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
import { HOURS, type Mind } from './mind'
import { PLAYERS } from './players'
import { begin } from './session'

export interface Recovery {
  // The port: as this player had it after so many minutes with the game left open.
  prior: { player: string; seed: number; until: number }
  // `lines`: the two biggest lines on offer are signed. `debt`: the purse is ten minutes' takings below nothing. `none`: nothing is done to it.
  harm: 'lines' | 'debt' | 'none'
  // Minutes it is left as it is before anyone comes.
  alone: number
  who: string | null
  hours: string
  // Minutes of play, and of time gone by, that are watched after that.
  played: number; elapsed: number
}

const well = (port: Port) => port.reliability >= 80 && port.money >= 0
export function recover(plan: Recovery) {
  const { play, record, second } = begin({ hours: 'always', length: 0, player: plan.prior.player, seed: plan.prior.seed })
  play.run(plan.prior.until * 60, second)
  // Nothing rare is to come in between, so that what is seen follows from the harm and from who comes.
  play.options.events = false
  const first = () => play.game.owned[0]
  if (play.game.port !== first()) play.travel(first())
  const able = () => outlook(play.game, first()).pays * 60
  const before = { able: able(), trust: first().reliability, lines: first().contracts.length }
  const signed: string[] = []
  if (plan.harm === 'lines') {
    const port = first()
    const size = (id: string) => { const c = port.contract(id); return (c.unload + c.load) / port.every(c) }
    for (const { id } of port.def.contracts.filter((c) => port.canSign(c.id)).sort((a, b) => size(b.id) - size(a.id)).slice(0, 2)) {
      play.game.sign(port, id)
      signed.push(id)
    }
    if (!signed.length) return { plan, cannot: 'no line on offer', before }
  }
  if (plan.harm === 'debt') first().money = -Math.round(Math.max(20, before.able) * 10)
  play.run(plan.alone * 60)
  const came = { played: play.played, elapsed: play.elapsed, trust: first().reliability, able: able(), money: Math.round(first().money) }
  let s = plan.prior.seed * 7 + 5
  const mind: Mind = { roll: () => (s = (s * 48271) % 2147483647) / 2147483647, signedAt: {}, now: 0, memo: {} }
  const player = plan.who === null ? null : PLAYERS[plan.who]
  const { turns } = HOURS[plan.hours]
  // Well again is in good standing and out of debt for a quarter of an hour on end; it is put down to the moment that began.
  let since: { played: number; elapsed: number } | null = null
  let healed: { played: number; elapsed: number; visit: number } | null = null
  let grown: { played: number; elapsed: number; visit: number } | null = null
  let next = 0
  let visit = 0
  const watched = () => ({ played: play.played - came.played, elapsed: play.elapsed - came.elapsed })
  const trace: { at: number; trust: number; able: number; lines: number; money: number }[] = []
  const tick = () => {
    const now = watched()
    if (player && now.played >= next) {
      next = now.played + player.every(mind)
      mind.now = now.played
      if (play.terminal.port === first()) player.look(record.desk(play, first()), mind)
    }
    if (!well(first())) since = null
    else if (now.played - (since ??= now).played >= 900) healed ??= { ...since, visit }
    if (now.played % 300 === 0) {
      if (healed && able() >= before.able * 1.1) grown ??= { ...now, visit }
      if (now.played % 900 === 0) trace.push({ at: now.played / 60, trust: Math.round(first().reliability), able: Math.round(able()), lines: first().contracts.length, money: Math.round(first().money) })
    }
  }
  while (watched().played < plan.played * 60 && watched().elapsed < plan.elapsed * 60) {
    const [open, shut] = turns.length ? turns[visit % turns.length] : [Infinity, 0]
    visit++
    if (visit > 1) next = watched().played + 5
    play.run(Math.min(open, plan.played * 60 - watched().played, plan.elapsed * 60 - watched().elapsed), tick)
    if (shut && watched().elapsed < plan.elapsed * 60) play.close(Math.min(shut, plan.elapsed * 60 - watched().elapsed))
  }
  return { plan, signed, before, came, healed, grown, visits: visit, end: { ...watched(), trust: first().reliability, able: able(), lines: first().contracts.length, money: Math.round(first().money) }, trace }
}

declare const process: { on: (event: 'message', heard: (plan: Recovery) => void) => void; send?: (message: unknown) => void }
process.on('message', (plan) => process.send!(recover(plan)))
process.send?.('ready')
