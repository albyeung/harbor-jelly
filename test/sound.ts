// What holds for every company at every moment, whatever was pressed and however it is balanced. `docs/invariants.md` says why each does.
import { CARGO, CRANES_PER_BERTH, GANGS_PER_YARD, GOODS, STAMPS_PER_PERMIT, TOWN, UPGRADES, type Game, type Port } from '../src/sim/game'
import { BERTH_X } from '../src/sim/layout'
import { WARES_AT_ONCE } from '../src/sim/wares'

const sum = (list: number[]) => list.reduce((total, one) => total + one, 0)
const KINDS = [...UPGRADES, ...GOODS, ...TOWN]

// Numbers that are no numbers anywhere in what is saved. `JSON.stringify` would write them down as null, and the port would open broken.
export function broken(thing: unknown, path = ''): string[] {
  if (typeof thing === 'number') return Number.isFinite(thing) ? [] : [`${path} is ${thing}`]
  if (typeof thing !== 'object' || thing === null) return []
  return Object.entries(thing).flatMap(([key, value]) => broken(value, `${path}.${key}`))
}

function faultsOf(port: Port): string[] {
  const { levels, cranes, gangs, blocks, yards, contracts, stats, trade } = port
  const open = (berth: number) => berth <= levels.berth
  const berths = port.accounts.flatMap(({ berth }) => berth ?? [])
  const wrong: [boolean, string][] = [
    [cranes.length !== BERTH_X.length || gangs.length !== BERTH_X.length || yards.length !== BERTH_X.length, 'a berth is missing from a list'],
    [sum(cranes) !== 1 + levels.crane, `${sum(cranes)} cranes stand on the quay and ${1 + levels.crane} are counted`],
    [sum(gangs) !== port.works.length + levels.gang, `${sum(gangs)} gangs are at work and ${port.works.length + levels.gang} are counted`],
    [cranes.some((n, berth) => (open(berth) && yards[berth] === 'boxes' ? n < 1 || n > CRANES_PER_BERTH : n !== 0)), `cranes ${cranes} at yards ${yards}`],
    [gangs.some((n, berth) => (open(berth) && yards[berth] !== 'boxes' ? n < 1 || n > GANGS_PER_YARD : n !== 0)), `gangs ${gangs} at yards ${yards}`],
    [yards[0] !== 'boxes', 'the first berth takes no boxes'],
    [new Set(blocks).size !== blocks.length || blocks.some((block) => !port.plots.includes(block)), `blocks ${blocks}`],
    [new Set(contracts).size !== contracts.length || contracts.some((id) => !port.contract(id)), `lines ${contracts}`],
    [Object.values(port.homes).some((berth) => berth < 0 || berth >= BERTH_X.length), 'a line is kept for a berth that is not there'],
    [Object.keys(port.keels).some((berth) => yards[Number(berth)] !== 'shipyard'), 'a ship is on order where there is no shipyard'],
    [new Set(berths).size !== berths.length || berths.some((berth) => !open(berth)), `ships with an account at berths ${berths}`],
    [port.accounts.some(({ done, held, wait, berth }) => !(done >= 0 && done <= 1) || held < 0 || !(wait >= 0) || (berth === null && done > 0)), 'a ship further than can be'],
    [port.reliability < 0 || port.reliability > 100, `reliability ${port.reliability}`],
    [port.permits < 0 || !Number.isInteger(port.permits), `${port.permits} permits`],
    [port.stamps < 0 || port.stamps >= STAMPS_PER_PERMIT || !Number.isInteger(port.stamps), `${port.stamps} stamps`],
    [port.streak < 0, `a run of ${port.streak}`],
    [stats.share < 0 || stats.wages < 0 || stats.boxes < 0 || !Number.isInteger(stats.boxes), 'the record runs backwards'],
    [trade.in.length > WARES_AT_ONCE || trade.out.length > WARES_AT_ONCE || [...trade.in, ...trade.out].some((id) => !trade.owned.includes(id)), 'deals in a ware without a licence'],
    [!(port.appeal >= 1) || !(port.worth > 0) || (Object.keys(CARGO) as (keyof typeof CARGO)[]).some((cargo) => !(port.rateFor(cargo) > 0)), 'a box is worth nothing'],
  ]
  for (const { id } of KINDS) wrong.push([levels[id] < 0 || levels[id] > Math.max(port.maxLevel(id), 0) || !Number.isInteger(levels[id]), `${id} at ${levels[id]} of ${port.maxLevel(id)}`])
  return wrong.filter(([is]) => is).map(([, what]) => `${port.def.id}: ${what}`)
}

export function faults(game: Game): string[] {
  const { fleet, ports } = game
  const ids = fleet.map(({ id }) => id)
  return [
    ...broken({ company: game.company, wages: game.wageLevel, ports: ports.map((port) => port.toJSON()), fleet }),
    ...ports.flatMap(faultsOf),
    ...(game.company < 0 ? [`the company owes ${-game.company}`] : []),
    ...(new Set(ids).size !== ids.length ? ['two ships are one'] : []),
    ...fleet.filter((ship) => !ports.some(({ def, owned }) => owned && def.id === ship.at)).map((ship) => `${ship.name} is bound for ${ship.at}, which is not the player's`),
    ...fleet.filter((ship) => ship.handled < 0 || ship.handled > ship.aboard + game.capacity(ship) + 1e-6).map((ship) => `${ship.name} has had ${ship.handled} boxes handled of ${ship.aboard + game.capacity(ship)}`),
    ...fleet.filter((ship) => ship.aboard < 0 || ship.aboard > game.capacity(ship)).map((ship) => `${ship.name} has ${ship.aboard} boxes aboard`),
    ...(!game.port.owned ? ['the port on screen is not the player\'s'] : []),
  ]
}
