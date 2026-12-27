// The measures of PROTOCOL.md, worked out from results. Each run is one unit; nothing is averaged over kinds of player.
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export const load = (file) => {
  const text = existsSync(file) ? readFileSync(file, 'utf8') : existsSync(`${file}.gz`) ? gunzipSync(readFileSync(`${file}.gz`)).toString() : ''
  return text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
}
export const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
// A quantile where some never got there: null once it lies among those. `of` counts them all.
export function quantile(values, p, of = values.length) {
  const sorted = [...values].sort((a, b) => a - b)
  const at = p * (of - 1)
  const [low, high] = [Math.floor(at), Math.ceil(at)]
  return high >= sorted.length ? null : sorted[low] + (sorted[high] - sorted[low]) * (at - low)
}
export function wilson(hits, of) {
  if (!of) return [0, 1]
  const [z, p] = [1.96, hits / of]
  const mid = (p + (z * z) / (2 * of)) / (1 + (z * z) / of)
  const half = (z * Math.sqrt((p * (1 - p)) / of + (z * z) / (4 * of * of))) / (1 + (z * z) / of)
  return [Math.max(0, mid - half), Math.min(1, mid + half)]
}
let state = 20261226
const roll = () => (state = (state * 48271) % 2147483647) / 2147483647
// The 95% interval of what `measure` makes of one or two groups of runs.
export function bootstrap(groups, measure, draws = 10000) {
  const all = []
  for (let k = 0; k < draws; k++) {
    const value = measure(...groups.map((g) => Array.from(g, () => g[Math.floor(roll() * g.length)])))
    if (Number.isFinite(value)) all.push(value)
  }
  return [quantile(all, 0.025), quantile(all, 0.975)]
}
// The mean of a figure a run, and the difference between two groups, each with its interval.
export const average = (runs, of) => { const v = runs.map(of); return { mid: mean(v), range: bootstrap([v], mean, 4000), n: v.length } }
export const apart = (now, then, of) => { const [a, b] = [now.map(of), then.map(of)]; return { mid: mean(a) - mean(b), range: bootstrap([a, b], (x, y) => mean(x) - mean(y), 4000) } }

const LOOK = 15
const ACT = 5
export function milestone(runs, name) {
  const hit = runs.map((run) => run.milestones[name]).filter(Boolean)
  const of = (pick) => [0.25, 0.5, 0.75].map((p) => quantile(hit.map(pick), p, runs.length))
  return {
    n: runs.length, reached: hit.length, share: hit.length / runs.length, range: wilson(hit.length, runs.length), played: of((m) => m.played / 60), hours: of((m) => m.elapsed / 3600),
    active: of((m) => (m.looks * LOOK + m.acts * ACT) / 60), visits: of((m) => m.visits),
  }
}

const BOUGHT = ['buy', 'sign', 'found', 'order']
export const CLASSES = ['new step', 'growth', 'small step', 'nothing']
// Each check-in of a run, in the highest class it reaches.
export function checkIns(run, enough = 0.05) {
  const had = new Set()
  const [first] = run.checks
  const lines = {}
  const most = {}
  const home = run.ports[0].id
  lines[home] = most[home] = first.from.lines
  return run.checks.map(({ from, to }, k) => {
    const mine = run.log.filter(({ visit }) => visit === k + 1)
    let fresh = []
    for (const { kind, what, port } of mine) {
      if (kind === 'sign') {
        lines[port] = (lines[port] ?? 1) + 1
        if (lines[port] > (most[port] ?? 1)) (most[port] = lines[port]), fresh.push(`${lines[port]} lines`)
      } else if (kind === 'drop') lines[port] = (lines[port] ?? 1) - 1
      else if (kind === 'found') fresh.push('port')
      else if (kind === 'buy' && (what === 'berth' || what === 'dredge')) fresh.push(what)
      else if ((kind === 'buy' || kind === 'order') && !had.has(kind + what)) had.add(kind + what), fresh.push(kind === 'order' ? 'own ship' : what)
    }
    const change = to.able / Math.max(1, from.able) - 1
    const bought = mine.filter(({ kind }) => BOUGHT.includes(kind)).length
    return {
      kind: fresh.length ? 'new step' : change >= enough ? 'growth' : bought ? 'small step' : 'nothing', change, fresh, bought, setback: change <= -enough,
      from, to, asked: mine.filter(({ kind }) => kind === 'asked').length, spare: from.can, hold: to.hold, day: Math.floor(from.elapsed / 86400) + 1,
    }
  })
}
export const meaningful = ({ kind }) => kind === 'new step' || kind === 'growth'
export const longest = (flags) => { let [run, most] = [0, 0]; for (const f of flags) most = Math.max(most, (run = f ? run + 1 : 0)); return most }

// Spells of trouble at the first port, from what is written down every five minutes of play.
export function troubles(run) {
  const spells = []
  let from = null
  let sunk = null
  let below = 0
  const all = run.samples
  for (const { played, trust, lines } of all) {
    if (sunk !== null) {
      if (trust >= 60) spells.push({ from: sunk, minutes: (played - sunk) / 60, over: true }), (sunk = null), (from = null)
      continue
    }
    if (trust < 40 && lines >= 2) {
      from ??= played
      if (played - from >= 1200) sunk = from
    } else from = null
  }
  if (sunk !== null) spells.push({ from: sunk, minutes: (all.at(-1).played - sunk) / 60, over: false })
  below = all.filter(({ trust, lines }) => trust < 40 && lines >= 2).length / all.length
  return { spells, below }
}
// The middle of times that may still be running as they were last seen (Kaplan and Meier). null when fewer than half were ever over.
export function survival(times, p = 0.5) {
  let left = 1
  const sorted = [...times].sort((a, b) => a.t - b.t || Number(b.over) - Number(a.over))
  for (let i = 0; i < sorted.length; i++) if (sorted[i].over && (left *= 1 - 1 / (sorted.length - i)) <= 1 - p) return sorted[i].t
  return null
}
