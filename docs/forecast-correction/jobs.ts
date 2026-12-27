// Every job of every quay crane, timed: how long its lifts are, how long it waits for a tractor, and how long before it gets the next one and why.
import { port as made, about } from './ports'
import { Terminal } from './game/src/sim/terminal'
import { outlook } from './game/src/sim/outlook'
declare const process: { argv: string[] }
const [, , n, stage, at, buy, seed, warm, count] = process.argv
const game = made({ n: +n, stage: stage as never, at: at === '-' ? '' : at, buy: buy === '-' ? '' : buy }, +seed)!, { port } = game
const t = new Terminal(game, port, { height: () => 0, disturb: () => {}, level: 0, calm: true } as never) as any; t.hasty = true
const S: Record<string, Record<string, number>> = {}; const add = (k: string, f: string, x: number) => { const o = (S[k] ??= {}); o[f] = (o[f] ?? 0) + x }
const st: any[] = []; const DT = 1 / 30
for (let k = 0; k < (+warm + +count) * 1800; k++) {
  const on = k >= +warm * 1800; game.tick(DT); t.update(DT); if (!on) continue
  t.cranes.forEach((c: any, i: number) => { const s = (st[i] ??= {}), ship = t.ships[c.berth]; if (ship.stage !== 'work') { s.task = null; return }
    const size = `${ship.call.ship} ${ship.call.cargo}`
    if (c.task !== s.task) { s.task = c.task; if (c.task) { const key = `${size} ${c.task.kind}`; add(key, 'jobs', 1); add(key, 'lifts', c.task.picks.length); add(key, 'boxes', c.task.picks.reduce((a: number, p: any) => a + p.count, 0)) } }
    if (c.task) { const key = `${size} ${c.task.kind}`; add(key, 'secs', DT); if (c.waitingForCarrier) { add(key, 'wait', DT); const v = c.task.carrier; const why = !v ? (t.idleCarrier(c.task.x) ? (t.taken({ x: c.task.x, place: 'quay' }, t.idleCarrier(c.task.x)) ? 'bay under crane taken' : 'no place at stacks') : 'no tractor idle') : `${v.state}${v.blocker ? ' behind another' : ''}`; add(key, 'w ' + why, DT) } }
    else add(size, ship.importsLeft > 0 ? 'none, imports left' : c.next ? 'none, load coming' : ship.loaded + ship.pendingLoads >= ship.loadTarget ? 'none, all given out' : 'none, no load', DT)
    add(size, 'crane secs', DT) })
}
const v = outlook(game, port), i = v.inner; console.log(about(game), 'cranes', port.cranes.join())
for (const [k, o] of Object.entries(S).sort()) console.log(k.padEnd(24), o.jobs ? `jobs ${o.jobs} lifts each ${(o.lifts / o.jobs).toFixed(2)} boxes ${(o.boxes / o.jobs).toFixed(2)} secs ${(o.secs / o.jobs).toFixed(1)} of which waiting ${((o.wait ?? 0) / o.jobs).toFixed(1)}: ${Object.entries(o).filter(([f]) => f.startsWith('w ')).sort((a, b) => b[1] - a[1]).map(([f, x]) => `${f.slice(2)} ${(x / o.jobs).toFixed(1)}`).join(', ')}` : Object.entries(o).map(([f, x]) => `${f} ${f === 'crane secs' ? x.toFixed(0) : (100 * x / o['crane secs']).toFixed(0) + '%'}`).join(', '))
port.contracts.forEach((id, m) => { const c = port.contract(id); if (i.asks[m].cycle) console.log(id.padEnd(9), c.ship, c.cargo ?? 'goods', JSON.stringify(i.asks[m].cycle)) })
