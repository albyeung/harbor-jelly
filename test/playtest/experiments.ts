// The matched trials of the audit, as lists of plans for `trial.ts`. Each asks one question of one and the same port:
//
//   node test/playtest/run.mjs --experiment=overload --out=overload.jsonl
//   node test/playtest/compare.mjs overload.jsonl
//
// Those that go on from earlier runs take them from `--runs=<file>` (made with `run.mjs`).
import './browser'
import { reseed } from '../../src/sim/random'
import type { UpgradeId } from '../../src/sim/game'
import { Play } from '../harness'
import { CHAIN, Desk } from './desk'
import type { Change, Trial } from './trial'

interface Run { plan: { player: string; seed: number }; saves: Record<string, string>; samples: { played: number; trust: number; lines: number; allRate: number }[] }
type Arms = Record<string, Partial<Trial>>
const buy = (...ids: UpgradeId[]): Change[] => ids.map((id) => ({ buy: id }))
const times = (n: number, id: UpgradeId) => buy(...Array.from({ length: n }, () => id))
const spread = (base: Omit<Trial, 'arm' | 'seed' | 'changes'>, arms: Arms, seeds: number): Trial[] =>
  Object.entries(arms).flatMap(([arm, what]) => Array.from({ length: seeds }, (_, i) => ({ changes: [], ...base, ...what, arm, seed: i + 1 })))
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

