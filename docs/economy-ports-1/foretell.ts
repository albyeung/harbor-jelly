// The same two weeks by the averages, before any is played: node foretell.mjs "$(cat ../economy-proposal/candidate.json)" <out.json>
import './prices'
import '../../test/playtest/browser'
import { course } from '../../test/economy/course'
import { writeFileSync } from 'node:fs'
declare const process: { argv: string[] }
const { points, buys, founded, company } = course({ hours: 'day 3.5h', days: 14, start: 'sound', founds: true })
writeFileSync(process.argv[3], JSON.stringify({ points, buys, founded, company }))
