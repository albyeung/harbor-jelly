// What the port advises. The aim is not the best there is, only something safe, plain and worth doing; each test holds one part of that.
import { expect, test } from 'vitest'
import { Advisor, EASY, PATIENCE, SAFE, swapOf, type Choice, type Step } from '../src/sim/advice'
import { LEVEL_KINDS } from '../src/sim/city'
import { COMPANY_SHARE, GOODS, PAYDAY, PORTS, TOWN, UPGRADES, type Game, type Port, type UpgradeId } from '../src/sim/game'
import { outlook } from '../src/sim/outlook'
import { reseed } from '../src/sim/random'
import { Reader } from './playtest/reader'
import { Play, sim } from './harness'

// A port by itself, with whatever it is to have. It is not at work: the advice needs only its numbers.
function made(id: string, build: (port: Port, game: Game) => void): { game: Game; port: Port } {
  const { game } = new Play({ start: id })
  const { port } = game
  port.reliability = 100
  build(port, game)
  port.settle()
  return { game, port }
}
const buy = (game: Game, port: Port, ...ids: UpgradeId[]) => {
  const { money, permits } = port
  for (const id of ids) {
    Object.assign(port, { money: 1e12, permits: 999 })
    const had = port.levels[id]
    game.buy(port, id)
    if (port.levels[id] !== had + 1) throw new Error(`${id}: ${port.needs({ id })}`)
  }
  Object.assign(port, { money, permits })
}
const act = (game: Game, port: Port, step: Step) => {
  switch (step.do) {
    case 'buy': return game.buy(port, step.id)
    case 'level': return game.level(port, step.kind)
    case 'sign': return game.sign(port, step.line)
    case 'drop': return game.cancel(port, step.line)
    case 'sail': return game.setSailings(port, step.line, (port.sailings[step.line] ?? 1) + step.by)
  }
}
// What a port keeps a second and the share of its ships in time, asked of the averages here and not of the advisor.
function comes(game: Game, port: Port): { keeps: number; onTime: number } {
  let view = outlook(game, port)
  if (view.piling > 1e-9) view = outlook(game, port, Infinity)
  return { keeps: view.pays * (1 - COMPANY_SHARE) - game.payroll(port) / PAYDAY, onTime: view.prompt / Math.max(1e-9, view.prompt + view.late + view.diverted) }
}
// A port as it is after some while of doing only what the advice says, for as many steps as asked, time going by on the averages.
function grown(id: string, steps: number): { game: Game; port: Port } {
  const { game, port } = made(id, () => {})
  const advisor = new Advisor(game, port)
  for (let done = 0, hours = 0; done < steps && hours < 400; ) {
    const choice = advisor.choose()
    if (choice && !choice.save) {
      act(game, port, choice.step)
      done++
      continue
    }
    // As long as it takes, and no picture of it.
    port.money += comes(game, port).keeps * 1800
    port.permits += 1
    hours += 0.5
  }
  return { game, port }
}
const stages: [string, number][] = [['sound', 0], ['sound', 12], ['sound', 45], ['malaga', 20], ['malaga', 45], ['yokohama', 25], ['rotterdam', 20], ['shanghai', 25]]
const ports = stages.map(([id, steps]) => ({ name: `${id} after ${steps} steps`, ...grown(id, steps) }))
// One for each port, as in the game: it is to notice by itself when what it knows is out of date.
const advisors = new WeakMap<Port, Advisor>()
const advisorOf = (game: Game, port: Port): Advisor => {
  if (!advisors.has(port)) advisors.set(port, new Advisor(game, port))
  return advisors.get(port)!
}
const chosen = (game: Game, port: Port): Choice | null => advisorOf(game, port).choose()

