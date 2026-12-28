// Holds runs played again to the archived ones: every figure of every run has to be the same, but for how long it took to play.
//   node docs/economy-audit-1/compare-runs.mjs <folder of new results> [folder of archived ones]
import { existsSync, readFileSync, readdirSync } from 'node:fs'
const [fresh, kept = new URL('runs', import.meta.url).pathname] = process.argv.slice(2)
const key = ({ plan }) => JSON.stringify([plan.player, plan.hours, plan.seed, plan.owned, plan.name, plan.arm, plan.length])
// What the screen said before a trial (`said`, `best`, `then`) was only written down from the later trials on, so it is left out where the archived run has none of it.
const load = (file) => new Map(readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line)).map((run) => {
  delete run.seconds
  return [key(run), run]
}))
const text = (run, like) => run && JSON.stringify(Object.fromEntries(Object.entries(run).filter(([k]) => like && k in like)))
let bad = 0
for (const name of readdirSync(fresh).filter((name) => name.endsWith('.jsonl') && existsSync(`${kept}/${name}`))) {
  const [now, then] = [load(`${fresh}/${name}`), load(`${kept}/${name}`)]
  const differ = [...now].filter(([k, run]) => text(run, then.get(k)) !== text(then.get(k), then.get(k))).map(([k]) => k)
  bad += differ.length
  console.log(name.padEnd(22), `${now.size} played again, ${now.size - differ.length} the same`, differ.slice(0, 3).join(' '))
}
process.exitCode = bad ? 1 : 0
