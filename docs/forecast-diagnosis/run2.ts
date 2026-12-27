// One port really played, every ship, lift, tractor, lorry and payment noted, beside what the averages say of the same port.
import { make } from './ports'
import { Terminal } from './game/src/sim/terminal'
import { Truck } from './game/src/sim/vehicles'
import { outlook, TRY } from './game/src/sim/outlook'
import { draw, OLD } from './draw'
import { keeps } from './game/src/sim/economy'
declare const process: { argv: string[] }
const [, , kind, seed, warm = '15', count = '60', gone = 'feeder'] = process.argv
const water = { height: () => 0, disturb: () => {}, level: 0, calm: true } as never
Object.assign(TRY, OLD)
const game = kind.startsWith('#') ? draw(+kind.slice(1)).game : make(kind, Number(seed), gone.split(',')), { port } = game
const v = outlook(game, port), i = v.inner
const t = new Terminal(game, port, water) as any
t.hasty = true
let on = false
const lifts: Record<string, number[]> = {}
for (const what of ['stow', 'fetch']) {
  const plain = t[what].bind(t)
  t[what] = (vehicle: any, list: any[], ...rest: any[]) => {
    const made = plain(vehicle, list, ...rest)
    if (on) { const k = `${what} ${vehicle instanceof Truck ? 'lorry' : 'tractor'}`; const one = (lifts[k] ??= [0, 0]); one[0] += made.length; one[1] += list.length; one[2] = (one[2] ?? 0) + 1; const c = list[0].ref?.col ?? list[0].col; void c }
    return made
  }
}
const money = { boxes: 0, bonus: 0 }; let leaving = false
const earn = game.earn.bind(game)
game.earn = ((sum: number, p: any) => { if (on) money[leaving ? 'bonus' : 'boxes'] += sum; return earn(sum, p) }) as never
const ships: any[] = []; const at: any[] = t.ships.map(() => ({}))
const release = t.release.bind(t)
t.release = (ship: any) => {
  const { call } = ship, n = t.ships.indexOf(ship)
  if (on) ships.push({ line: call.contract, wait: at[n].come - call.arrivedAt, moor: at[n].work - at[n].come, work: game.time - at[n].work, used: (game.time - call.arrivedAt) / call.window, short: ship.loadTarget - ship.loaded, berth: n })
  leaving = true; release(ship); leaving = false
}
const sums: Record<string, number> = {}; const add = (k: string, n: number) => { sums[k] = (sums[k] ?? 0) + n }
const DT = 1 / 30
const run = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) {
  game.tick(DT); t.update(DT)
  t.ships.forEach((ship: any, n: number) => { const was = at[n].stage; if (was === ship.stage) return; if (ship.stage === 'arrive') at[n].come = game.time; if (ship.stage === 'work') at[n].work = game.time; at[n].stage = ship.stage })
  if (!on) continue
  for (const g of t.gantries.values()) { const p = g.pending; add('yard busy', p > 0 ? 1 : 0); add('yard waiting', Math.max(0, p - 1)) }
  for (const c of t.carriers) add(`tractor ${c.state}`, 1)
  for (const c of t.cranes) if (t.ships[c.berth].stage === 'work') { add('crane there', 1); add(!c.task ? 'crane without task' : c.waitingForCarrier ? 'crane waits for tractor' : 'crane lifts', 1) }
  for (const [v, spots] of t.claims) for (const p of spots) if (p.place === 'bay') add(v instanceof Truck ? 'bays lorries' : 'bays tractors', 1)
  for (const v of t.trucks) if (v.active) add(v.index >= 2 && v.x < 100 && !v.legs.length ? 'lorries under crane' : v.index < 2 ? 'lorries to gate' : 'lorries driving', 1)
  for (const v of t.carriers) if (v.state !== 'idle' && v.blocker) add('tractors blocked', 1)
  add('lorries', t.trucks.filter((x: any) => x.active).length); add('queue', t.queue.length); add('working', t.ships.filter((s: any) => s.stage === 'work').length); add('taken', t.ships.filter((s: any) => s.stage !== 'away').length)
  if (k % 30 === 0) { add('yard boxes', 30 * t.yard.committed); add('imports', 30 * t.yard.count('import')); add('exports', 30 * t.yard.count('export')) }
} }
run(Number(warm) * 60)
const was = { wages: port.stats.wages, flow: { ...t.flow }, trucks: port.stats.trucks, div: port.stats.diverted, money: port.money }
on = true; const span = Number(count) * 60; run(span)
const flow = Object.fromEntries(Object.entries(t.flow).map(([k, n]) => [k, (n as number) - (was.flow as any)[k]]))
console.log(JSON.stringify({ kind, seed: +seed, span, gone, levels: port.levels, blocks: port.blocks.length,
  real: { keeps: (port.money - was.money) / span * 60, money, wages: port.stats.wages - was.wages, trucks: port.stats.trucks - was.trucks, diverted: port.stats.diverted - was.div, flow, lifts, ships, sums: Object.fromEntries(Object.entries(sums).map(([k, n]) => [k, n / span / 30])) },
  says: { keeps: keeps(v.pays, game.payroll(port)) * 60, pays: v.pays * 60, onTime: v.prompt / (v.prompt + v.late + v.diverted), berths: v.berths, queue: v.queue, moor: v.moor, imports: v.imports, exports: v.exports, trips: v.trips.map(({ line, often, stay, onTime }) => ({ line: line.id, often, stay, onTime })), rush: i.rush, working: i.working, high: i.high, lorries: i.lorries, lorry: i.lorry, final: i.final } }))
