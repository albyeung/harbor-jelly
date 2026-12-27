// The questions asked once the first results were in (26 December 2026), answered from the runs the protocol had already planned:  node focus.mjs <folder of results>
// Measures marked * are not in PROTOCOL.md. They were chosen after the short visits had been seen but before any run of the baseline left open was.
import { writeFileSync } from 'node:fs'
import { apart, average, bootstrap, load, mean, quantile, survival, troubles } from './measure.mjs'
const [dir, out] = process.argv.slice(2)
const VERSIONS = ['v1', 'v2', 'v3', 'v4']
const HOURS = ['always', 'workday', 'visits', 'glances']
const runs = (v, h) => Object.groupBy(load(`${dir}/${v}/${h}.jsonl`), (r) => r.plan.player)

// * What a run did for the first time ever, and when (minutes of play): the new steps of the protocol, told apart from repeats and from winning back lost ground.
export function steps(run) {
  const had = new Set()
  const lines = { [run.ports[0].id]: 1 }
  const most = { [run.ports[0].id]: 1 }
  const at = []
  for (const { at: when, kind, what, port } of run.log) {
    let fresh = false
    if (kind === 'sign') {
      lines[port] = (lines[port] ?? 0) + 1
      if (lines[port] > (most[port] ?? 1)) (most[port] = lines[port]), (fresh = true)
    } else if (kind === 'drop') lines[port] = (lines[port] ?? 1) - 1
    else if (kind === 'found' || (kind === 'buy' && (what === 'berth' || what === 'dredge'))) fresh = true
    else if ((kind === 'buy' || kind === 'order') && !had.has(kind + what)) had.add(kind + what), (fresh = true)
    if (fresh) at.push(when / 60)
  }
  return at
}
// * The longest wait between two new steps, in minutes of play, the end of the run counted as one.
export const wait = (run) => { const at = [0, ...steps(run), run.played / 60]; return Math.max(...at.slice(1).map((t, i) => t - at[i])) }