test('nothing is advised that would change nothing: every plan brings what it says, and no step of it could be left out', () => {
  let several = 0
  for (const { name, game, port } of ports) for (const money of [port.money, 1e4, 1e6, 1e9]) {
    const held = { money: port.money, permits: port.permits }
    Object.assign(port, { money, permits: 50 })
    const choice = chosen(game, port)
    if (choice) {
      const { plan } = choice
      const before = comes(game, port)
      const tried = (steps: Step[]) => {
        const twin = made(port.def.id, (one, its) => {
          its.wageLevel = game.wageLevel
          const { levels, cranes, blocks, yards, gangs, contracts, sailings, city, trade } = JSON.parse(JSON.stringify(port.toJSON())) as Port
          Object.assign(one, { levels, cranes, blocks, yards, gangs, contracts, sailings, trade, money: 1e12, permits: 999 }, city && { city })
        })
        for (const step of steps) act(twin.game, twin.port, step)
        return comes(twin.game, twin.port)
      }
      const after = tried(plan.steps)
      expect(after.keeps - before.keeps, name).toBeCloseTo(plan.gain, 3)
      expect(plan.gain, name).toBeGreaterThan(Math.abs(before.keeps) * 0.004)
      if (plan.steps.length > 1) several++
      const last = plan.steps.at(-1)!
      for (const id of new Set(plan.steps.flatMap((step) => (step.do === 'buy' ? [step.id] : [])))) {
        if (plan.steps.length === 1) break
        const n = plan.steps.map((step) => (step.do === 'buy' ? step.id : '')).lastIndexOf(id)
        const less = plan.steps.filter((_, k) => k !== n)
        // Some cannot be left out because another stands on it.
        let without
        try { without = tried(less) } catch { continue }
        const cheaper = plan.price.cash - game.price(port, id).cash
        const worse = without.keeps - before.keeps <= 0 || cheaper / (without.keeps - before.keeps) > plan.price.cash / plan.gain * 0.999 || (last.do === 'sign' && without.onTime < SAFE)
        // Saving less can also be sooner done, which is what waiting is counted for, and what a step brings may still be worth its wait.
        expect(worse || cheaper / before.keeps + cheaper / (without.keeps - before.keeps) > (plan.price.cash / before.keeps + plan.price.cash / plan.gain) * 0.999, `${name}: ${id} of ${JSON.stringify(plan.steps)}`).toBe(true)
      }
    }
    Object.assign(port, held)
  }
  expect(several).toBeGreaterThan(3)
}, 60000)

test('steps that only help together are found together, and the first is not passed over for doing nothing alone', () => {
  // One box to a trip at a full quay: loads for two are no use until a crane lifts two, and the other way round.
  const { game, port } = made('sound', (port) => {
    port.contracts = port.def.contracts.slice(0, 11).map(({ id }) => id)
    for (const { id, max } of [...GOODS, ...TOWN]) port.levels[id] = max
    for (const { id } of UPGRADES) for (let n = port.levels[id]; n < port.maxLevel(id) && !['trailer', 'spreader', 'yardSpreader'].includes(id) && port.levels[id] < 9; n++) port.levels[id]++
    port.settle()
    Object.assign(port, { money: 6e5, permits: 50 })
  })
  // No line is left to be signed, which would hide what the steps do by themselves.
  Object.assign(port, { def: { ...port.def, contracts: port.def.contracts.filter(({ id }) => port.contracts.includes(id)) } })
  // Whatever pays back sooner comes first.
  const three = ['trailer', 'spreader', 'yardSpreader']
  let choice = chosen(game, port)
  for (let n = 0; n < 60 && choice && !(choice.step.do === 'buy' && three.includes(choice.step.id)); n++) {
    expect(choice.save).toBe(false)
    act(game, port, choice.step)
    port.money = 1e8
    choice = chosen(game, port)
  }
  const before = comes(game, port).keeps
  const alone = (id: UpgradeId) => {
    const kept = JSON.stringify(port.levels)
    port.levels[id]++
    const { keeps } = comes(game, port)
    Object.assign(port.levels, JSON.parse(kept))
    return keeps - before
  }
  const { plan } = choice!
  const ids = plan.steps.flatMap((one) => (one.do === 'buy' ? [one.id] : []))
  expect(ids).toContain('trailer')
  expect(ids).toContain('spreader')
  // Together they bring far more than the two of them one by one.
  expect(plan.gain).toBeGreaterThan(before * 0.1)
  expect(Math.max(0, alone('trailer')) + Math.max(0, alone('spreader'))).toBeLessThan(plan.gain / 3)
})

