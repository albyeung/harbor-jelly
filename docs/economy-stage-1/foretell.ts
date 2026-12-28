// Writes down what today's averages promise of every port and project, before any is played: node foretell.mjs "$(cat candidate.json)" <out.json>
import '../economy-proposal/patch'
import { writeFileSync } from 'node:fs'
import { CASES, PROJECTS, foretold, port, price } from './ports'
declare const process: { argv: string[] }
declare const console: { log: (...all: unknown[]) => void }
const ports = Object.fromEntries(CASES.map((which) => { const g = port(which, 1), { port: p } = g
  return [which, { ...foretold(g), lines: p.contracts, sailings: p.sailings, cranes: p.cranes, blocks: p.blocks.length, levels: p.levels, trade: p.trade.in }] }))
const projects = PROJECTS.map(({ name, from, to, buys }) => { const cash = price(port(from, 1), buys), gain = ports[to].keeps - ports[from].keeps
  return { name, from, to, buys, cash, gain, payback: cash / gain / 60 } })
writeFileSync(process.argv[3], JSON.stringify({ ports, projects }, null, 1) + '\n')
for (const [k, v] of Object.entries(ports)) console.log(k.padEnd(9), `$${(v.keeps / 1000).toFixed(1)}k`, `in time ${(v.inTime * 100).toFixed(0)}%`, v.lines.length, 'lines', JSON.stringify(v.sailings), 'drives', v.levels.craneSpeed, 'depth', v.levels.dredge)
for (const p of projects) console.log(p.name.padEnd(42), `$${(p.cash / 1e6).toFixed(1)}M`, `+$${(p.gain / 1000).toFixed(1)}k`, `${p.payback.toFixed(0)} h`, `needs $${(Math.max(p.gain / 2, p.cash / 9000) / 1000).toFixed(1)}k played`)