// Of the minutes the first port was in sight, how many each thing held it for, over a stretch of play.
const KINDS = { cash: ['cash'], permits: ['permits', 'cash+permits'], ready: ['unattended'], line: ['line', 'trust', 'draught'], other: ['wait', 'full', 'crews'] }
function held(run, from, to, clock = 'played') {
  const sum = {}
  for (const s of run.samples) if (s[clock] > from && s[clock] <= to) for (const [k, n] of Object.entries(s.hold)) sum[k] = (sum[k] ?? 0) + n
  const all = Object.entries(sum).reduce((t, [k, n]) => (k === 'elsewhere' ? t : t + n), 0)
  return all ? Object.fromEntries(Object.entries(KINDS).map(([k, of]) => [k, of.reduce((t, o) => t + (sum[o] ?? 0), 0) / all])) : null
}
const F = { holds: [], mastery: [], change: [] }
for (const v of ['v1', 'v4']) for (const h of HOURS) for (const [p, list] of Object.entries(runs(v, h))) {
  const parts = h === 'always' ? Array.from({ length: 8 }, (_, i) => [i * 3600, (i + 1) * 3600, 'played']) : Array.from({ length: h === 'workday' ? 3 : 5 }, (_, i) => [i * 86400, (i + 1) * 86400, 'elapsed'])
  const by = parts.map((part) => { const x = list.map((r) => held(r, ...part)).filter(Boolean); return x.length ? Object.fromEntries(Object.keys(KINDS).map((k) => [k, mean(x.map((y) => y[k]))])) : null })
  const whole = list.map((r) => held(r, 0, Infinity)).filter(Boolean)
  F.holds.push({ v, h, p, n: list.length, by, all: Object.fromEntries(Object.keys(KINDS).map((k) => [k, average(whole, (x) => x[k])])), left: quantile(list.map((r) => r.ports[0].permits), 0.5) })
}
// Interaction set against what comes of it.
for (const v of VERSIONS) for (const h of HOURS) for (const [p, list] of Object.entries(runs(v, h))) {
  const hours = mean(list.map((r) => r.played)) / 3600
  F.mastery.push({
    v, h, p, n: list.length, looks: mean(list.map((r) => r.looks)) / hours, acts: mean(list.map((r) => r.acts)) / hours, steps: average(list, (r) => steps(r).length), wait: quantile(list.map(wait), 0.5),
    rate: [0.25, 0.5, 0.75].map((q) => quantile(list.map((r) => r.samples.at(-1).allRate), q)), earned: quantile(list.map((r) => r.earned), 0.5), trust: average(list, (r) => mean(r.samples.map((s) => s.trust))),
    late: average(list, (r) => { const { onTime, late } = r.ports[0].stats; return late / Math.max(1, late + onTime) }), below: average(list, (r) => troubles(r).below), ports: quantile(list.map((r) => r.ports.length), 0.5), lines: quantile(list.map((r) => r.ports[0].contracts.length), 0.5), berths: mean(list.map((r) => r.ports[0].levels.berth + 1)),
  })
}
// What each version changed against the one before it, player by player.
const WHAT = {
  'time below 40% reliability': (r) => troubles(r).below, 'ships late': (r) => r.ports[0].stats.late / Math.max(1, r.ports[0].stats.late + r.ports[0].stats.onTime), 'new steps': (r) => steps(r).length,
  'permits earned': (r) => r.ports[0].permits + r.log.reduce((s, x) => s + (x.port === r.ports[0].id ? x.permits ?? 0 : 0), 0), 'log2 pace at the end': (r) => Math.log2(Math.max(1, r.samples.at(-1).allRate)),
}
for (const h of ['always', 'visits', 'glances']) {
  const all = Object.fromEntries(VERSIONS.map((v) => [v, runs(v, h)]))
  for (const p of ['spectator', 'casual', 'novice', 'advice', 'careful', 'enthusiast']) for (const [what, of] of Object.entries(WHAT)) for (const [a, b] of [['v1', 'v2'], ['v2', 'v3'], ['v3', 'v4'], ['v1', 'v4']]) {
    const [then, now] = [all[a][p], all[b][p]]
    if (then && now) F.change.push({ h, p, what, step: `${a}>${b}`, from: mean(then.map(of)), to: mean(now.map(of)), ...apart(now, then, of) })
  }
}
if (out) writeFileSync(out, JSON.stringify(F, (k, v) => (typeof v === 'number' ? Number(v.toPrecision(5)) : v)))
const pc = (x) => (x === null || x === undefined ? '–' : `${Math.round(100 * x)}%`)
const f = (x, d = 0) => (x === null || x === undefined ? '–' : Math.abs(x) >= 1e4 ? `${Math.round(x / 1e3)}k` : x.toFixed(d))
console.log('\nHELD (share of minutes the first port is in sight): cash / permits / free to act / no line fits; permits hour by hour or day by day; permits in hand at the end')
for (const { v, h, p, n, by, all, left } of F.holds) console.log(`${v} ${h.padEnd(8)} ${p.padEnd(12)} n${n}  ${pc(all.cash.mid)} / ${pc(all.permits.mid)} (${all.permits.range.map(pc).join('–')}) / ${pc(all.ready.mid)} / ${pc(all.line.mid)}   ${by.map((x) => pc(x?.permits)).join(' ')}   left ${f(left, 1)}`)
console.log('\nMASTERY: looks and acts an hour of play, new steps, longest wait min, pace at the end $/min, late, below 40%, lines, berths, ports')
for (const m of F.mastery) if (m.v === 'v4' || m.v === 'v1') console.log(`${m.v} ${m.h.padEnd(8)} ${m.p.padEnd(12)} n${m.n} ${f(m.looks, 1)} looks ${f(m.acts, 1)} acts | steps ${f(m.steps.mid, 1)} (${m.steps.range.map((x) => f(x, 1)).join('–')}) wait ${f(m.wait)} | ${m.rate.map((x) => f(x)).join(' ')} | late ${pc(m.late.mid)} below ${pc(m.below.mid)} | ${m.lines} lines ${f(m.berths, 1)} berths ${m.ports} ports`)
console.log('\nCHANGE from version to version')
for (const c of F.change) console.log(`${c.h.padEnd(8)} ${c.p.padEnd(11)} ${c.what.padEnd(27)} ${c.step}  ${f(c.from, 2)} > ${f(c.to, 2)}   ${f(c.mid, 2)} (${c.range.map((x) => f(x, 2)).join(' to ')})`)