test('no line is named that would have ships leaving late, though the player may sign it', () => {
  let could = 0
  for (const { name, game, port } of ports) {
    const good = advisorOf(game, port).lines
    for (const { id } of port.def.contracts.filter(({ id }) => port.canSign(id))) {
      const twin = Object.assign(Object.create(port) as Port, { contracts: [...port.contracts, id] })
      const { onTime } = comes(game, twin)
      if (onTime >= SAFE) continue
      could++
      expect(good, `${name}: ${id} leaves ${onTime} in time`).not.toContain(id)
      const { plan } = chosen(game, port) ?? {}
      expect(plan?.steps[0], name).not.toEqual({ do: 'sign', line: id })
      // Advice and no more: nothing stands in the way of who wants to.
      expect(port.canSign(id)).toBe(true)
    }
  }
  expect(could).toBeGreaterThan(10)
  // Not even one that would bring in a good deal more, with most ships late.
  const greedy = made('sound', () => {})
  buy(greedy.game, greedy.port, 'crane', 'carrier', 'craneSpeed', 'carrierSpeed', 'yardBlock', 'craneSpeed')
  const now = comes(greedy.game, greedy.port)
  const then = comes(greedy.game, Object.assign(Object.create(greedy.port) as Port, { contracts: ['feeder', 'intra'] }))
  expect(then.keeps).toBeGreaterThan(now.keeps * 1.1)
  expect(then.onTime).toBeLessThan(SAFE)
  expect(new Advisor(greedy.game, greedy.port).lines).toEqual([])
  // Where ships have really been late, more are not asked for, whatever the averages think.
  const { game, port } = made('sound', () => {})
  buy(game, port, 'crane', 'craneSpeed', 'craneSpeed', 'carrier', 'carrier', 'carrierSpeed', 'yardBlock', 'yardCrane', 'yardCrane', 'tug', 'tug', 'gate')
  expect(new Advisor(game, port).lines.length).toBeGreaterThan(0)
  port.reliability = 60
  expect(new Advisor(game, port).lines).toEqual([])
})

test('a port with more ships than it can turn round is told to have fewer, when that pays', () => {
  const { game, port } = made('sound', (port) => (port.contracts = port.def.contracts.slice(0, 4).map(({ id }) => id)))
  port.reliability = 30
  Object.assign(port, { money: 0, permits: 0 })
  const before = comes(game, port)
  for (let n = 0; n < 6 && comes(game, port).onTime < SAFE; n++) {
    const { step } = chosen(game, port)!
    expect(step.do === 'drop' || (step.do === 'sail' && step.by < 0), JSON.stringify(step)).toBe(true)
    act(game, port, step)
  }
  expect(comes(game, port).onTime).toBeGreaterThanOrEqual(SAFE)
  expect(comes(game, port).keeps).toBeGreaterThan(before.keeps)
})

test('saving is advised when buying now would only put off something better', () => {
  let saved = 0
  for (const { name, game, port } of ports) {
    const held = port.money
    for (const money of [0, 500, 5000, 5e4]) {
      port.money = money
      const choice = chosen(game, port)
      if (!choice?.save) continue
      saved++
      const { cash, permits } = game.lacks(choice.step.do === 'buy' ? game.price(port, choice.step.id) : choice.plan.price, port)
      expect(Boolean(cash || permits), name).toBe(true)
      // Whatever could be had at once would not have paid for itself by the time the other can be.
      const wait = Math.max(game.lacks(choice.plan.price, port).cash / comes(game, port).keeps, 0)
      const { keeps } = comes(game, port)
      for (const { id } of UPGRADES.filter((u) => game.canBuy(port, u.id))) {
        const { cash: price, permits: seals } = game.price(port, id)
        const twin = Object.assign(Object.create(port) as Port, { levels: { ...port.levels }, cranes: [...port.cranes], blocks: [...port.blocks], yards: [...port.yards], gangs: [...port.gangs] })
        twin.build({ id })
        twin.settle()
        const gain = comes(game, twin).keeps - keeps
        if (!seals && gain > keeps * 0.006 && comes(game, twin).onTime > SAFE) expect(price / gain, `${name}: ${id} instead`).toBeGreaterThan(wait * 0.999)
      }
    }
    port.money = held
  }
  expect(saved).toBeGreaterThan(5)
  // Where something worth having is at hand but would put off what is better, it is not named.
  let tempted = 0
  for (const { name, game, port } of ports) {
    const held = port.money
    const { keeps } = comes(game, port)
    for (let money = 200; money < 1e7; money *= 1.5) {
      port.money = money
      const advisor = advisorOf(game, port)
      const { plan, step } = advisor.choose() ?? {}
      const wait = (cash: number) => Math.max(0, cash - money) / keeps
      const good = (advisor as unknown as { worthy(): NonNullable<typeof plan>[] }).worthy().filter(({ price }) => !price.permits)
      const due = ({ price, gain }: NonNullable<typeof plan>) => wait(price.cash) + price.cash / gain
      const [best] = good.sort((a, b) => due(a) - due(b))
      if (!best || !wait(best.price.cash)) continue
      const slow = good.filter(({ price, gain }) => price.cash <= money && price.cash / gain > wait(best.price.cash) * 1.001)
      if (!slow.length) continue
      tempted++
      expect(slow.some((one) => one === plan || (plan!.steps.length === 1 && JSON.stringify(one.steps) === JSON.stringify([step]))), `${name} with $${money}`).toBe(false)
    }
    port.money = held
  }
  expect(tempted).toBeGreaterThan(3)
})

