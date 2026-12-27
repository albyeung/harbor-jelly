// Everything that was really played and may be used for fitting, each port with what was measured there.
import { readFileSync, existsSync } from 'node:fs'
import { founded } from './game/test/ports'
import { make } from './why-ports'
import { draw } from './why-draw'
import { port } from './ports'
import { outlook, FIT } from './game/src/sim/outlook'
import { outlook as before, FIT as WAS } from './game/src/sim/old'
import { keeps } from './game/src/sim/economy'
import type { Game } from './game/src/sim/game'
export interface Case { name: string; set: string; game: Game; pair?: string; keeps: number; rush?: number; ships?: number; good?: number; away?: number; stay?: number; runs: number }
export const read = (f: string) => existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []
export const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
// A short while brings more ships or fewer than the timetable does on average. That is luck, so the averages are asked about the ships that did come.
export function asOffered(game: Game, perHour: number): Game { const { port: p } = game, due = p.contracts.reduce((a, id) => a + 3600 / p.every(p.contract(id)), 0), every = p.every.bind(p); p.every = (c) => every(c) * due / perHour; return game }
export function played(file: string, set: string): Case[] {
  return read(file).map((r) => { const at = r.warm / 5, [a, b] = [r.bins[at], r.bins.at(-1)], h = r.count / 60, ships = r.ships.filter((s: any) => s[1] >= r.warm * 60), good = ships.filter((s: any) => s[5] <= 1).length, away = b[1] - a[1]
    return { name: `${set} ${r.plan.n} ${r.plan.buy || '-'}`, set: `${set} ${r.plan.stage}`, pair: `${r.plan.n}`, game: asOffered(port(r.plan)!, (ships.length + away) / h), keeps: (b[0] - a[0]) / r.count, rush: r.sums['yard busy'] / r.blocks, ships: ships.length / h, good: good / (ships.length + away), away: away / h, stay: r.sums.taken * r.count * 60 / ships.length, runs: 1 } })
}
export function diagnosis(): Case[] {
  const all = [1, 2, 3, 4].flatMap((n) => read(`runs${n}.jsonl`)).filter((r) => r.kind !== '#40')
  return [...new Set(all.map((r) => r.kind as string))].map((k) => { const l = all.filter((r) => r.kind === k), of = (f: (r: any) => number) => mean(l.map(f)), own = !k.startsWith('#')
    const good = (r: any) => r.real.ships.filter((s: any) => s.used <= 1).length
    return { name: k, set: own ? 'jelly sound' : 'diagnosis', pair: own ? 'F' : undefined, game: asOffered(own ? make(k, 1) : draw(+k.slice(1)).game, of((r) => (r.real.ships.length + r.real.diverted) * 3600 / r.span)), keeps: of((r) => r.real.keeps), rush: of((r) => r.real.sums['yard busy'] / r.blocks), ships: of((r) => r.real.ships.length * 3600 / r.span), good: of((r) => good(r) / (r.real.ships.length + r.real.diverted)), away: of((r) => r.real.diverted * 3600 / r.span), stay: of((r) => r.real.sums.taken * r.span / r.real.ships.length), runs: l.length } })
}
// The ports kept in the repository: what they really took is what was foretold of them then, by the very same code, divided by how far off that was.
// Where the yard fills up it hangs on the moment, so those are left out. Every other one is kept back, by its place in the list.
export function stored(half: 0 | 1): (Case & { boxes: number })[] {
  const all = JSON.parse(readFileSync('game/bench/accuracy.json', 'utf8')).typical
  return all.flatMap(({ setup, was }: any, n: number) => { if (n % 2 !== half) return []
    const game = founded({ ...setup, others: [], ships: [] }); game.port.reliability = 100
    const v = before(game, game.port); if (v.piling > 1e-9 || !(v.pays > 0)) return []
    return [{ name: `stored ${n}`, set: half ? 'stored, kept back' : 'stored', game, keeps: v.pays / was.pays * 60, boxes: v.boxes / was.boxes, runs: 1 }] })
}
export function says(game: Game, how: typeof outlook, gross = false) {
  let v = how(game, game.port); const piling = v.piling > 1e-9; if (piling) v = how(game, game.port, Infinity)
  const due = v.trips.reduce((a, t) => a + t.often, 0)
  return { keeps: gross ? v.pays * 60 : keeps(v.pays, game.payroll(game.port)) * 60, good: v.prompt / (v.prompt + v.late + v.diverted), away: v.diverted * 3600, ships: (v.prompt + v.late) * 3600, rush: v.inner.rush, stay: v.trips.reduce((a, t) => a + t.often * t.stay, 0) / due, boxes: v.boxes, piling, inner: v.inner }
}
export { outlook, before, FIT, WAS }
