// Holds the playtesting harness to the real game: what it leaves out must not change what happens, and what it writes
// down must add up. The long runs themselves are not tests: see `playtest/run.mjs`.
import { describe, expect, it } from 'vitest'
import type { Game } from '../src/sim/game'
import { reseed } from '../src/sim/random'
import { Play, type PlayOptions } from './harness'
import { run } from './playtest/session'
import { trial } from './playtest/trial'

const MINUTE = 60

// A young port that has something to do: two lines, a second crane and a few tractors, and ordinary hands to work them.
const young = (game: Game) => {
  const [port] = game.owned
  Object.assign(port.levels, { crane: 2, carrier: 4, craneSpeed: 2, carrierSpeed: 2 })
  port.contracts = port.def.contracts.slice(0, 2).map((c) => c.id)
}
const played = (minutes: number, options: PlayOptions = {}) => {
  reseed(11)
  const play = new Play({ prepare: young, ...options })
  play.run(minutes * MINUTE)
  return play
}
// Everything a port has come to, to compare two runs by.
const state = (play: Play) => JSON.stringify(play.game.owned.map((port) => [port.def.id, port.money, port.permits, port.stamps, port.reliability, port.rate, port.stats]))

describe('the playtesting harness', () => {
  it('gives the same run for the same seed, and another for another', () => {
    expect(state(played(10))).toBe(state(played(10)))
    reseed(12)
    const other = new Play({ prepare: young })
    other.run(10 * MINUTE)
    expect(state(other)).not.toBe(state(played(10)))
  })

  it('comes to the same when what is only for the eye is left out', () => {
    expect(state(played(10, { hasty: true }))).toBe(state(played(10, { hasty: false })))
  })

  it('puts a port that is bought to work, and keeps it over a save and a load', () => {
    const play = played(1)
    const { game } = play
    const port = game.ports[1]
    game.company = game.portPrice(port)
    const terminal = play.expand(port)!
    expect(terminal.port).toBe(port)
    expect(game.company).toBe(0)
    play.run(6 * MINUTE)
    const boxes = port.stats.boxes
    expect(boxes).toBeGreaterThan(0)
    play.close(0)
    expect(play.game.owned.length).toBe(2)
    expect(play.game.ports[1].stats.boxes).toBe(boxes)
    play.run(6 * MINUTE)
    expect(play.game.ports[1].stats.boxes).toBeGreaterThan(boxes)
  })

  it('goes from port to port as the game does: one at work, the others numbers that go on earning', () => {
    const play = played(6)
    const { game } = play
    const [home, other] = game.ports
    game.company = game.portPrice(other)
    play.expand(other)
    expect([...play.quiet.keys()]).toEqual([home])
    const { earned } = home.stats
    play.run(5 * MINUTE)
    expect(home.stats.earned).toBeGreaterThan(earned)
    const before = play.earned
    play.travel(home)
    // Going there is worth nothing by itself.
    expect(play.earned).toBe(before)
    expect(play.terminal.port).toBe(home)
    expect([...play.quiet.keys()]).toEqual([other])
  })

  it('plays a save on in the same way every time', () => {
    const save = played(10).save()
    const on = () => {
      const play = new Play({ from: { save, away: 0 } })
      play.run(5 * MINUTE)
      return state(play)
    }
    expect(on()).toBe(on())
  })

  it('pays half the going rate for time away, for eight hours at most, and gives no permits', () => {
    const save = played(20).save()
    const away = (seconds: number) => {
      const play = new Play({ from: { save, away: 0 } })
      const [port] = play.game.owned
      const { rate, permits, stamps, stats: { earned } } = port
      play.close(seconds)
      const [after] = play.game.owned
      expect([after.permits, after.stamps]).toEqual([permits, stamps])
      return (after.stats.earned - earned) / rate
    }
    expect(away(60)).toBe(0)
    expect(away(3600)).toBeCloseTo(1800, -1)
    expect(away(8 * 3600)).toBeCloseTo(4 * 3600, -1)
    expect(away(48 * 3600)).toBeCloseTo(4 * 3600, -1)
  })

  it('settles a decision nobody answers with its safe choice', () => {
    reseed(3)
    const play = new Play({ prepare: young })
    let title = ''
    let left = 0
    for (let minute = 0; minute < 20 && !title; minute++) play.run(MINUTE, () => {
      const { current } = play.events
      if (current && !title) title = current.title
    })
    expect(title).not.toBe('')
    while (play.events.current && left < 20) play.run(MINUTE, () => void 0), left++
    expect(play.events.current).toBeNull()
  })

  it('starts a trial from a save of a busy port', () => {
    // The port rehearses for a moment as it opens, boxes and all, before there is anything to keep a record of.
    const save = played(30).save()
    const { marks } = trial({ name: 'busy', arm: 'nothing', seed: 1, changes: [], save, warm: 60, length: 600, every: 300 })
    expect(marks.map(({ at }) => at)).toEqual([300, 600])
    expect(marks[1].earned).toBeGreaterThan(0)
  })

  it('leaves the player\'s own save alone', () => {
    localStorage.setItem('harbor-jelly-save-v2', 'theirs')
    played(2)
    expect(localStorage.getItem('harbor-jelly-save-v2')).toBe('theirs')
  })
})

describe('the record of a run', () => {
  const result = run({ player: 'advice', hours: 'visits', seed: 2, length: 8 * 3600 })

  it('puts every dollar down to what brought it', () => {
    const sources = Object.values(result.by).reduce((sum, amount) => sum + amount, 0)
    expect(sources).toBeCloseTo(result.earned, 3)
    expect(result.by.offline).toBeCloseTo(result.offline, 3)
  })

  it('keeps the time played apart from the time gone by', () => {
    expect(result.elapsed).toBe(8 * 3600)
    expect(result.played).toBeLessThan(result.elapsed)
    for (const { played, elapsed } of Object.values(result.milestones)) expect(played).toBeLessThanOrEqual(elapsed)
  })

  it('has the player press only what can be pressed', () => {
    for (const { kind, cash, money } of result.log) if (kind === 'buy' && cash) expect(money).toBeGreaterThanOrEqual(0)
    expect(result.log.length).toBeGreaterThan(0)
  })
})
