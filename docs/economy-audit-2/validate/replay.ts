import './test/playtest/browser'
import fs from 'fs'
import { Play } from './test/harness'
import { reseed } from './src/sim/random'
import { UPGRADES } from './src/sim/game'
const dir = process.argv[2]
const own = (...ids: string[]) => (g: any) => { for (const p of g.ports) if (ids.includes(p.def.id) || ids[0] === '*') p.owned = true; const i = g.ports.findIndex((p: any) => p.def.id === ids[1]); if (i >= 0) g.active = i }
const max = (g: any) => { for (const port of g.owned) { port.levels.berth = 1; for (const u of UPGRADES) port.levels[u.id] = port.maxLevel(u.id); port.contracts = port.def.contracts.map((c: any) => c.id) } }
const jobs = [
  { name: 'new port, 2 h', seed: 11, ff: 7200, q: {} },
  { name: 'finished port, 30 min', seed: 12, ff: 1800, q: { levels: 'max' }, prep: max },
  { name: 'all twelve ports, 1 h', seed: 13, ff: 3600, q: { ports: '2' }, prep: own('*') },
  { name: 'Sound and Shanghai, 1 h', seed: 14, ff: 3600, q: { port: 'shanghai' }, prep: own('sound', 'shanghai') },
  { name: 'Sound and Shanghai, there and back', seed: 17, ff: 1800, q: { port: 'shanghai' }, prep: own('sound', 'shanghai'), legs: [['sound', 1800], ['shanghai', 300], ['sound', 1800], ['shanghai', 1200]] },
  { name: 'a port bought after 30 min', seed: 18, ff: 1800, q: {}, legs: [['amber', 1800, 1], ['sound', 1800]] },
] as any[]
reseed(21)
const g = new Play({ prepare: (g) => { own('sound', 'amber')(g); max(g); g.active = 0; for (const p of g.owned) p.contracts = p.contracts.slice(0, 5) } })
g.run(1200)
const save = g.save()
// A company that is asked something, and is closed with the question open while its player is at another port.
let asked = ''
for (let seed = 31; !asked; seed++) {
  reseed(seed)
  const a = new Play({ prepare: own('sound', 'amber') })
  for (let s = 0; s < 1000 && !a.events.current; s++) a.run(1)
  if (!a.events.current) continue
  a.run(5)
  a.travel(a.game.ports.find((p) => p.def.id === 'amber')!)
  a.run(5)
  asked = a.save()
}
jobs.push({ name: 'save opened after 9 h, 30 min', seed: 15, ff: 1800, q: {}, save, away: 9 * 3600 }, { name: 'save opened after 1 h, 30 min', seed: 16, ff: 1800, q: {}, save, away: 3600 },
  { name: 'closed on a question, 1 h away, 10 s', seed: 19, ff: 10, q: {}, save: asked, away: 3600 }, { name: 'closed on a question, 1 h away, 90 min', seed: 20, ff: 5400, q: {}, save: asked, away: 3600 })
const mine: any = {}
for (const j of jobs) {
  reseed(j.seed)
  const p = new Play(j.save ? { from: { save: j.save, away: j.away } } : { prepare: j.prep })
  p.run(j.ff)
  for (const [id, seconds, buy] of j.legs ?? []) {
    const to = p.game.ports.find((one) => one.def.id === id)!
    if (buy) { p.game.company = p.game.portPrice(to); if (!p.expand(to)) throw 1 } else p.travel(to)
    p.run(seconds)
  }
  const port = p.game.port, t = p.terminal
  mine[j.name] = { port: port.def.name, minutes: Math.round(p.game.time / 60), money: Math.round(p.game.money), reliability: Math.round(port.reliability), ...port.stats, yard: Math.round(t.yardFill * 100), waiting: t.waiting, rate: Math.round(port.rate * 60), company: Math.round(p.game.company), hint: t.hint(), hour: p.game.time, deciding: p.game.deciding, wage: p.game.wageLevel, permits: port.permits, lines: port.contracts, lost: Object.fromEntries(Object.entries(t.lost).map(([k, v]) => [k, Math.round(v as number)])) }
  j.query = { ...j.q, seed: String(j.seed), ff: String(j.ff), ...(j.legs && { legs: j.legs.map((l: any) => l.join(':')).join() }), ...(j.save ? {} : { fresh: '1' }) }
}
fs.writeFileSync(`${dir}/mine.json`, JSON.stringify(mine)); fs.writeFileSync(`${dir}/jobs.json`, JSON.stringify(jobs))
