// Compares the arms of matched trials with one of them, seed by seed.
//
//   node test/playtest/compare.mjs trials.jsonl [--with=nothing] [--of=earned] [--pool]
//
// The range after each difference is a 95% one over the seeds (Student's t), and says how sure the figure is for that one port.
// --pool takes one figure for each port, as a share of what it took in with nothing done, and gives the range over the ports.
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const option = (name, otherwise) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1] ?? otherwise
const base = option('with', 'nothing')
const of = option('of', 'earned')
const trials = args.filter((arg) => !arg.startsWith('--')).flatMap((file) => readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line)))
const T = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09]
const mean = (a) => a.reduce((sum, x) => sum + x, 0) / a.length
const half = (a) => (a.length < 2 ? NaN : ((T[a.length - 1] ?? 1.98) * Math.sqrt(a.reduce((sum, x) => sum + (x - mean(a)) ** 2, 0) / (a.length - 1))) / Math.sqrt(a.length))
const late = (marks) => marks.late / Math.max(1, marks.late + marks.onTime)
const shares = {}
for (const [name, group] of Object.entries(Object.groupBy(trials, ({ plan }) => plan.name))) {
  const arms = Object.groupBy(group, ({ plan }) => plan.arm)
  const before = Object.fromEntries((arms[base] ?? []).filter(({ marks }) => marks.length).map(({ plan, marks }) => [plan.seed, marks.at(-1)]))
  const rows = Object.entries(arms).map(([arm, all]) => {
    const good = all.filter(({ marks }) => marks.length)
    if (!good.length) return { arm, cannot: all[0].cannot }
    const last = good.map(({ marks }) => marks.at(-1))
    const matched = good.filter(({ plan }) => before[plan.seed])
    const gains = matched.map(({ plan, marks }) => marks.at(-1)[of] - before[plan.seed][of])
    if (gains.length) (shares[arm] ??= []).push(mean(gains) / mean(Object.values(before).map((marks) => marks[of])))
    return { arm, all: mean(last.map((marks) => marks[of])), gain: gains.length ? mean(gains) : null, half: half(gains), late: mean(last.map(late)), trust: mean(last.map(({ trust }) => trust)), n: good.length }
  })
  if (args.includes('--pool')) continue
  console.log(`\n${name}`)
  for (const r of rows.sort((a, b) => (b.gain ?? 0) - (a.gain ?? 0))) {
    console.log(r.cannot ? `  ${r.arm.padEnd(38)} not possible: ${r.cannot}`
      : `  ${r.arm.padEnd(38)} ${of} ${r.all.toFixed(0).padStart(8)}  ${r.gain === null || r.arm === base ? '' : `${r.gain >= 0 ? '+' : ''}${r.gain.toFixed(0)} ± ${r.half.toFixed(0)}`.padStart(18)}  late ${(100 * r.late).toFixed(0)}%  reliability ${r.trust.toFixed(0)}  n ${r.n}`)
  }
}
if (args.includes('--pool')) for (const [arm, all] of Object.entries(shares).sort((a, b) => mean(b[1]) - mean(a[1]))) {
  console.log(`${arm.padEnd(38)} ${(100 * mean(all)).toFixed(1).padStart(7)}% ± ${(100 * half(all)).toFixed(1)}  over ${all.length} ports  (lowest ${(100 * Math.min(...all)).toFixed(0)}%, highest ${(100 * Math.max(...all)).toFixed(0)}%)`)
}
