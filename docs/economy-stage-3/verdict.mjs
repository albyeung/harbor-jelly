// node verdict.mjs <folder of results>: the marks of README.md, and what else is worth a look. Days are counted from 1.
import { readFileSync, readdirSync } from 'node:fs'

const runs = readdirSync(process.argv[2]).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${process.argv[2]}/${f}`)))
const DAYS = Array.from({ length: 14 }, (_, i) => i + 1)
const dayOf = (played) => Math.floor(Math.max(0, played - 1) / 12600) + 1
const k = (x) => `$${(x / 1000).toFixed(1)}k`
const pct = (x) => `${(100 * x).toFixed(1)}%`
// The most days running, up to one, on which nothing was bought.
const quiet = (buys, until) => {
  let [run, most] = [0, 0]
  for (const n of buys.slice(0, until)) {
    run = n ? 0 : run + 1
    most = Math.max(most, run)
  }
  return most
}
const all = { grows: true, buys: true, slows: true }

for (const r of runs) {
  const at = (n) => r.samples.filter((s) => s.elapsed <= (n - 1) * 86400 + 30600).at(-1)
  const able = (n) => at(n).each[0].able
  const bought = r.log.filter((l) => l.kind === 'buy')
  const buys = DAYS.map((n) => bought.filter((l) => dayOf(l.at) === n).length)
  const tenth = able(10) / able(9) - 1
  const before = able(10) / able(8) - 1
  const after = able(14) / able(12) - 1
  const marks = { grows: tenth >= 0.02, buys: quiet(buys, 14) <= 1, slows: after < before }
  for (const key of Object.keys(all)) if (!marks[key]) all[key] = false
  let gap = 0
  let was = 0
  for (const t of [...bought.map((l) => l.at), r.played]) {
    gap = Math.max(gap, t - was)
    was = t
  }
  const low = Math.min(...r.samples.filter((s) => s.lines >= 2).map((s) => s.trust))
  console.log(`${r.plan.player} ${r.plan.seed}, ${(r.played / 3600).toFixed(1)} hours of play`)
  console.log(`  takes a minute, end of days 1 to 14: ${DAYS.map((n) => k(able(n))).join(' ')}`)
  console.log(`  bought on days 1 to 14: ${buys.join(' ')}`)
  console.log(`  cash at the end of days 1 to 14, in millions: ${DAYS.map((n) => (at(n).cash / 1e6).toFixed(0)).join(' ')}`)
  console.log(`  ${marks.grows ? 'yes' : 'NO '} grew by ${pct(tenth)} on day 10`)
  console.log(`  ${marks.buys ? 'yes' : 'NO '} most days running without buying: ${quiet(buys, 14)} (up to day 10: ${quiet(buys, 10)}); longest time ${(gap / 3600).toFixed(1)} h of play; last bought on day ${dayOf(bought.at(-1).at)}`)
  console.log(`  ${marks.slows ? 'yes' : 'NO '} grew by ${pct(before)} over days 9 and 10, by ${pct(after)} over days 13 and 14`)
  console.log(`  lowest reliability with two lines or more: ${Math.round(low)}; at the end ${Math.round(r.samples.at(-1).trust)}, ${r.samples.at(-1).lines} lines`)
}
console.log(`\n${runs.length} games of 2`)
const words = { grows: 'still growing on day 10', buys: 'nothing longer than a day without a purchase', slows: 'slowed by the end' }
for (const [key, text] of Object.entries(words)) console.log(all[key] && runs.length === 2 ? 'PASS' : 'FAIL', text)
