// `npm run economy`: whole days really played, by several kinds of player over several seeds. It takes some minutes, reports and never
// fails, and is run by hand or by the week (`.github/workflows/economy.yml`). `npm run economy -- --short` plays one hour of one game.
//   --out=<file>   keeps the games too, one line of JSON each    --jobs=<n>   games at a time
import { appendFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { folder, pack, play, usual } from '../playtest/many.mjs'
import { PLANS } from './plans.mjs'

const said = (name) => process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3)
const out = said('out')
const plans = process.argv.includes('--short') ? PLANS.short : PLANS.usual
const began = Date.now()
const results = []
if (out) writeFileSync(out, '')
await play('worker.ts', plans, Number(said('jobs') ?? usual()), (result) => {
  results.push(result)
  if (out) appendFileSync(out, `${JSON.stringify(result)}\n`)
})
const file = join(folder, 'games.mjs')
await pack('../economy/games.ts', file)
const { games } = await import(file)
const order = ({ plan }) => plans.findIndex((one) => one.player === plan.player && one.hours === plan.hours && one.seed === plan.seed && one.length === plan.length)
console.log(games(results.sort((a, b) => order(a) - order(b))))
console.log(`\n${plans.length} games in ${Math.round((Date.now() - began) / 1000)} s`)
rmSync(folder, { recursive: true })