test('asking for advice changes nothing, and nothing is out of reach for not being advised', () => {
  for (const { game, port } of ports) {
    const before = [JSON.stringify(port), JSON.stringify([game.company, game.time, game.fleet]), port.makeup]
    const can = UPGRADES.filter(({ id }) => game.canBuy(port, id)).map(({ id }) => id)
    chosen(game, port)
    expect([JSON.stringify(port), JSON.stringify([game.company, game.time, game.fleet]), port.makeup]).toEqual(before)
    expect(UPGRADES.filter(({ id }) => game.canBuy(port, id)).map(({ id }) => id)).toEqual(can)
  }
})

test('worked out a little at a time it comes to the same, and it says so until it is there', () => {
  for (const { game, port } of ports) {
    const slow = new Advisor(game, port)
    let looks = 1
    while (!slow.consider(1)) looks++
    expect(slow.choose()).toEqual(chosen(game, port))
    // It must not grow without anyone noticing: the panel has a few milliseconds four times a second for it.
    expect(looks).toBeLessThan(600)
    expect(slow.consider(0)).toBe(true)
    // What was worked out with an empty purse holds for a full one.
    const held = port.money
    port.money = 0
    const kept = new Advisor(game, port)
    kept.consider()
    for (const money of [1e4, 1e6, 1e8]) {
      port.money = money
      expect(kept.choose()).toEqual(new Advisor(game, port).choose())
    }
    port.money = held
  }
  const { terminal } = sim()
  expect(terminal.diagnosis(1)).toMatchObject({ act: 'wait', text: expect.stringMatching(/^Working out/) })
  expect(terminal.diagnosis().text).not.toMatch(/^Working out/)
})

test('looking an answer over again is done a little at a time too, however often the panel asks meanwhile', () => {
  const { game, port } = made('sound', () => {})
  const advisor = new Advisor(game, port)
  const before = advisor.choose()
  const again = () => (advisor as unknown as { next: Advisor | null }).next
  game.time += 301
  let asked = 0
  do {
    expect(advisor.consider(10)).toBe(true)
    expect(advisor.choose()).toEqual(before)
    void advisor.lines
    asked++
  } while (again())
  expect(asked).toBeGreaterThan(10)
  // And then it rests until it is due once more.
  advisor.consider(10)
  expect(again()).toBeNull()
})

