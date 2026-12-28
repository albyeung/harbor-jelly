// What closing and opening again, or cancelling a line and signing it again, does to the takings of one and the same port.
import './test/playtest/browser'
import { wipe } from './test/playtest/browser'
import { Play } from './test/harness'
import { reseed } from './src/sim/random'
import { UPGRADES } from './src/sim/game'
const PORTS_: Record<string, any> = {
  'young, 1 line': { levels: { crane: 2, carrier: 4, craneSpeed: 3, carrierSpeed: 3 }, lines: 1 },
  'young, 2 lines': { levels: { crane: 2, carrier: 5, craneSpeed: 4, carrierSpeed: 4 }, lines: 2 },
  'two berths, 4 lines': { levels: { berth: 2, crane: 4, carrier: 12, craneSpeed: 5, carrierSpeed: 5, dredge: 1, tug: 3, yardBlock: 4, stackHeight: 2, yardCrane: 3, gate: 3 }, lines: 4 },
}
const out: any = {}
for (const [name, set] of Object.entries(PORTS_)) for (const arm of ['left open', 're-signed when idle']) for (let seed = 1; seed <= 6; seed++) {
  wipe(); reseed(seed * 31 + 5)
  const play = new Play({ events: false, prepare: (g) => { const [p] = g.owned; Object.assign(p.levels, set.levels); for (const u of UPGRADES) p.levels[u.id] = Math.min(p.levels[u.id], p.maxLevel(u.id)); p.contracts = p.def.contracts.slice(0, set.lines).map((c: any) => c.id); p.reliability = 80; p.money = 0 } })
  play.run(600)
  const from = play.earned, p0 = play.game.owned[0].stats, boats = p0.onTime, late0 = p0.late
  const port = play.game.owned[0], t = play.terminal, ships = (t as any).ships as { stage: string }[]
  let gone = 0, hold = 0, times = 0
  play.run(3600, () => { if (arm === 'left open') return
    if (gone && play.played - gone >= 1) { for (const id of port.def.contracts.slice(0, set.lines).map((c: any) => c.id)) play.game.sign(port, id); gone = 0; hold = play.played + 60; times++; return }
    if (!gone && play.played >= hold && t.waiting === 0 && ships.every((x) => !x || x.stage === 'away')) { for (const id of [...port.contracts]) play.game.cancel(port, id); gone = play.played } })
  const p = play.game.owned[0]
  ;((out[name] ??= {})[arm] ??= []).push([play.earned - from, p.stats.onTime - boats, p.stats.late - late0, times])
}
const m = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
for (const [name, arms] of Object.entries<any>(out)) for (const [arm, r] of Object.entries<any>(arms)) { const d = r.map((x: any, i: number) => x[0] - arms['left open'][i][0]); const se = Math.sqrt(m(d.map((x: number) => (x - m(d)) ** 2)) / (d.length - 1)); console.log(name.padEnd(20), arm.padEnd(22), 'earned/h', Math.round(m(r.map((x: any) => x[0]))), 'diff', Math.round(m(d)), '+-', Math.round(2.57 * se), 'on time', m(r.map((x: any) => x[1])).toFixed(1), 'late', m(r.map((x: any) => x[2])).toFixed(1), 'times re-signed', m(r.map((x: any) => x[3])).toFixed(0)) }
