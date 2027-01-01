// How the ships fared that are settled one by one, by whether the player saw their port: from trials with a `company` (`--experiment=looking`).
//
//   node test/playtest/singles.mjs trials.jsonl [more.jsonl]
//
// A file to a version: each has its own rows. `in port` is from coming in to putting to sea, `leapt` the share of the boxes that were paid for
// more at once than a crane can move. The range is a 95% one over the trials.
import { readFileSync } from 'node:fs'
import { spread } from '../../remote/shares.mjs'

const files = process.argv.slice(2)
const rows = {}
const put = (row, file, tally) => {
  rows[row] ??= {}
  rows[row][file] ??= []
  rows[row][file].push(tally)
}
for (const file of files) {
  for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
    const { plan, singles } = JSON.parse(line)
    const { start, rounds } = plan.company
    for (const [port, kinds] of Object.entries(singles.ports)) {
      const seen = rounds ? `goes on every ${String(rounds).padStart(3)} s` : port === start ? 'always seen' : 'never seen'
      for (const [kind, tally] of Object.entries(kinds)) put([kind.padEnd(5), plan.name.padEnd(16), seen.padEnd(18)].join('  '), file, tally)
    }
  }
}
const sum = (all, key) => all.reduce((total, one) => total + one[key], 0)
const share = (part, whole) => `${((100 * part) / Math.max(1, whole)).toFixed(1).padStart(5)}%`
for (const row of Object.keys(rows).sort()) {
  for (const [file, all] of Object.entries(rows[row])) {
    const version = files.length > 1 ? `${file.split('/').at(-1).replace('.jsonl', '').slice(-10)}  ` : ''
    if (row.startsWith('line')) {
      console.log(`${row}  ${version}$${(sum(all, 'held') / all.length).toFixed(0)} that waited was paid`)
      continue
    }
    const [ships, done] = [sum(all, 'ships'), sum(all, 'done')]
    const inPort = spread(all.filter((one) => one.ships).map((one) => one.seconds / one.ships))
    console.log([
      `${row}  ${version}${(ships / all.length).toFixed(1).padStart(5)} ships`, `in port ${inPort.mean.toFixed(0).padStart(4)} ± ${(inPort.half ?? 0).toFixed(0).padStart(3)} s`,
      `late ${share(sum(all, 'late'), ships)}`, `boxes paid for ${share(done, sum(all, 'boxes'))}`, `leapt ${share(sum(all, 'leapt'), done)}`, `$${(sum(all, 'paid') / ships).toFixed(0)} a ship for boxes`,
    ].join(', '))
  }
}