test('every text fits the panel and says to a reader what the advice means', () => {
  for (const { name, port } of ports) for (const money of [0, 1e4, 1e7]) {
    const play = new Play({ start: port.def.id, prepare: (game) => {
      const { levels, cranes, blocks, yards, gangs, contracts, sailings, city } = JSON.parse(JSON.stringify(port.toJSON())) as Port
      Object.assign(game.port, { levels, cranes, blocks, yards, gangs, contracts, sailings, money, permits: 20, reliability: 100 }, city && { city })
    } })
    const { terminal } = play
    const { text, buy: id, level, line, act } = terminal.diagnosis()
    expect(text.length, text).toBeLessThanOrEqual(90)
    const read = new Reader(play, play.game.port, () => {}).advice()
    if (act === 'save') expect(['wait', 'none'], text).toContain(read.kind)
    else if (id) expect(read, `${name}: ${text}`).toMatchObject({ kind: 'buy', id })
    else if (level) expect(read, `${name}: ${text}`).toMatchObject({ kind: 'level', level })
    else expect(read, `${name}: ${text}`).toMatchObject({ line })
  }
  expect(LEVEL_KINDS.length).toBeGreaterThan(0)
}, 60000)

test('what was seen at a port is still known after a look at another, and is not made anything of once it is old or the port has changed', () => {
  reseed(5)
  const play = new Play({ start: 'sound', prepare: (game) => {
    const other = game.ports.find(({ def }) => def.id === 'portland')!
    other.owned = true
    // Two cranes and one tractor: cranes stand and wait, and everybody can see it.
    const [port] = [game.port]
    port.reliability = 100
    port.contracts = ['feeder', 'intra']
    port.levels.crane = 1
    port.settle()
  } })
  const { game } = play
  const { port } = game
  const other = game.owned.find((one) => one !== port)!
  play.run(1500)
  const lost = { ...play.terminal.lost }
  expect(Math.max(...Object.values(lost))).toBeGreaterThan(6)
  // What stands in the yard is seen at once and not remembered.
  const cause = () => (play.terminal as unknown as { symptoms: string[] }).symptoms.filter((one) => one !== 'gate')
  const before = cause()
  expect(before.length).toBeGreaterThan(0)
  play.travel(other)
  // Nobody has seen this one yet, whatever the bustle of its opening.
  expect(Math.max(...Object.values(play.terminal.lost))).toBe(0)
  expect(cause()).toEqual([])
  play.run(30)
  play.travel(port)
  expect(play.terminal.lost).toEqual(lost)
  expect(cause()).toEqual(before)
  // Hours later it is only a memory.
  play.travel(other)
  play.run(3 * 3600)
  play.travel(port)
  expect(cause()).toEqual([])
  // And of a port that has been built on since, nothing is known.
  play.run(900)
  play.travel(other)
  buy(game, port, 'carrier', 'carrier')
  play.travel(port)
  expect(cause()).toEqual([])
}, 60000)

test('the advice is the same in the first minute of a visit as after ten', () => {
  reseed(9)
  const [, , one, , two] = ports
  const copy = (to: Port, from: Port) => {
    const { levels, cranes, blocks, yards, gangs, contracts, sailings, city } = JSON.parse(JSON.stringify(from.toJSON())) as Port
    Object.assign(to, { levels, cranes, blocks, yards, gangs, contracts, sailings, reliability: 100, owned: true }, city && { city })
  }
  const play = new Play({ start: 'sound', prepare: (game) => {
    copy(game.port, one.port)
    copy(game.ports.find(({ def }) => def.id === two.port.def.id)!, two.port)
  } })
  const { game } = play
  const said = () => {
    Object.assign(play.game.port, { money: 3000, permits: 1 })
    const { buy, level, line, act } = play.terminal.diagnosis()
    return { buy, level, line, act }
  }
  for (const port of [...game.owned].reverse()) {
    play.travel(port)
    play.run(1)
    const first = said()
    play.run(600)
    expect(said()).toEqual(first)
  }
}, 60000)

test('the town and the goods yard are named when they pay best', () => {
  // Two ports go on doing what they are told, with money no object.
  const named = new Set<string>()
  for (const { game, port } of [ports[2], ports[4]]) for (let n = 0; n < 60 && !(named.has('goods') && named.has(port.city ? 'level' : 'town')); n++) {
    port.money = 1e8
    port.permits = 99
    const choice = chosen(game, port)
    if (!choice) break
    const { step } = choice
    if (step.do === 'level') named.add('level')
    if (step.do === 'buy') named.add(GOODS.some(({ id }) => id === step.id) ? 'goods' : TOWN.some(({ id }) => id === step.id) ? 'town' : 'quay')
    act(game, port, step)
  }
  expect([...named].sort()).toEqual(['goods', 'level', 'quay', 'town'])
}, 60000)

