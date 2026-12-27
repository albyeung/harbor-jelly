// Today's economy put into words: what everything costs, what everything pays and what the advice says at a few fixed ports. Asked of the game in
// the way the panel asks, so it says nothing of how the answer is come by. `test/economy.test.ts` compares it with what is kept in `today/`.
import { Advisor, type Step } from '../../src/sim/advice'
import { CATS, LEVELS, LEVEL_KINDS, SIGHTS, SIGHT_STAGES, thing } from '../../src/sim/city'
import { Events, type PortEvent, type Site } from '../../src/sim/events'
import {
  CARGO, ENGINES, FITS, GOODS, Game, HOLDS, PORTS, SAILINGS, TOWN, UPGRADES, WORKS, type CargoId, type Design, type Industry, type Port, type Price,
  type UpgradeId, type Works,
} from '../../src/sim/game'
import { BERTH_X } from '../../src/sim/layout'
import { outlook, steady } from '../../src/sim/outlook'
import { reseed } from '../../src/sim/random'
import { Terminal } from '../../src/sim/terminal'
import { WARES } from '../../src/sim/wares'
import type { Water } from '../../src/water'
import { SCENARIOS, start, type Scenario } from '../../bench/scenarios'

// Nine figures are more than anybody pays by, and the same on every machine.
const figure = (n: number): string => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(9))))
const row = (name: string, values: (string | number)[]): string => `${name.padEnd(34)} ${values.map((one) => (typeof one === 'number' ? figure(one) : one)).join(' ')}`
const price = ({ cash, permits }: Price): string => figure(cash) + (permits ? `+${permits}p` : '')
const upTo = (n: number): number[] => Array.from({ length: n }, (_, k) => k)
const alone = (id: string): { game: Game; port: Port } => {
  const game = start({ about: '', port: id, prepare: () => {} })
  return { game, port: game.port }
}
const sight = (port: Port, id: string, stage: number): void => {
  port.city!.things = port.city!.things.filter(({ style }) => style !== id)
  if (stage) port.city!.things.push({ ...thing('sights', 0, id), stage })
}

export function prices(): string {
  const lines: string[] = []
  for (const { id } of PORTS) {
    const { game, port } = alone(id)
    lines.push('', `# ${id}: opens with ${figure(port.money)}, trade ${figure(port.size)} times the smallest`)
    for (const { id: what, max } of [...UPGRADES, ...GOODS, ...TOWN] as { id: UpgradeId; max: number }[]) {
      const was = port.levels[what]
      const steps = Math.max(max, what === 'dredge' ? port.maxLevel(what) : 0)
      lines.push(row(what, upTo(steps).map((n) => {
        port.levels[what] = n
        return price(game.price(port, what))
      })))
      port.levels[what] = was
    }
    lines.push(row('licences', WARES.map((ware) => price(game.licencePrice(port, ware)))))
    for (const works of Object.keys(WORKS) as Works[]) {
      lines.push(row(`found ${works}`, upTo(BERTH_X.length - 1).map((n) => {
        port.levels.berth = n
        return price(game.foundPrice(port, works))
      })))
    }
    for (const industry of ['boxes', ...Object.keys(WORKS)] as Industry[]) {
      lines.push(row(`turn over to ${industry}`, upTo(BERTH_X.length - 1).map((n) => price(game.convertPrice(port, n + 1, industry)))))
    }
    if (!port.city) continue
    for (const stage of [0, 1, 2]) {
      sight(port, 'alcazaba', stage)
      const after = stage ? `, alcazaba ${stage}` : ''
      for (const kind of LEVEL_KINDS) {
        lines.push(row(`town ${kind}${after}`, upTo(LEVELS[kind].max - 1).map((n) => {
          port.city!.levels[kind] = n + 1
          return price(game.levelPrice(port, kind))
        })))
        port.city.levels[kind] = 1
      }
      for (const { id: which } of SIGHTS.filter((one) => one.id !== 'alcazaba')) {
        lines.push(row(`sight ${which}${after}`, upTo(SIGHT_STAGES).map((n) => {
          sight(port, which, n)
          return price(game.sightPrice(port, which))
        })))
        sight(port, which, 0)
      }
      lines.push(row(`sight alcazaba${after}`, [price(game.sightPrice(port, 'alcazaba'))]))
      lines.push(row(`cats${after}`, CATS.map((cat) => price(game.catPrice(port, cat)))))
      lines.push(row(`crane drives${after}`, upTo(15).map((n) => {
        port.levels.craneSpeed = n
        return price(game.price(port, 'craneSpeed'))
      })))
      port.levels.craneSpeed = 0
    }
  }
  lines.push('', '# the same everywhere')
  const { game } = alone('sound')
  lines.push(row('move a crane', [price(game.movePrice)]))
  for (const size of Object.keys(HOLDS) as Design['size'][]) for (const engine of ENGINES.keys()) {
    lines.push(row(`ship ${size}, ${ENGINES[engine].name}`, (Object.keys(FITS) as CargoId[]).map((fit) => {
      const design: Design = { name: '', hull: '', size, engine, fit }
      return `${price(game.shipPrice(design))}/${figure(game.shipWork(design))}s/${figure(game.capacity(design))} boxes`
    })))
  }
  lines.push('', '# founding a port, by how many there are already')
  for (const def of PORTS) {
    const company = new Game()
    const port = company.ports.find((one) => one.def === def)!
    lines.push(row(def.id, upTo(company.ports.length).map((n) => {
      company.ports.forEach((one, k) => (one.owned = k <= n))
      return company.portPrice(port)
    })))
  }
  return lines.join('\n').trimStart() + '\n'
}

