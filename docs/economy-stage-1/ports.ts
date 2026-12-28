// The eleven ports of stage 1. Each is a port of the proposal's own course (`../economy-proposal/runs/c-J-*.json.gz`), put together again from its list of
// purchases, with what the project adds. Nothing is chosen here that the README does not say.
import '../../test/playtest/browser'
import { start } from '../../bench/scenarios'
import { GOODS, UPGRADES, type Game, type Port } from '../../src/sim/game'
import { keeps } from '../../src/sim/economy'
import { outlook } from '../../src/sim/outlook'
import { WARE_SHARE, WARES, type WareId } from '../../src/sim/wares'
import candidate from '../economy-proposal/candidate.json'
import sound from './course-sound.json'
import amber from './course-amber.json'

const COURSE = { sound, amber } as Record<string, { what: string; day: number }[]>
export const CASES = ['sound-A', 'sound-B', 'sound-C', 'sound-D', 'sound-E', 'sound-F', 'amber-C', 'amber-D', 'amber-E', 'none', 'licences'] as const
export type Case = (typeof CASES)[number]
// What is judged: the port with it, the port without it, and what is bought in between.
export const PROJECTS: { name: string; from: Case; to: Case; buys: string[] }[] = [
  { name: 'Fourth dredging, Jelly Sound', from: 'sound-A', to: 'sound-B', buys: ['dredge'] },
  { name: 'Fifth dredging, Jelly Sound', from: 'sound-C', to: 'sound-D', buys: ['dredge'] },
  { name: 'Three crane drives, Jelly Sound', from: 'sound-D', to: 'sound-E', buys: ['craneSpeed', 'craneSpeed', 'craneSpeed'] },
  { name: 'Big loads and more sailings, Jelly Sound', from: 'sound-E', to: 'sound-F', buys: ['trailer', 'spreader', 'yardSpreader'] },
  { name: 'Fifth dredging, Amber', from: 'amber-C', to: 'amber-D', buys: ['dredge'] },
  { name: 'Three crane drives, Amber', from: 'amber-D', to: 'amber-E', buys: ['craneSpeed', 'craneSpeed', 'craneSpeed'] },
  { name: 'Church bells and paintings, Jelly Sound', from: 'none', to: 'licences', buys: ['bells', 'paintings'] },
]
const DEAR: WareId[] = ['bells', 'paintings']

function buy(port: Port, what: string): void {
  const [act, line] = what.split(' ')
  if (act === 'sign') port.contracts = [...port.contracts, line]
  else if (act === 'drop') port.contracts = port.contracts.filter((id) => id !== line)
  else if (act === 'sail') port.sailings[line] = (port.sailings[line] ?? 1) + (what.includes('-') ? -1 : 1)
  else { port.build({ id: act as never }); port.settle() }
}
const inTime = (o: ReturnType<typeof outlook>) => o.prompt / (o.prompt + o.late + o.diverted)
export const foretold = (game: Game) => { const o = outlook(game, game.port); return { keeps: keeps(o.pays, game.payroll(game.port)) * 60, inTime: inTime(o) } }
// A line at a time sails twice as often, the one that pays most first, while that pays by a thousandth and nine ships in ten leave in time: the planner's rule.
function sailOftener(game: Game): void {
  const { port } = game
  for (let top = foretold(game).keeps; ;) {
    let pick: { id: string; k: number } | null = null
    for (const id of port.contracts) if ((port.sailings[id] ?? 1) < 2) {
      const was = port.sailings
      port.sailings = { ...was, [id]: 2 }
      const { keeps: k, inTime: good } = foretold(game)
      if (good >= 0.9 && k > top * 1.001 && k > (pick?.k ?? 0)) pick = { id, k }
      port.sailings = was
    }
    if (!pick) return
    port.sailings = { ...port.sailings, [pick.id]: 2 }
    top = pick.k
  }
}

export function port(which: Case, seed: number): Game {
  const [at, stage] = which.includes('-') ? which.split('-') : ['sound', which]
  const course = COURSE[at], nth = (n: number) => course.map(({ what }, i) => (what === 'dredge' ? i : -1)).filter((i) => i >= 0)[n - 1]
  const until = stage === 'A' || stage === 'B' ? nth(4) : 'CDEF'.includes(stage) ? nth(5) : course.length
  const game = start({ about: '', port: at, prepare: (p) => {
    for (const { what } of course.slice(0, until)) buy(p, what)
    if (stage === 'B' || 'DEF'.includes(stage)) {
      // The dredging, and the lines the course's advice changed in the same moment.
      buy(p, 'dredge')
      for (const { what } of course.slice(until + 1)) { if (!/^(sign|drop) /.test(what)) break; buy(p, what) }
    }
    if (stage === 'E' || stage === 'F') for (let n = 0; n < 3; n++) buy(p, 'craneSpeed')
    if (stage === 'F') for (const what of ['trailer', 'spreader', 'yardSpreader']) buy(p, what)
    p.reliability = 100; p.streak = 10; p.money = 1e9
    if (stage === 'licences') p.trade = { owned: [...DEAR], in: [...DEAR], out: [...DEAR], clock: 0 }
  } }, seed)
  if (stage === 'F') sailOftener(game)
  // The better goods count for what they are worth on average, or luck with dear boxes would drown what is looked for. The risky wares keep their real worth.
  const one = game.port, real = one.worthOf.bind(one), risky = one.trade.in.length * WARE_SHARE
  const plain = (1 - risky + GOODS.reduce((sum, { id, pays }) => sum + one.share(id) * (pays - 1), 0)) / (1 - risky)
  one.worthOf = (color) => (WARES.some(({ livery }) => livery === color) ? real(color) : plain)
  return game
}
// What a project costs at the proposed prices (`patch.ts` has to have been imported first, with the candidate).
export function price(game: Game, buys: string[]): number {
  const { port: p } = game, was = { ...p.levels }
  let cash = 0
  for (const what of buys) {
    if (what in candidate.LICENCES) { cash += (candidate.LICENCES as Record<string, number>)[what] * p.size; continue }
    if (!UPGRADES.some(({ id }) => id === what)) throw new Error(what)
    cash += game.price(p, what as never).cash
    p.levels[what as 'dredge']++
  }
  Object.assign(p.levels, was)
  return cash
}