test('what is advised says what it is for, and that nothing pays soon is not taken for a port that is built', () => {
  const { game, port } = made('sound', (one) => { one.contracts = one.def.contracts.slice(0, 2).map(({ id }) => id) })
  const growing = new Advisor(game, port)
  expect(growing.choose()!.goal).toBe('growth')
  expect(growing.standing.ails).toBe(null)
  // The same port with far more ships than it can turn round, and thought badly of for it.
  port.contracts = port.def.contracts.slice(0, 4).map(({ id }) => id)
  port.reliability = 30
  const late = new Advisor(game, port)
  expect(late.standing.ails).toBe('late')
  expect(late.choose()!.goal).toBe('recovery')
  port.money = -500
  expect(new Advisor(game, port).standing.ails).toBe('debt')

  // A week of following the advice, as played in the third audit: nothing on offer pays for itself within `PATIENCE`, and half the quay is still for sale.
  const old = made('sound', weekOld)
  const { ails, growth, development, unbuilt } = new Advisor(old.game, old.port).standing
  expect(ails).toBe(null)
  // More sailings cost nothing; of what costs something there is nothing.
  expect(growth.filter(({ price }) => price.cash > 0)).toEqual([])
  expect(unbuilt).toBeGreaterThan(30)
  expect(development.length).toBeGreaterThan(8)
  for (const { price, gain } of development) expect(gain <= 0 || price.cash / gain > PATIENCE).toBe(true)
})

// A port as a player who only follows the advice has it after a week (`docs/economy-audit-3/runs`, seed 1), with twelve of its thirteen lines.
function weekOld(port: Port): void {
  Object.assign(port.levels, {
    berth: 3, dredge: 4, tug: 6, crane: 11, craneSpeed: 10, carrier: 16, carrierSpeed: 5, yardBlock: 10, stackHeight: 2, yardCrane: 5, gate: 4,
    spreader: 1, trailer: 1, yardSpreader: 1, truckSpeed: 4, truckLoad: 1, dispatch: 1,
  })
  for (const { id, max } of [...GOODS, ...TOWN]) port.levels[id] = max
  port.contracts = port.def.contracts.map(({ id }) => id).filter((id) => id !== 'titan')
  Object.assign(port, { money: 236e6, permits: 180 })
}

// The same for somebody who does more than the advice says (seed 1 of the enthusiast there).
function keenly(port: Port): void {
  weekOld(port)
  Object.assign(port.levels, { carrierSpeed: 6, gate: 5, truckLoad: 2 })
}

// The biggest line in place of a small one, with the dredging she needs: a third more, paid back in 83 hours.
const swaps = (game: Game, port: Port) => {
  const { growth, beyond } = new Advisor(game, port).standing
  return [growth, beyond].map((plans) => plans.filter((plan) => swapOf(plan)))
}
test.each([['an enthusiast', keenly], ['a follower, once the channel is deep enough', (port: Port) => { weekOld(port); port.levels.dredge = 5 }]])(
'a swap is carried through one step after the other and brings what was said: %s', (_, build) => {
  const { game, port } = made('sound', build)
  const before = comes(game, port)
  const { plan } = new Advisor(game, port).choose()!
  const { gone, line } = swapOf(plan)!
  expect(line).toBe('titan')
  const deep = port.levels.dredge === 5
  expect(plan.price.cash).toBe(deep ? 0 : game.price(port, 'dredge').cash)
  if (!deep) expect(plan.price.cash / plan.gain / 3600).toBeCloseTo(82.6, 0)
  // What it says it costs is all it costs, and one step leads to the next.
  const purse = port.money
  const { contracts } = port
  for (const step of [...(deep ? [] : [{ do: 'buy', id: 'dredge' }]), { do: 'drop', line: gone }, { do: 'sign', line }]) {
    const choice = new Advisor(game, port).choose()!
    expect(choice.step).toEqual(step)
    act(game, port, choice.step)
  }
  expect(purse - port.money).toBe(plan.price.cash)
  expect(new Set(port.contracts)).toEqual(new Set([...contracts.filter((id) => id !== gone), line]))
  const after = comes(game, port)
  // Of its own, the company's share and all wages paid.
  expect(after.keeps - before.keeps).toBeCloseTo(plan.gain, 3)
  expect(after.onTime).toBeGreaterThan(0.9)
  // And there it rests: nobody is sent back and forth.
  expect(swaps(game, port)).toEqual([[], []])
})
test('a swap that the limit of 100 hours keeps back is told apart from what is not worth doing', () => {
  const { game, port } = made('sound', weekOld)
  const [soon, later] = swaps(game, port)
  expect(soon).toEqual([])
  expect(later).toHaveLength(1)
  const [{ price, gain }] = later
  expect(price.cash / gain / 3600).toBeGreaterThan(100)
  expect(price.cash / gain / 3600).toBeLessThan(106)
  // So nothing is said of it, and more sailings are asked for instead.
  expect(new Advisor(game, port).choose()!.plan).toMatchObject({ steps: [{ do: 'sail', by: 1 }], price: { cash: 0 } })
})

