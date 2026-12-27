// One port really played by the game's own code: node play.mjs <n> <stage> <harbour|-> <purchase|-> <seed> <settle minutes> <measured minutes>
import { port as made, about, type Stage } from './ports'
import { Terminal } from './game/src/sim/terminal'
import { Truck } from './game/src/sim/vehicles'
import { seeded } from './game/src/sim/random'
declare const process: { argv: string[] }
const [, , n, stage, at, buy, seed, warm = '15', count = '45'] = process.argv
const plan = { n: +n, stage: stage as Stage, at: at === '-' ? '' : at, buy: buy === '-' ? '' : buy }
const game = made(plan, +seed)!, { port } = game
const t = new Terminal(game, port, { height: () => 0, disturb: () => {}, level: 0, calm: true } as never) as any
t.hasty = true
// The timetable has dice of its own, one for each line, so that a port before and after a purchase is called at by the same ships at the same moments.
// They fall as the game's do (every sailing between 0.8 and 1.2 of the usual time after the last), but the first is at any moment of the timetable
// and not within seconds of the start.
const calls: Record<string, number> = {}, dice = new Map<string, () => number>(), set = t.nextCall.set.bind(t.nextCall)
t.nextCall.set = (id: string, when: number) => {
  let roll = dice.get(id); const every = port.every(port.contract(id))
  if (!roll) { dice.set(id, (roll = seeded(plan.n * 1009 + [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)))); return set(id, game.time + roll() * every) }
  if (on) calls[id] = (calls[id] ?? 0) + 1
  void when; return set(id, game.time + every * (0.8 + roll() * 0.4))
}
let on = false, asker = '', boxes = 0
// Of each kind of visit to the stacks: how many, lifts, boxes, seconds until the first lift begins and until the last is done, and pairs of lifts within one visit.
const visits: Record<string, number[]> = {}
for (const what of ['stow', 'fetch']) { const plain = t[what].bind(t); t[what] = (v: any, list: any[], ...rest: any[]) => { asker = `${what} ${v instanceof Truck ? 'lorry' : 'tractor'}`; boxes = list.length; return plain(v, list, ...rest) } }
const lift = t.lift.bind(t)
t.lift = (col: number, lifts: any[]) => {
  if (on) {
    const one = (visits[asker] ??= [0, 0, 0, 0, 0, 0]), asked = game.time, [first, last] = [lifts[0], lifts.at(-1)]; one[0]++; one[1] += lifts.length; one[2] += boxes; one[5] += lifts.length ** 2
    const from = first.from, drop = last.drop; let begun = false
    first.from = () => { if (!begun) { begun = true; one[3] += game.time - asked } return from() }
    last.drop = (m: any) => { one[4] += game.time - asked; drop(m) }
  }
  lift(col, lifts)
}
const money = { boxes: 0, bonus: 0 }; let leaving = false
const earn = game.earn.bind(game); game.earn = ((sum: number, p: any) => { if (on) money[leaving ? 'bonus' : 'boxes'] += sum; return earn(sum, p) }) as never
const ships: any[] = [], here: any[] = t.ships.map(() => ({}))
const release = t.release.bind(t)
t.release = (ship: any) => { const { call } = ship, k = t.ships.indexOf(ship)
  ships.push([call.contract, Math.round(game.time - begin), +(here[k].come - call.arrivedAt).toFixed(1), +(here[k].work - here[k].come).toFixed(1), +(game.time - here[k].work).toFixed(1), +((game.time - call.arrivedAt) / call.window).toFixed(3)])
  leaving = true; release(ship); leaving = false }
const sums: Record<string, number> = {}; const add = (k: string, x: number) => { sums[k] = (sums[k] ?? 0) + x }
const DT = 1 / 30, begin = game.time, bins: number[][] = []
const mark = () => bins.push([Math.round(port.money), port.stats.diverted, t.flow.landed, t.flow.shipped, t.flow.gateIn, t.flow.gateOut, t.yard.count('import'), t.yard.count('export'), port.stats.trucks, port.stats.wages])
mark()
const total = (+warm + +count) * 1800
for (let k = 0; k < total; k++) {
  if (k === +warm * 1800) on = true
  game.tick(DT); t.update(DT)
  t.ships.forEach((ship: any, b: number) => { const h = here[b]; if (h.stage === ship.stage) return; if (ship.stage === 'arrive') h.come = game.time; if (ship.stage === 'work') h.work = game.time; h.stage = ship.stage })
  if ((k + 1) % 9000 === 0) mark()
  if (!on || k % 3) continue
  for (const g of t.gantries.values()) add('yard busy', g.pending > 0 ? 1 : 0)
  for (const [v, spots] of t.claims) for (const p of spots) if (p.place === 'bay') add(v instanceof Truck ? 'bays lorries' : 'bays tractors', 1)
  for (const c of t.carriers) add(c.state === 'idle' ? 'tractors idle' : 'tractors busy', 1)
  for (const s of t.ships) { if (s.stage === 'work') add('working', 1); if (s.stage !== 'away') add('taken', 1) }
  add('lorries', t.trucks.filter((x: any) => x.active).length); add('queue', t.queue.length)
}
const ticks = +count * 600
console.log(JSON.stringify({ plan, seed: +seed, warm: +warm, count: +count, about: about(game), blocks: port.blocks.length, knots: t.knots ?? null, money, calls, visits, ships, bins, sums: Object.fromEntries(Object.entries(sums).map(([k, x]) => [k, +(x / ticks).toFixed(4)])) }))
