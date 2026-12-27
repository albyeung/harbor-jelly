// `npm run economy:quick`: how the economy unfolds by the averages, held against the aims (`targets.ts`). It reports and never fails, and is no part of the checks.
//   --out=<file>   keeps the courses too, one line of JSON each
import { appendFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { folder, pack, play } from '../playtest/many.mjs'

const out = process.argv.find((one) => one.startsWith('--out='))?.slice(6)
const plans = [
  { hours: 'day 3.5h', days: 6, start: 'sound', founds: false },
  { hours: 'day 3.5h', days: 6, start: 'amber', founds: false },
  { hours: 'day 3h', days: 2, start: 'sound', founds: false },
  { hours: 'day 4h', days: 2, start: 'sound', founds: false },
]
const began = Date.now()
const results = []
if (out) writeFileSync(out, '')
await play('../economy/worker.ts', plans, 4, (result) => {
  results.push(result)
  if (out) appendFileSync(out, `${JSON.stringify(result)}\n`)
})
const file = join(folder, 'report.mjs')
await pack('../economy/report.ts', file)
const { report } = await import(file)
const order = (one) => plans.findIndex((plan) => JSON.stringify(plan) === JSON.stringify(one.course))
console.log(report(results.sort((a, b) => order(a) - order(b))))
console.log(`\n${Math.round((Date.now() - began) / 1000)} s`)
rmSync(folder, { recursive: true })