// A full quay at which every line sails as usual: with loads for one box, and with lines enough that nobody is missing.
function full(port: Port): void {
  weekOld(port)
  Object.assign(port.levels, { dredge: 5, craneSpeed: 13 })
  port.contracts = port.def.contracts.map(({ id }) => id).filter((id) => id !== 'skerry' && id !== 'feeder')
}
test('machines that only pay with more sailings are found, and once they stand the sailings are asked for', () => {
  const { game, port } = made('sound', full)
  let several = 0
  for (let n = 0; n < 60; n++) {
    const { growth } = new Advisor(game, port).standing
    const both = growth.filter((plan) => plan.steps.length > 1 && plan.steps.at(-1)!.do === 'sail')
    if (both.length) {
      // Not while ships have been leaving late.
      port.reliability = SAFE * 100 - 1
      expect(new Advisor(game, port).standing.growth.filter(({ steps }) => steps.some((step) => step.do === 'sail'))).toEqual([])
      port.reliability = 100
    }
    for (const { steps, gain, onTime } of both) {
      several++
      expect(onTime).toBeGreaterThanOrEqual(EASY)
      // Without the machines the sailings alone would do less, and without the sailings the machines.
      for (const part of [steps.filter((step) => step.do === 'buy'), steps.filter((step) => step.do === 'sail')]) {
        const twin = made('sound', (one) => { Object.assign(one, JSON.parse(JSON.stringify({ levels: port.levels, contracts: port.contracts, sailings: port.sailings, cranes: port.cranes, blocks: port.blocks, permits: 999 })), { money: 1e12 }) })
        const before = comes(twin.game, twin.port)
        for (const step of part) act(twin.game, twin.port, step)
        expect(comes(twin.game, twin.port).keeps - before.keeps).toBeLessThan(gain)
      }
    }
    const choice = new Advisor(game, port).choose()
    if (!choice) break
    Object.assign(port, { money: 1e10, permits: 999 })
    const before = comes(game, port)
    act(game, port, choice.step)
    if (choice.step.do === 'sail') expect(comes(game, port).keeps).toBeGreaterThan(before.keeps)
  }
  expect(several).toBeGreaterThan(0)
  expect(new Advisor(game, port).choose()).toBe(null)
  expect(Object.values(port.sailings).filter((n) => n > 1).length).toBeGreaterThan(2)
}, 60000)
test('no more sailings are asked for while a line is worth having, nor where ships have been leaving late', () => {
  const asks = (port: Port, game: Game) => new Advisor(game, port).standing.growth.filter(({ steps }) => steps.some((step) => step.do === 'sail' && step.by > 0))
  const { game, port } = made('sound', keenly)
  // The biggest line in place of a small one brings several times as much, and more ships would take her room.
  expect(asks(port, game)).toEqual([])
  expect(swaps(game, port)[0]).toHaveLength(1)
  const other = made('sound', weekOld)
  expect(asks(other.port, other.game).length).toBeGreaterThan(0)
  other.port.reliability = SAFE * 100 - 1
  expect(asks(other.port, other.game)).toEqual([])
})
test('no swap is advised that would shake a port, undo what the player arranged or cost it permits it still needs', () => {
  const found = (change: (port: Port) => void) => {
    const { game, port } = made('sound', (one) => {
      keenly(one)
      change(one)
    })
    return swaps(game, port).flat()
  }
  expect(found(() => {})).toHaveLength(1)
  // Big ships bring fewer stamps, and what is still for sale here takes 55 permits.
  expect(found((port) => { port.permits = 54 })).toEqual([])
  expect(found((port) => { port.permits = 55 })).toHaveLength(1)
  // The new line wants a name of 90.
  expect(found((port) => { port.reliability = 89 })).toEqual([])
  // With a berth kept for it, a line is not the one to go, whichever would be otherwise.
  const { gone } = swapOf(found(() => {})[0])!
  const [other] = found((port) => { port.homes[gone] = 1 })
  expect(swapOf(other)!.gone).not.toBe(gone)
  expect(found((port) => { for (const id of port.contracts) port.homes[id] = 1 })).toEqual([])
  // Where she would leave the port with too many late ships for its name to stay as good as she wants it, she is not asked for.
  const slow = made('sound', (port) => {
    keenly(port)
    Object.assign(port.levels, { craneSpeed: 4, carrierSpeed: 2, carrier: 9 })
  })
  for (const plan of swaps(slow.game, slow.port).flat()) expect(plan.onTime).toBeGreaterThanOrEqual(slow.port.contract(swapOf(plan)!.line).minReliability / 100)
  // Nor is anybody let go at a port that is still growing and, as such a port is, short of permits.
  for (const { name, game, port } of ports) {
    const held = port.permits
    port.permits = Math.min(held, 6)
    expect(swaps(game, port).flat(), name).toEqual([])
    port.permits = held
  }
})
test('a line takes nobody\'s place where the port is better off with both', () => {
  const { game, port } = made('sound', (one) => {
    keenly(one)
    one.contracts = one.contracts.filter((id) => id !== 'grand')
  })
  const advisor = new Advisor(game, port)
  expect(advisor.lines).toEqual(['grand'])
  expect(advisor.choose()!.plan.steps).toEqual([{ do: 'sign', line: 'grand' }])
})
test('a swap is said in words that fit the panel and that a reader can act on', () => {
  for (const [levels, wants] of [[{}, /^Buy Dredging to swap Baltic Feeder for /], [{ dredge: 5 }, /^Drop Baltic Feeder and sign .+ in its place: \$\d+k a minute more\.$/i]] as const) {
    const play = new Play({ prepare: (game) => {
      keenly(game.port)
      Object.assign(game.port.levels, levels)
      game.port.reliability = 100
    } })
    const { text } = play.terminal.diagnosis()
    expect(text).toMatch(wants)
    expect(text.length).toBeLessThanOrEqual(90)
    const read = new Reader(play, play.game.port, () => {}).advice()
    expect(read).toMatchObject('dredge' in levels ? { kind: 'swap', gone: 'feeder', line: 'titan' } : { kind: 'buy', id: 'dredge' })
  }
  // Whatever the names of the two.
  for (const { contracts } of PORTS) {
    const [one, two] = contracts.map(({ line }) => line.length).sort((a, b) => b - a)
    expect('Drop  and sign  in its place.'.length + one + two).toBeLessThanOrEqual(90)
  }
})
test('and it is there to be found', () => {
  const { game, port } = made('sound', keenly)
  const before = comes(game, port)
  const price = game.price(port, 'dredge').cash
  buy(game, port, 'dredge')
  const best = port.contracts.map((gone) => {
    const twin = made('sound', (one) => {
      keenly(one)
      one.levels.dredge = port.levels.dredge
      one.contracts = [...one.contracts.filter((id) => id !== gone), 'titan']
    })
    return comes(twin.game, twin.port)
  }).filter(({ onTime }) => onTime >= SAFE).reduce((most, one) => (one.keeps > most.keeps ? one : most))
  expect(best.keeps / before.keeps).toBeGreaterThan(1.2)
  expect(price / (best.keeps - before.keeps)).toBeLessThan(PATIENCE)
})