// A port with something of everything that pays, wherever it is.
const grown = (port: string, share = 0.6): Scenario => ({
  about: '', port, prepare: (one) => {
    for (const { id } of [...UPGRADES, ...GOODS]) one.levels[id] = Math.round(one.maxLevel(id) * share)
    one.levels.berth = 2
    one.levels.dredge = one.maxLevel('dredge')
    for (const { id } of UPGRADES) one.levels[id] = Math.min(one.levels[id], one.maxLevel(id))
    if (one.city) for (const kind of LEVEL_KINDS) one.city.levels[kind] = 3
    else for (const { id } of TOWN) one.levels[id] = 3
    one.contracts = one.def.contracts.slice(0, 7).map(({ id }) => id)
    one.levels.trailer = 1
  },
})
const EVERYWHERE: Record<string, Scenario> = { ...SCENARIOS, ...Object.fromEntries(PORTS.flatMap(({ id }) => [[`${id} early`, { ...SCENARIOS.middling, port: id }], [`${id} grown`, grown(id)]])) }

function events(lines: string[]): void {
  type Maker = (site: Site) => PortEvent
  for (const [money, staged] of [[900, 0], [2_500_000, 0], [40_000, 1]]) for (const kind of ['storm', 'charter', 'wages', 'customs', 'hearing']) {
    const asked = () => {
      const { game, port } = alone('malaga')
      port.money = money
      if (staged) sight(port, 'teatro', staged)
      const calls: unknown[] = []
      const site: Site = { port, terminal: { enqueue: (call) => calls.push(call) } }
      const desk = new Events(game, () => [site], false)
      reseed(7)
      const maker = desk as unknown as Record<string, Maker> & { ask: (make: Maker, site: Site) => void }
      maker.ask(maker[kind], site)
      return { game, port, calls, event: desk.current! }
    }
    const { event } = asked()
    lines.push(`${kind} with $${money}: ${event.body} Fallback ${event.fallback}, ${event.deadline} s.`)
    for (const [n, { label, hint }] of event.choices.entries()) {
      const { game, port, calls, event: again } = asked()
      again.choices[n].run()
      const until = [port.holdUntil, port.stormUntil, port.gateSlowUntil].map((at) => Math.max(0, at - game.time))
      lines.push(row(`   ${label}`, [hint, '->', port.money - money, port.permits, game.wageLevel, ...until, JSON.stringify(calls)]))
    }
  }
}

