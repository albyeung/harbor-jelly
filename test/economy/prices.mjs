// `npm run economy:prices`: writes `docs/economy-prices.md`, today's prices beside those proposed in `candidates.ts`. It changes nothing in the game.
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { folder, pack, play } from '../playtest/many.mjs'

const results = []
await play('../economy/worker.ts', [{ hours: 'day 3.5h', days: 5, start: 'sound', founds: false }], 1, (result) => results.push(result))
const file = join(folder, 'proposal.mjs')
await pack('../economy/proposal.ts', file)
const { proposal } = await import(file)
writeFileSync('docs/economy-prices.md', `${proposal(results)}\n`)
rmSync(folder, { recursive: true })
