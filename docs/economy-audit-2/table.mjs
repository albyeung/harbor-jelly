// Prints the measures of every group of runs:  node table.mjs <folder of results>
import { CLASSES, average, checkIns, load, longest, meaningful, milestone, quantile, survival, troubles } from './measure.mjs'
const [dir, only = 'glances,visits,always,recover'] = process.argv.slice(2)
const f = (x, d = 0) => (x === null || x === undefined ? '–' : Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : Math.abs(x) >= 1e4 ? `${Math.round(x / 1e3)}k` : x.toFixed(d))
const pc = (x) => `${Math.round(100 * x)}%`
const MARKS = ['2 lines kept', '3 lines kept', '5 lines kept', '8 lines kept', 'first permit', 'second berth', 'dredged 1', 'dredged 2', 'goods yard', 'first yard', 'first own ship', 'port 2', '$1000 a minute', '$3000 a minute']
for (const hours of only.split(',').filter((x) => x !== 'recover')) for (const v of ['v1', 'v2', 'v3', 'v4']) {
  const all = load(`${dir}/${v}/${hours}.jsonl`)
  if (!all.length) continue
  for (const [player, runs] of Object.entries(Object.groupBy(all, (r) => r.plan.player))) {
    const c = runs.map((r) => (r.checks ? checkIns(r) : []))
    const flat = c.flat()
    const t = runs.map(troubles)
    const spells = t.flatMap(({ spells }) => spells)
    console.log(`\n${v} ${hours} ${player} n=${runs.length}`)
    if (hours !== 'always' && runs[0].checks) {
      const m = average(c, (x) => x.filter(meaningful).length / x.length)
      console.log(`  check-ins: ${CLASSES.map((k) => `${k} ${pc(flat.filter((x) => x.kind === k).length / flat.length)}`).join(', ')} | meaningful ${pc(m.mid)} (${m.range.map(pc).join('–')}) | from day 2 ${pc(average(c, (x) => { const y = x.filter((z) => z.day > 1); return y.filter(meaningful).length / y.length }).mid)} | setbacks ${pc(flat.filter((x) => x.setback).length / flat.length)} | longest dry ${f(quantile(c.map((x) => longest(x.map((y) => !meaningful(y)))), 0.5), 1)}`)
      const holds = Object.entries(Object.groupBy(flat, (x) => x.hold)).map(([k, x]) => [k, x.length / flat.length]).sort((a, b) => b[1] - a[1])
      console.log(`  at the end held by ${holds.slice(0, 5).map(([k, x]) => `${k} ${pc(x)}`).join(', ')} | able ${[0.25, 0.5, 0.75].map((p) => f(quantile(c.map((x) => x.at(-1).to.able), p))).join(' ')} | lines ${f(quantile(c.map((x) => x.at(-1).to.lines), 0.5))} | asked ${f(average(runs, (r) => r.log.filter((x) => x.kind === 'asked').length).mid, 1)} wage ${f(quantile(runs.map((r) => r.wage), 0.5), 2)}`)
    } else console.log(`  asked ${f(average(runs, (r) => r.log.filter((x) => x.kind === 'asked').length).mid, 1)} wage ${f(quantile(runs.map((r) => r.wage), 0.5), 2)} lines ${f(quantile(runs.map((r) => r.ports[0].contracts.length), 0.5))}`)
    console.log(`  trouble: ${t.filter((x) => x.spells.length).length} of ${runs.length} runs, ${pc(t.reduce((s, x) => s + x.below, 0) / t.length)} of play, ${spells.length} spells, ${spells.filter((x) => x.over).length} over, middle length ${f(survival(spells.map((x) => ({ t: x.minutes, over: x.over }))))} min`)
    console.log(`  earned ${[0.25, 0.5, 0.75].map((p) => f(quantile(runs.map((r) => r.earned), p))).join(' ')}, away ${pc(average(runs, (r) => r.offline / r.earned).mid)}`)
    for (const name of MARKS) { const m = milestone(runs, name); if (m.reached) console.log(`    ${name.padEnd(16)} ${pc(m.share).padStart(4)}  played ${m.played.map((x) => f(x)).join('/')} min  gone by ${m.hours.map((x) => f(x, 1)).join('/')} h  check-in ${m.visits.map((x) => f(x)).join('/')}`) }
  }
}
if (only.includes('recover')) for (const v of ['v1', 'v4']) {
  const all = load(`${dir}/${v}/recover.jsonl`)
  for (const [key, g] of Object.entries(Object.groupBy(all, ({ plan }) => `${plan.harm} | ${plan.who ?? 'nobody'} | ${plan.hours} | after ${plan.prior.until} min`))) {
    const ok = g.filter((x) => !x.cannot)
    const times = (what, clock) => ok.map((x) => (x[what] ? { t: x[what][clock] / 60, over: true } : { t: x.end[clock] / 60, over: false }))
    console.log(v, key.padEnd(44), `n ${ok.length} (${g.length - ok.length} not possible) well again ${ok.filter((x) => x.healed).length}, played ${f(survival(times('healed', 'played')))} min, gone by ${f(survival(times('healed', 'elapsed')) / 60, 1)} h, visit ${f(quantile(ok.filter((x) => x.healed).map((x) => x.healed.visit), 0.5))} | outgrown ${ok.filter((x) => x.grown).length}, played ${f(survival(times('grown', 'played')))} | trust before ${f(mean2(ok.map((x) => x.before.trust)))} came ${f(mean2(ok.map((x) => x.came.trust)))} end ${f(mean2(ok.map((x) => x.end.trust)))}`)
  }
}
function mean2(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null }
