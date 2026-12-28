import '../../test/playtest/browser'
import { Game, GOODS, TOWN, UPGRADES, type Port } from '../../src/sim/game'
import { keeps } from '../../src/sim/economy'
import { outlook } from '../../src/sim/outlook'
import { SAILINGS } from '../../src/sim/balance/ports'
declare const console: any
const game = new Game(); game.persist = false; game.begun = true
const port = game.ports.find((p) => p.def.id === 'sound')!
port.owned = true
const say = (name: string, p: Port = port) => { const o: any = outlook(game, p); const n = Math.max(1e-9, o.prompt + o.late + o.diverted)
  console.log(name.padEnd(58), `$${Math.round(keeps(o.pays, game.payroll(p)) * 60 / 1000)}k`.padStart(7), `intime ${(100 * o.prompt / n).toFixed(0)}%`, `ships/h ${(n * 3600).toFixed(0)}`, 'load', (o.load ?? o.busy ?? 0).toFixed?.(2)) }
const set = (q: 'grown' | 'full') => { for (const u of UPGRADES) port.levels[u.id] = ['gang', 'tools'].includes(u.id) ? 0 : port.maxLevel(u.id)
  if (q === 'grown') Object.assign(port.levels, { dredge: 4, tug: 5, craneSpeed: 11, spreader: 1, carrierSpeed: 9, trailer: 1, stackHeight: 3, yardCrane: 11, yardSpreader: 1, truckSpeed: 9, truckLoad: 1 })
  for (const g of [...GOODS, ...TOWN]) port.levels[g.id] = g.max; port.cranes = [3, 3, 3, 3]; port.settle() }
const all = port.def.contracts.map((c) => c.id)
port.reliability = 100; port.streak = 10

const k = () => keeps(outlook(game, port).pays, game.payroll(port)) * 60 / 1000
const best = (): number => { port.sailings = {}; let top = k()
  for (;;) { let pick: [string, number] | null = null
    for (const l of port.contracts) { const was = port.sailings[l] ?? 1; if (was >= 2) continue; port.sailings[l] = was + 1; const now = k(); if (now > top * 1.001) { top = now; pick = [l, was + 1] } if (was === 1) delete port.sailings[l]; else port.sailings[l] = was }
    if (!pick) return top; port.sailings[pick[0]] = pick[1] } }
const f = (n: number) => n.toFixed(1)

const line = (o: any) => { const n = o.prompt + o.late + o.diverted; return `${k().toFixed(1)}k in time ${(100 * o.prompt / n).toFixed(1)} away ${(100 * o.diverted / n).toFixed(1)} busy ${o.busy.toFixed(2)} berths ${JSON.stringify(o.berths)?.slice(0, 60)} trips ${JSON.stringify(o.trips).slice(0,40)}` }
const late = { tug: 3, craneSpeed: 12, spreader: 2, carrierSpeed: 5, trailer: 2, stackHeight: 2, yardCrane: 5, yardSpreader: 2, truckSpeed: 3, truckLoad: 1, dredge: 4 }
const put = (x: any = {}) => { set('full'); Object.assign(port.levels, late, x); port.settle() }
const twelve = all.filter((l) => l !== 'titan')
for (const sail of [{}, { heavy: 2, asiaeu: 2, plant: 2 }]) { port.contracts = twelve; port.sailings = sail as any
  for (const t of [3, 4, 5, 6, 7, 8]) { put({ tug: t }); console.log(JSON.stringify(sail), 'tug', t, line(outlook(game, port))) }
  for (const d of [4, 5]) { put({ dredge: d }); console.log('depth', d, line(outlook(game, port))) }
  for (const c of [8, 9, 10, 11, 12, 13, 14, 15]) { put({ craneSpeed: c }); console.log('crane drives', c, line(outlook(game, port))) } }