export const EXPERIMENTS: Record<string, (runs: Run[]) => Trial[]> = {
  // A port with one berth and two or three lines, at every pair of crane and tractor speeds: where does it stop keeping up?
  overload: () => [['feeder', 'intra'], ['feeder', 'skerry'], ['feeder', 'intra', 'skerry']].flatMap((lines) => seeds(7).flatMap((n) => {
    const v = n - 1
    const levels = { crane: 2, carrier: 5, yardCrane: Math.max(0, v - 2), craneSpeed: v, carrierSpeed: v, gate: 2, stackHeight: 1 }
    return spread({ name: lines.join('+'), setup: { levels, lines, trust: 75, cash: 0 }, warm: 300, length: 5400, every: 1800 }, { [`speed ${v}`]: {} }, 6)
  })),

  // What each first purchase does for a port that has just opened, with its one line and with two.
  first: () => [['feeder'], ['feeder', 'intra']].flatMap((lines) => {
    const arms: Arms = { nothing: {} }
    for (const id of ['crane', 'craneSpeed', 'carrier', 'carrierSpeed', 'yardBlock', 'stackHeight', 'yardCrane', 'gate', 'truckSpeed', 'tug', 'dredge', 'dispatch', 'berth'] as const) {
      arms[`${id} +1`] = { changes: buy(id) }
      if (!['berth', 'dredge', 'dispatch', 'crane'].includes(id)) arms[`${id} +3`] = { changes: times(3, id) }
    }
    arms['crane + tractor'] = { changes: buy('crane', 'carrier') }
    arms['both speeds +1'] = { changes: buy('craneSpeed', 'carrierSpeed') }
    arms['both speeds +3'] = { changes: [...times(3, 'craneSpeed'), ...times(3, 'carrierSpeed')] }
    arms['crane + tractor, both speeds +3'] = { changes: [...buy('crane', 'carrier'), ...times(3, 'craneSpeed'), ...times(3, 'carrierSpeed')] }
    return spread({ name: lines.join('+'), setup: { lines }, warm: 60, length: 3600, every: 900 }, arms, 8)
  }),

  // When should a new port take its second line? The same careful player, told to sign nothing for a while.
  second: () => ['sound', 'amber', 'malaga'].flatMap((port) => spread({ name: port, setup: { port }, warm: 1, length: 10800, every: 1800, player: 'careful' }, {
    'when its card says': {}, 'after 10 min': { unsigned: 600 }, 'after 20 min': { unsigned: 1200 }, 'after 30 min': { unsigned: 1800 }, 'after 45 min': { unsigned: 2700 }, 'after 60 min': { unsigned: 3600 },
  }, 12)),

  // Every step on offer, every line worth signing, every kind of yard and a ship given for nothing, each by itself, with nobody
  // playing on. From runs made with "keep": [1800, 5400, 14400]. They go on from saves, so the queue starts empty.
  upgrades: (runs) => runs.filter(({ plan }) => plan.seed <= 3).flatMap(({ plan, saves }) => Object.entries(saves).flatMap(([t, save]) => {
    reseed(5)
    const play = new Play({ from: { save, away: 0 }, events: false })
    play.run(600)
    const [port] = play.game.owned
    const desk = new Desk(play, port, () => {})
    const late = t === '14400'
    const arms: Arms = { nothing: {} }
    for (const id of CHAIN) if (desk.open(id) && play.game.cost(port, id) < Math.max(3000, desk.gross * 240)) arms[id] = { changes: buy(id) }
    for (const { id } of desk.signable.sort((a, b) => desk.value(b) - desk.value(a)).slice(0, 2)) arms[`sign ${id}`] = { changes: [{ sign: id }] }
    if (late && port.levels.berth < 3) for (const works of ['shipyard', 'repair', 'navy', 'ferry'] as const) arms[`found ${works}`] = { changes: [{ found: works }] }
    if (late) for (const ship of ['feeder', 'panamax'] as const) arms[`own ${ship}`] = { changes: [{ ship }] }
    return spread({ name: `${plan.player} ${plan.seed} at ${Number(t) / 60} min`, save, warm: 600, length: 3000, every: 600 }, arms, 4)
  })),

  // Room without a line to fill it, a line without the room, and the two together.
  together: () => (['advice', 'enthusiast'] as const).flatMap((player) => seeds(6).flatMap((seed) => [60, 240].flatMap((m) => {
    const sign: Change = { sign: '$best' }
    const arms: Arms = {
      nothing: {}, 'best line': { changes: [sign] }, berth: { changes: buy('berth') }, 'berth + best line': { changes: [...buy('berth'), sign] },
      'both speeds': { changes: buy('craneSpeed', 'carrierSpeed') }, 'both speeds + best line': { changes: [...buy('craneSpeed', 'carrierSpeed'), sign] },
      ...(m === 240 && {
        'goods +1': { changes: buy('cars') }, 'goods +3': { changes: times(3, 'cars') }, trailer: { changes: buy('trailer') }, 'trailer + spreader': { changes: buy('trailer', 'spreader') },
        'crane speed': { changes: buy('craneSpeed') }, 'town +1': { changes: buy('homes') },
        'berth, crane, 3 tractors + best line': { changes: [...buy('berth', 'crane', 'carrier', 'carrier', 'carrier'), sign] },
      }),
    }
    return spread({ name: `${player} ${seed} at ${m} min`, prior: { player, seed, until: m * 60 }, warm: 1, length: 5400, every: 1800 }, arms, 3)
  }))),

  // A present of ten minutes' takings or of permits, to a player who plays on: which purse was short?
  purse: (runs) => runs.filter(({ plan }) => ['advice', 'enthusiast'].includes(plan.player) && plan.seed <= 6).flatMap(({ plan: { player, seed }, samples }) => [30, 90, 240].flatMap((m) => {
    const cash = samples.find(({ played }) => played === m * 60)!.allRate * 10
    const give = (what: { cash?: number; permits?: number }) => ({ changes: [{ give: what }] })
    return spread({ name: `${player} ${seed} at ${m} min`, prior: { player, seed, until: m * 60 }, warm: 1, length: 7200, every: 1800, player },
      { nothing: {}, 'cash, 10 min of takings': give({ cash }), '3 permits': give({ permits: 3 }), both: give({ cash, permits: 3 }) }, 2)
  })),

  // Is it the same port that opens again? Closed for no time at all, against left open, with nobody at it afterwards.
  reopen: () => ['advice', 'careful', 'enthusiast', 'optimizer'].flatMap((player) => seeds(8).flatMap((seed) => [15, 60, 180].flatMap((m) =>
    spread({ name: `${player} ${seed} at ${m} min`, prior: { player, seed, until: m * 60 }, warm: 1, length: 3600, every: 300 }, { nothing: {}, 'closed and reopened': { changes: [{ reopen: true }] } }, 2)))),

  // Whether it matters to a ship that somebody looks. Four ports at work with ships of the company's own, strikes and ships off the timetable:
  // the player stays at one of them, so that the other three are never seen, or goes from port to port. "Singles" in the results says how each
  // of those ships fared, port by port (`company.ts`, `singles.mjs`).
  looking: () => {
    const ports = ['malaga', 'rotterdam', 'sound', 'amber']
    return (['room', 'crowded'] as const).flatMap((load) => [0, 600].flatMap((strikes) => {
      const at = (start: string, rounds = 0) => ({ company: { ports, start, load, fleet: 2, strays: 240, strikes, rounds } })
      return spread({ name: `${load}${strikes ? ', strikes' : ''}`, warm: 600, length: 7200, every: 3600 }, {
        ...Object.fromEntries(ports.map((port) => [`stays at ${port}`, at(port)])),
        ...Object.fromEntries([60, 300, 900].map((rounds) => [`goes on every ${rounds} s`, at('malaga', rounds)])),
      }, 4)
    }))
  },

  // Ports that have been below 40% for twenty minutes, with the ships still in the queue: what gets them out?
  collapse: (runs) => {
    const taken: Record<string, number> = {}
    return runs.flatMap(({ plan: { player, seed }, samples }) => {
      if (!['spectator', 'novice', 'stubborn', 'rule'].includes(player) || (taken[player] ?? 0) >= 4) return []
      let from: number | null = null
      for (const { played: until, trust, lines } of samples) {
        if (trust >= 40 || lines < 2) from = null
        else if (until - (from ??= until) >= 1200) {
          taken[player] = (taken[player] ?? 0) + 1
          return spread({ name: `${player} ${seed} at ${until / 60} min`, prior: { player, seed, until }, warm: 1, length: 7200, every: 1200 }, {
            nothing: {}, 'good standing back': { changes: [{ trust: 80 }] }, 'closed and reopened': { changes: [{ reopen: true }] }, 'drop the last line': { changes: [{ drop: '$last' }] },
            'drop it, sign it again 20 min on': { changes: [{ drop: '$last' }], later: { at: 1200, changes: [{ sign: '$last' }] } },
            'crane speed +1': { changes: buy('craneSpeed') }, 'tractor speed +1': { changes: buy('carrierSpeed') }, 'both speeds +1': { changes: buy('craneSpeed', 'carrierSpeed') },
            'then plays as advice': { player: 'advice' }, 'then plays as rule': { player: 'rule' },
          }, 3)
        }
      }
      return []
    })
  },
}
