// node verdict.mjs <folder of results>: the marks of README.md, and what else is worth a look.
import { readFileSync, readdirSync } from 'node:fs'

const DAY = 86400
const PORT2 = 75000
const STUCK = 7200
const runs = readdirSync(process.argv[2]).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${process.argv[2]}/${f}`)))
const dayOf = (played) => Math.min(3, Math.floor(Math.max(0, played - 1) / 12600))
const k = (x) => `$${(x / 1000).toFixed(1)}k`
const all = { port2: true, buys: true, stuck: true }

for (const r of runs) {
  const { player, seed } = r.plan
  // How things stood as the last sitting of a day ended.
  const at = (n) => r.samples.filter((s) => s.elapsed <= n * DAY + 30600).at(-1)
  const bought = r.log.filter((l) => l.kind === 'buy')
  const buys = [0, 1, 2, 3].map((n) => bought.filter((l) => dayOf(l.at) === n).length)
  // Trouble: two lines or more and a reliability under 40 for 20 minutes of play on end; over at 60. Looked at every five minutes.
  let low = 0
  let since = null
  let worst = 0
  for (const s of r.samples) {
    if (since === null) {
      low = s.lines >= 2 && s.trust < 40 ? low + 1 : 0
      if (low >= 5) since = s.played - 1200
    } else if (s.trust >= 60) {
      worst = Math.max(worst, s.played - since)
      since = null
      low = 0
    }
  }
  if (since !== null) worst = Math.max(worst, r.played - since)
  const last = r.samples.at(-1)
  const stuck = since !== null || worst > STUCK || last.cash < 0
  const pays = at(1).company >= PORT2
  if (player.startsWith('advice') && !pays) all.port2 = false
  if (buys.includes(0)) all.buys = false
  if (stuck) all.stuck = false
  let gap = 0
  let was = 0
  for (const t of [...bought.map((l) => l.at), r.played]) {
    gap = Math.max(gap, t - was)
    was = t
  }
  console.log([
    `${player} ${seed}`.padEnd(17), `company, end of days 1 and 2: ${k(at(0).company)} ${k(at(1).company)}${pays ? '' : ' TOO LITTLE'}`, `bought a day: ${buys.join(' ')}`, `longest without: ${(gap / 3600).toFixed(1)} h`,
    `takes a minute, end of each day: ${[0, 1, 2, 3].map((n) => k(at(n).each[0].able)).join(' ')}`, `lines ${last.lines}, reliability ${Math.round(last.trust)}`, `trouble ${Math.round(worst / 60)} min${stuck ? ' STUCK' : ''}`,
  ].join(' | '))
}
console.log(`\n${runs.length} games of 8`)
const marks = { port2: 'every follower can pay for port 2 by the end of day 2', buys: 'nobody has a day without buying anything', stuck: 'nobody is stuck' }
for (const [key, text] of Object.entries(marks)) console.log(all[key] && runs.length === 8 ? 'PASS' : 'FAIL', text)
