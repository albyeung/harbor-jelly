// Sums up the runs in one or more files, each way of playing by itself: they are not weighed against one another, for
// nothing here says how many people play in which way.
//
//   node test/playtest/analyse.mjs runs.jsonl [more.jsonl] [--json=summary.json]
import { createReadStream, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const files = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const json = process.argv.find((arg) => arg.startsWith('--json='))?.slice(7)
const groups = new Map()
for (const file of files) {
  for await (const line of createInterface({ input: createReadStream(file) })) {
    if (!line) continue
    const run = JSON.parse(line)
    const { player, hours, owned, start } = run.plan
    const key = [player, hours, owned ?? start].filter(Boolean).join(' / ')
    if (!groups.has(key)) groups.set(key, [])
    delete run.saves
    groups.get(key).push(run)
  }
}
export const LEVELS = [0.1, 0.25, 0.5, 0.75, 0.9]
// A quantile of times where some runs never got there. All runs last equally long, so a quantile is known as long as that
// share of them did get there, and otherwise lies beyond the end of the runs: null, and never a guess.
function reached(times, count, p) {
  const sorted = [...times].sort((a, b) => a - b)
  const at = p * (count - 1)
  const [low, high] = [Math.floor(at), Math.ceil(at)]
  if (high >= sorted.length) return null
  return sorted[low] + (sorted[high] - sorted[low]) * (at - low)
}
const spread = (values) => LEVELS.map((p) => reached(values, values.length, p))
const LOOK = 15
const ACT = 5
const summary = {}
for (const [key, runs] of groups) {
  const names = [...new Set(runs.flatMap((run) => Object.keys(run.milestones)))]
  const milestones = Object.fromEntries(names.map((name) => {
    const hit = runs.filter((run) => run.milestones[name]).map((run) => run.milestones[name])
    const of = (pick) => LEVELS.map((p) => reached(hit.map(pick), runs.length, p))
    // Time at the screen is modelled, not measured: so many seconds for each look and for each thing done.
    return [name, { never: 1 - hit.length / runs.length, played: of((m) => m.played / 60), elapsed: of((m) => m.elapsed / 60), active: of((m) => (m.looks * LOOK + m.acts * ACT) / 60) }]
  }))
  const at = (run, seconds) => run.samples.filter((s) => s.elapsed <= seconds).at(-1)
  const horizons = [300, 900, 1800, 3600, 4 * 3600, 8 * 3600, 24 * 3600, 48 * 3600, 72 * 3600, 120 * 3600].filter((h) => runs.every((run) => run.elapsed >= h - 1 && at(run, h)))
  const curves = Object.fromEntries(horizons.map((h) => {
    const s = runs.map((run) => at(run, h))
    const col = (pick) => spread(s.map(pick))
    return [h, {
      earned: col((x) => x.earned), rate: col((x) => x.allRate), cash: col((x) => x.cash), permits: col((x) => x.permits), trust: col((x) => x.trust), lines: col((x) => x.lines),
      ports: col((x) => x.ports), wage: col((x) => x.wage), staff: col((x) => x.staff), levels: col((x) => x.levels), sunk: s.filter((x) => x.trust < 40).length / s.length,
    }]
  }))
  // What held the first port back, hour by hour.
  const holds = {}
  for (const run of runs) for (const s of run.samples) {
    const hour = Math.max(0, Math.ceil(s.played / 3600) - 1)
    for (const [why, n] of Object.entries(s.hold)) ((holds[hour] ??= {})[why] ??= 0), (holds[hour][why] += n)
  }
  for (const hour of Object.values(holds)) {
    const total = Object.values(hour).reduce((a, b) => a + b, 0)
    for (const why in hour) hour[why] = Math.round((hour[why] / total) * 1000) / 1000
  }
  const by = {}
  for (const run of runs) for (const [source, sum] of Object.entries(run.by)) by[source] = (by[source] ?? 0) + sum / runs.reduce((s, r) => s + r.earned, 0)
  summary[key] = { runs: runs.length, played: runs[0].played, elapsed: runs[0].elapsed, looks: spread(runs.map((r) => r.looks)), acts: spread(runs.map((r) => r.acts)), milestones, curves, holds, by }
}
if (json) writeFileSync(json, JSON.stringify(summary, null, 1))
const n = (x, d = 0) => (x === null ? '–' : Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : Math.abs(x) >= 1e4 ? `${Math.round(x / 1e3)}k` : x.toFixed(d))
for (const [key, s] of Object.entries(summary)) {
  console.log(`\n### ${key}: ${s.runs} runs, ${(s.played / 3600).toFixed(1)} h played, ${(s.elapsed / 3600).toFixed(1)} h gone by`)
  for (const [h, c] of Object.entries(s.curves)) {
    console.log(`  ${String(h / 60).padStart(5)} min  earned ${c.earned.map((x) => n(x)).join(' ')} | a minute ${c.rate.map((x) => n(x)).join(' ')} | cash ${n(c.cash[2])} permits ${n(c.permits[2])} trust ${n(c.trust[0])}/${n(c.trust[2])} lines ${n(c.lines[2])} ports ${n(c.ports[2])} wage ${n(c.wage[2], 2)} below 40%: ${Math.round(c.sunk * 100)}%`)
  }
  for (const [name, m] of Object.entries(s.milestones).sort((a, b) => a[1].never - b[1].never || (a[1].played[2] ?? 1e9) - (b[1].played[2] ?? 1e9))) {
    console.log(`  ${name.padEnd(16)} never ${String(Math.round(m.never * 100)).padStart(3)}%  played min ${m.played.map((x) => n(x)).join(' ')}  elapsed ${n(m.elapsed[2])}  active ${n(m.active[2], 1)}`)
  }
  console.log(`  income ${Object.entries(s.by).filter(([, x]) => Math.abs(x) > 0.002).map(([k, x]) => `${k} ${Math.round(x * 100)}%`).join(', ')}`)
  for (const hour of [0, 1, 3, 7]) if (s.holds[hour]) console.log(`  held in hour ${hour + 1}: ${Object.entries(s.holds[hour]).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${Math.round(x * 100)}%`).join(', ')}`)
}
