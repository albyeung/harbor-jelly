// node verdict.mjs <folder of results>: the marks of README.md, told of the whole company, and what else is worth a look. Days are counted from 1.
import { readFileSync, readdirSync } from 'node:fs'

const runs = readdirSync(process.argv[2]).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${process.argv[2]}/${f}`)))
const DAYS = Array.from({ length: 14 }, (_, i) => i + 1)
const dayOf = (played) => Math.floor(Math.max(0, played - 1) / 12600) + 1
const k = (x) => `$${(x / 1000).toFixed(0)}k`
const m = (x) => `$${(x / 1e6).toFixed(1)}M`
const pct = (x) => `${(100 * x).toFixed(1)}%`
const perDay = (log) => DAYS.map((n) => log.filter((l) => dayOf(l.at) === n).length)
// The most days running on which nothing was bought.
const quiet = (buys) => {
  let run = 0
  let most = 0
  for (const n of buys) {
    run = n ? 0 : run + 1
    most = Math.max(most, run)
  }
  return most
}
const all = { grows: true, buys: true, slows: true }

for (const r of runs) {
  const at = (n) => r.samples.filter((s) => s.elapsed <= (n - 1) * 86400 + 30600).at(-1)
  const able = (n) => at(n).each.reduce((sum, one) => sum + one.able, 0)
  // A port founded is a thing bought too.
  const founded = r.log.filter((l) => l.kind === 'found')
  const bought = r.log.filter((l) => l.kind === 'buy' || l.kind === 'found')
  const tenth = able(10) / able(9) - 1
  const before = able(10) / able(8) - 1
  const after = able(14) / able(12) - 1
  const marks = { grows: tenth >= 0.02, buys: quiet(perDay(bought)) <= 1, slows: after < before }
  for (const key of Object.keys(all)) if (!marks[key]) all[key] = false
  let gap = 0
  let was = 0
  let when = 0
  for (const t of [...bought.map((l) => l.at), r.played]) {
    if (t - was > gap) {
      gap = t - was
      when = was
    }
    was = t
  }
  const last = r.samples.at(-1)
  console.log(`${r.plan.player} ${r.plan.seed}, ${(r.played / 3600).toFixed(1)} hours of play`)
  console.log(`  ports founded: ${founded.map((l) => `${l.what} on day ${dayOf(l.at)} for ${m(l.cash)}`).join(', ')}`)
  console.log(`  all ports take a minute, end of days 1 to 14: ${DAYS.map((n) => k(able(n))).join(' ')}`)
  console.log(`  bought on days 1 to 14: ${perDay(bought).join(' ')}`)
  for (const one of last.each) {
    const here = perDay(r.log.filter((l) => l.kind === 'buy' && l.port === one.id))
    console.log(`    ${one.id.padEnd(9)} ${here.join(' ')} | at the end ${k(one.able)}, ${m(one.money)} in hand, ${one.lines} lines, reliability ${one.trust}`)
  }
  console.log(`  company's purse at the end of days 1 to 14: ${DAYS.map((n) => m(at(n).company)).join(' ')}`)
  console.log(`  ${marks.grows ? 'yes' : 'NO '} grew by ${pct(tenth)} on day 10`)
  console.log(`  ${marks.buys ? 'yes' : 'NO '} most days running without buying: ${quiet(perDay(bought))}; longest time ${(gap / 3600).toFixed(1)} h of play, from day ${dayOf(when + 1)}`)
  console.log(`  ${marks.slows ? 'yes' : 'NO '} grew by ${pct(before)} over days 9 and 10, by ${pct(after)} over days 13 and 14`)
}
console.log(`\n${runs.length} games of 2`)
const words = { grows: 'still growing on day 10', buys: 'nothing longer than a day without a purchase', slows: 'slowed by the end' }
for (const [key, text] of Object.entries(words)) console.log(all[key] && runs.length === 2 ? 'PASS' : 'FAIL', text)