export function pay(): string {
  const lines: string[] = ['# what a port comes to by the averages, a second: takings, steady, boxes, on time, late, turned away, wages a minute, an average box']
  for (const [name, scenario] of Object.entries(EVERYWHERE)) {
    const game = start(scenario)
    const { port } = game
    const { pays, boxes, prompt, late, diverted } = outlook(game, port)
    lines.push(row(name, [pays, steady(game, port), boxes, prompt, late, diverted, game.payroll(port), port.worth]))
  }
  lines.push('', '# a bonus of 1,200 by the share of her time used (0.4, 0.6, 0.9, 1) and the run of ships before her; a fine; a box of goods, food and machines')
  for (const [name, scenario] of Object.entries(EVERYWHERE)) {
    const { port } = start(scenario)
    for (const streak of [0, 3, 14]) {
      port.streak = streak
      lines.push(row(`${name}, run ${streak}`, [...[0.4, 0.6, 0.9, 1].map((used) => port.reward(1200, used).sum), port.fineFor(1200), ...(Object.keys(CARGO) as CargoId[]).map((one) => port.rateFor(one))]))
    }
  }
  lines.push('', '# what is in the boxes, and what each sight does for pay')
  const { port } = alone('malaga')
  for (const { id } of GOODS) port.levels[id] = 6
  port.trade = { owned: WARES.map(({ id }) => id), in: ['peaches', 'coffee'], out: ['glassware', 'bells'], clock: 700 }
  lines.push(row('share in and out', GOODS.flatMap(({ id }) => [port.share(id, 'in'), port.share(id, 'out')])))
  lines.push(row('pays by colour', [...GOODS, ...WARES].map(({ livery }) => port.worthOf(livery))))
  for (const reliability of [40, 100]) {
    port.reliability = reliability
    lines.push(row(`hopes at ${reliability}%, and all in all`, [...WARES.map((ware) => port.hopes(ware)), port.worth]))
  }
  for (const { id } of SIGHTS) for (const stage of [1, 2, 3]) {
    sight(port, id, stage)
    port.stats.onTime = 9
    lines.push(row(`${id} ${stage}`, [port.appeal, port.thrift, port.ovation, port.worth, port.reward(1200, 0.6).sum, port.rateFor('food'), port.unwatched, port.errands, port.callers, port.vigour(0), port.vigour(700)]))
    sight(port, id, 0)
  }
  for (const n of upTo(5)) {
    for (const kind of LEVEL_KINDS) port.city!.levels[kind] = n + 1
    lines.push(row(`every part of the town at ${n + 1}`, [port.appeal, port.unwatched, port.errands, port.callers, port.vigour(0), port.vigour(700), port.townRank]))
  }

  lines.push('', '# a name: seven ships on time, three late, one turned away, with gardens at 1 and at 5; stamps and permits after each')
  for (const gardens of [1, 5]) {
    const { port: one } = alone('malaga')
    one.reliability = 70
    one.city!.levels.gardens = gardens
    const seen: string[] = []
    for (const onTime of [...upTo(13).map(() => true), false, false, false, true]) {
      one.judge(onTime, 0)
      seen.push(`${figure(one.reliability)}/${one.stamps}/${one.permits}`)
    }
    one.turnAway()
    lines.push(row(`gardens ${gardens}`, [...seen, `${figure(one.reliability)}/${one.stamps}/${one.permits}`]))
  }

  lines.push('', '# money: takings and a cost shared out, a payday, two hours and two days away')
  for (const name of ['young', 'middling', 'finished']) {
    const one = start(SCENARIOS[name])
    const { port: at } = one
    at.steady = steady(one, at)
    const purses: string[] = []
    const say = () => purses.push(`${figure(at.money)}/${figure(one.company)}`)
    for (const act of [() => one.earn(1000, at), () => one.earn(-400, at), () => one.spend(100, at), () => one.payday(at), () => one.absence(7200), () => one.absence(172800), () => one.absence(60)]) {
      act()
      say()
    }
    lines.push(row(name, purses))
  }

  lines.push('', '# ships of one\'s own: freight a box and what a voyage costs, from each port overseas and to the next')
  const fleet = start(SCENARIOS.middling)
  for (const one of fleet.ports) one.owned = true
  PORTS.forEach((def, k) => {
    const home = fleet.ports[k]
    lines.push(row(def.id, (Object.keys(FITS) as CargoId[]).flatMap((fit) => ENGINES.flatMap((_, engine) => [null, PORTS[(k + 1) % PORTS.length].id].map((away) => {
      const vessel = { ...fleet.commission(home, { name: 'A', hull: '', size: 'panamax', engine, fit }), away }
      return `${figure(fleet.freight(vessel, home))}/${figure(fleet.voyageCost(vessel))}/${figure(fleet.seaTime(vessel))}s`
    })))))
  })
  const sold = fleet.fleet[0]
  lines.push(row('a panamax sold', [fleet.sell(sold.id)!]))

  lines.push('', '# ships off the timetable and rush jobs, twelve of each as chance has them')
  const flat = { level: 0, height: () => 0, disturb: () => {} } as unknown as Water
  for (const name of ['middling', 'finished', 'yokohama grown']) {
    const one = start(EVERYWHERE[name])
    const terminal = new Terminal(one, one.port, flat)
    const inside = terminal as unknown as { ask: () => void; hurry: (now: boolean) => void }
    for (const _ of upTo(12)) {
      terminal.requests.length = 0
      terminal.waveOff()
      inside.ask()
      inside.hurry(true)
      const { call } = terminal.requests[0]
      const rush = terminal.urgent?.call
      lines.push(row(name, [call.ship, call.cargo, call.unload + call.load, call.fee, call.bonus, call.window, '|', ...(rush ? [rush.ship, rush.unload, rush.window, rush.urgent!.times, rush.urgent!.pay, rush.urgent!.stake] : ['none'])]))
    }
    terminal.dispose()
  }

  lines.push('', '# rare decisions: what each says, and for every answer the money, permits, wages and standstill it comes to')
  events(lines)

  lines.push('', '# the lines, as their cards have them: fee, bonus, boxes in and out, seconds between ships by how often they sail, window, name wanted')
  for (const def of PORTS) for (const line of def.contracts) {
    const { port: at } = alone(def.id)
    const every = SAILINGS.map((_, n) => ((at.sailings[line.id] = n), at.every(line)))
    lines.push(row(`${def.id} ${line.id}`, [line.fee, line.bonus, line.unload, line.load, ...every, line.window, line.minReliability, line.ship, line.cargo ?? 'goods']))
  }
  return lines.join('\n') + '\n'
}

