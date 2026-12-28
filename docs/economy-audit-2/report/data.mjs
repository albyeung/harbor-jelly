// Turns results into the figures of the report:  node report/data.mjs <folder of results>
import { writeFileSync } from 'node:fs'
import { CLASSES, apart, average, bootstrap, checkIns, load, longest, mean, meaningful, milestone, quantile, survival, troubles, wilson } from '../measure.mjs'
const [dir] = process.argv.slice(2)
const VERSIONS = ['v1', 'v2', 'v3', 'v4']
const HOURS = ['glances', 'visits', 'always', 'workday']
const MARKS = ['first upgrade', '2 lines kept', '3 lines kept', '5 lines kept', 'first permit', 'second berth', 'dredged 1', 'dredged 2', 'goods yard', 'first yard', 'first own ship', 'port 2', '$1000 a minute', '$3000 a minute', '$10000 a minute']
const share = (list, is) => (list.length ? list.filter(is).length / list.length : null)
const all = {}
for (const v of VERSIONS) for (const h of HOURS) for (const run of load(`${dir}/${v}/${h}.jsonl`)) (((all[h] ??= {})[run.plan.player] ??= {})[v] ??= []).push(run)
const D = { runs: 0, played: 0, miles: {}, checks: {}, trouble: {}, earned: {}, asked: {} }
const late = (run, name, of) => { const m = run.milestones[name]; return m ? of(m) : Infinity }
for (const [h, players] of Object.entries(all)) for (const [p, versions] of Object.entries(players)) {
  for (const [v, runs] of Object.entries(versions)) {
    D.runs += runs.length
    D.played += runs.reduce((sum, r) => sum + r.played / 3600, 0)
    for (const name of MARKS) (((D.miles[h] ??= {})[name] ??= {})[p] ??= {})[v] = milestone(runs, name)
    const t = runs.map(troubles)
    const spells = t.flatMap((x) => x.spells)
    const sunk = t.filter((x) => x.spells.length).length
    ;((D.trouble[h] ??= {})[p] ??= {})[v] = {
      n: runs.length, runs: sunk, range: wilson(sunk, runs.length), below: mean(t.map((x) => x.below)), spells: spells.length, over: spells.filter((x) => x.over).length,
      length: survival(spells.map((x) => ({ t: x.minutes, over: x.over }))), end: share(runs, (r) => r.samples.at(-1).trust < 40 && r.samples.at(-1).lines >= 2),
    }
    ;((D.earned[h] ??= {})[p] ??= {})[v] = { at: [0.25, 0.5, 0.75].map((q) => quantile(runs.map((r) => r.earned), q)), away: mean(runs.map((r) => r.offline / r.earned)), lines: quantile(runs.map((r) => r.ports[0].contracts.length), 0.5), ports: quantile(runs.map((r) => r.ports.length), 0.5) }
    const said = (kind) => mean(runs.map((r) => r.log.filter((x) => x.kind === kind).length))
    ;((D.asked[h] ??= {})[p] ??= {})[v] = { asked: runs[0].checks ? said('asked') : null, lapsed: runs[0].checks ? said('lapsed') : null, wage: [0.25, 0.5, 0.75].map((q) => quantile(runs.map((r) => r.wage), q)) }
    if (!runs[0].checks || h === 'always') continue
    const c = runs.map((r) => checkIns(r))
    const flat = c.flat()
    const none = flat.filter((x) => x.kind === 'nothing')
    const holds = (list) => Object.fromEntries(Object.entries(Object.groupBy(list, (x) => x.hold)).map(([k, x]) => [k, x.length / list.length]))
    const days = Math.max(...flat.map((x) => x.day))
    const at = (enough) => average(runs, (r) => share(checkIns(r, enough), meaningful))
    // Not in the protocol, added when the first results were in: growth that only takes the port back to where it had been before.
    const fresh = c.map((list) => { let top = 0; return list.map((x) => { const beat = x.to.able > top * 1.02; top = Math.max(top, x.from.able, x.to.able); return x.kind === 'new step' || (x.kind === 'growth' && beat) }) })
    // What a stretch away paid a minute, against what the port took a minute as it was left. Only while there is one port, and for stretches of under eight hours.
    const pay = runs.map((r) => { const rates = []; for (let i = 1; i < r.checks.length; i++) { const [a, b] = [r.checks[i - 1].to, r.checks[i].from]; if (b.ports === 1 && a.rate > 0 && b.elapsed - a.elapsed <= 28800) rates.push((b.earned - a.earned) / ((b.elapsed - a.elapsed) / 60) / a.rate) } return rates.length ? quantile(rates, 0.5) : null }).filter((x) => x !== null)
    ;((D.checks[h] ??= {})[p] ??= {})[v] = {
      n: runs.length, of: c[0].length, kinds: CLASSES.map((k) => share(flat, (x) => x.kind === k)), good: at(0.05), low: at(0.02).mid, high: at(0.1).mid, fresh: average(fresh, (x) => share(x, Boolean)),
      later: average(c, (x) => share(x.filter((y) => y.day > 1), meaningful)), days: Array.from({ length: days }, (_, d) => share(flat.filter((x) => x.day === d + 1), meaningful)),
      setback: share(flat, (x) => x.setback), dry: [0.25, 0.5, 0.75].map((q) => quantile(c.map((x) => longest(x.map((y) => !meaningful(y)))), q)), holds: holds(flat), none: holds(none), spare: share(none, (x) => x.spare > 0),
      stamps: mean(runs.map((r) => mean(r.checks.map(({ from, to }, k) => 10 * (to.permits - from.permits + r.log.filter((x) => x.visit === k + 1).reduce((s, x) => s + (x.permits ?? 0), 0)) + to.stamps - from.stamps)))),
      cash: quantile(c.map((x) => x.at(-1).to.cash), 0.5), able: [0.25, 0.5, 0.75].map((q) => quantile(c.map((x) => x.at(-1).to.able), q)), pay: pay.length ? quantile(pay, 0.5) : null,
    }
  }
  // Baseline against the first version.
  const [now, then] = [versions.v4, versions.v1]
  if (!now || !then) continue
  for (const name of MARKS) for (const [clock, of] of [['hours', (m) => m.elapsed / 3600], ['played', (m) => m.played / 60]]) {
    const times = (runs) => runs.map((r) => late(r, name, of))
    const [a, b] = [quantile(times(now), 0.5), quantile(times(then), 0.5)]
    if (Number.isFinite(a) && Number.isFinite(b)) (D.miles[h][name][p].change ??= {})[clock] = { mid: a - b, range: bootstrap([times(now), times(then)], (x, y) => quantile(x, 0.5) - quantile(y, 0.5), 10000) }
  }
  if (D.checks[h]?.[p]?.v1 && D.checks[h][p].v4) D.checks[h][p].change = apart(now, then, (r) => share(checkIns(r), meaningful))
}
D.recover = []
for (const v of ['v1', 'v4']) for (const [key, g] of Object.entries(Object.groupBy(load(`${dir}/${v}/recover.jsonl`), ({ plan }) => JSON.stringify([plan.harm, plan.who ?? 'nobody', plan.hours])))) {
  const [harm, who, hours] = JSON.parse(key)
  const ok = g.filter((x) => !x.cannot)
  const times = (what, clock) => ok.map((x) => (x[what] ? { t: x[what][clock] / 60, over: true } : { t: x.end[clock] / 60, over: false }))
  const healed = ok.filter((x) => x.healed)
  D.recover.push({
    v, harm, who, hours, n: ok.length, skipped: g.length - ok.length, sunk: ok.filter((x) => x.came.trust < 40).length, healed: healed.length, range: wilson(healed.length, ok.length), played: survival(times('healed', 'played')), gone: survival(times('healed', 'elapsed')), worst: Math.max(...healed.map((x) => x.healed.played / 60)),
    visit: quantile(healed.map((x) => x.healed.visit), 0.5), grown: ok.filter((x) => x.grown).length, grownPlayed: survival(times('grown', 'played')), grownGone: survival(times('grown', 'elapsed')), end: mean(ok.map((x) => x.end.trust)),
  })
}
writeFileSync(new URL('data.json', import.meta.url), JSON.stringify(D, (k, v) => (typeof v === 'number' ? Number(v.toPrecision(5)) : v)))
console.log(`${D.runs} runs, ${Math.round(D.played)} hours of play`)
