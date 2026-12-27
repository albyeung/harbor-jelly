// Holds the playtesting harness to the real game: what it leaves out must not change what happens, and what it writes
// down must add up. The long runs themselves are not tests: see `playtest/run.mjs`.
import { describe, expect, it, vi } from 'vitest'
import { PORTS, type Game } from '../src/sim/game'
import { reseed } from '../src/sim/random'
import { Terminal } from '../src/sim/terminal'
import { Play, type PlayOptions } from './harness'
import { ALONE } from './playtest/alone'
import { Desk } from './playtest/desk'
import { Reader } from './playtest/reader'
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
    const { pays } = play.quiet.get(home)!.outlook
    play.travel(home)
    // Going there is worth nothing by itself: a resting port is paid once a second, and only what it had earned since is settled.
    const settled = play.earned - before
    expect(settled).toBeGreaterThanOrEqual(0)
    expect(settled).toBeLessThan(pays)
    expect(play.terminal.port).toBe(home)
    expect([...play.quiet.keys()]).toEqual([other])
    // Nor is going to and fro while no time goes by.
    const back = play.earned
    for (const port of [other, home, other, home]) play.travel(port)
    expect(play.earned).toBe(back)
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

  it('pays half the steady pace for time away, for eight hours at most, and gives no permits', () => {
    const save = played(20).save()
    const away = (seconds: number) => {
      const play = new Play({ from: { save, away: 0 } })
      const [port] = play.game.owned
      const { permits, stamps, stats: { earned } } = port
      play.close(seconds)
      const [after] = play.game.owned
      expect([after.permits, after.stamps]).toEqual([permits, stamps])
      return (after.stats.earned - earned) / after.steady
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

  it('keeps the hour, the wait for the next decision and one still to be answered while the game is closed', () => {
    reseed(3)
    const play = new Play({ prepare: young })
    play.run(MINUTE)
    const { time, deciding } = play.game
    play.close(3600)
    expect(play.game.time).toBeCloseTo(time, 6)
    expect(play.game.deciding.next).toBeCloseTo(deciding.next!, 6)

    for (let second = 0; second < 20 * MINUTE && !play.events.current; second++) play.run(1)
    const { title } = play.events.current!
    const about = play.events.current!.port.def.id
    const left = play.events.expires - play.game.time
    // The player goes to another port and closes the game there, with the question still open.
    const other = play.game.ports.find((port) => !port.owned)!
    play.game.company = play.game.portPrice(other)
    play.expand(other)
    play.close(3600)
    play.run(1)
    expect(play.game.port.def.id).toBe(other.def.id)
    expect(play.events.current?.title).toBe(title)
    expect(play.events.current?.port.def.id).toBe(about)
    expect(play.events.expires - play.game.time).toBeCloseTo(left - 1, 3)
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

  it('says how the port stood at both ends of every check-in', () => {
    // Four a day, the first at once and six hours apart: two in eight hours.
    expect(result.checks).toHaveLength(2)
    for (const [k, { from, to }] of result.checks.entries()) {
      expect(to!.played - from.played).toBeCloseTo(15 * MINUTE, 0)
      expect(from.elapsed - to!.elapsed).toBeCloseTo(-15 * MINUTE, 0)
      // On a later one the advice may be to save.
      if (!k) expect(result.log.filter(({ visit }) => visit === 1).length).toBeGreaterThan(0)
    }
    expect(result.checks[1].from.earned).toBeGreaterThan(result.checks[0].to!.earned)
    expect(result.log.every(({ visit }) => visit === 1 || visit === 2)).toBe(true)
  })
})

describe('what a player reads on the screen', () => {
  const told = (index: number, text: string) => {
    const port = { def: PORTS[index] } as never
    const play = { terminal: { port, diagnosis: () => ({ text, act: undefined, full: false }) } } as never
    return new Reader(play, port, () => {}).advice()
  }

  it('takes the line the advice names, and no other', () => {
    for (const [index, { contracts }] of PORTS.entries()) for (const { id, line } of contracts) {
      expect(told(index, `There is room for another line. ${line} would fit best.`)).toMatchObject({ kind: 'sign', line: id })
    }
  })
})

describe('players who measure the advice from outside', () => {
  it.each(Object.entries(ALONE))('%s never hears it, nor what the averages say a line would bring', (name, player) => {
    const heard = (['diagnosis', 'prospect'] as const).map((what) => vi.spyOn(Terminal.prototype, what).mockImplementation(() => { throw new Error(`${name} heard ${what}`) }))
    let did = 0
    try {
      reseed(3)
      const play = new Play()
      const mind = { roll: () => 0.5, signedAt: {}, now: 0, memo: {} }
      play.run(40 * MINUTE, () => {
        mind.now = play.played
        if (Math.round(play.played) % 60 === 0) player.look(new Desk(play, play.terminal.port, () => did++), mind)
      })
    } finally { for (const one of heard) one.mockRestore() }
    if (name !== 'idle') expect(did).toBeGreaterThan(5)
  })
})