const step = (one: Step): string => ('id' in one ? one.id : 'kind' in one ? `town ${one.kind}` : `${one.do} ${one.line}${'by' in one ? (one.by > 0 ? ' more' : ' fewer') : ''}`)
// What the advice makes of fixed ports, rich and poor, in good standing and in bad. A change here is a change in what players are told.
export function advice(): string {
  const lines: string[] = []
  for (const [name, scenario] of Object.entries({ ...SCENARIOS, 'sound grown': EVERYWHERE['sound grown'], 'rotterdam early': EVERYWHERE['rotterdam early'], 'malaga grown': EVERYWHERE['malaga grown'] })) {
    for (const [purse, reliability] of [[0, 100], [50_000, 100], [1e9, 100], [50_000, 45]]) {
      const game = start(scenario)
      const { port } = game
      Object.assign(port, { money: purse, permits: purse ? 6 : 0, reliability })
      const advisor = new Advisor(game, port)
      const choice = advisor.choose()
      lines.push(row(`${name}, $${purse}, ${reliability}%`, choice ? [
        `${choice.plan.steps.map(step).join(', ')};`, choice.save ? 'save for' : 'take', step(choice.step), price(choice.plan.price), `$${figure(choice.plan.gain * 60)} a minute more, on time`, choice.plan.onTime,
        `lines ${advisor.lines.join(' ') || 'none'}`, `locked ${advisor.locked ?? 'none'}`,
      ] : ['nothing', `lines ${advisor.lines.join(' ') || 'none'}`, `locked ${advisor.locked ?? 'none'}`]))
    }
  }
  return lines.join('\n') + '\n'
}
