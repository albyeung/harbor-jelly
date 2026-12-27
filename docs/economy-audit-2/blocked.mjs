// Sums up what `alternatives.ts` found:  node blocked.mjs <its output> [out.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { bootstrap, mean, quantile } from './measure.mjs'
export function blocked(rows, is = (x) => x.hold === 'permits' || x.hold === 'cash+permits') {
  const table = []
  for (const [key, list] of Object.entries(Object.groupBy(rows.filter(is), (x) => `${x.hours}|${x.player}`))) {
    const [hours, player] = key.split('|')
    const seeds = Object.values(Object.groupBy(list, (x) => x.seed))
    const part = (of) => { const v = seeds.map((g) => mean(g.map((x) => Number(of(x))))); return { mid: mean(v), range: bootstrap([v], mean, 4000) } }
    table.push({
      hours, player, moments: list.length, runs: seeds.length, cash: quantile(list.map((x) => x.cash), 0.5), any5: part((x) => (x.best?.share ?? 0) >= 0.05), any2: part((x) => (x.best?.share ?? 0) >= 0.02),
      chain: quantile(list.map((x) => x.chain?.share ?? 0), 0.5), goods: part((x) => !!x.goods), line: part((x) => (x.line?.share ?? 0) > 0), fineLine: part((x) => (x.fineLine?.share ?? 0) >= 0.05), other5: part((x) => [x.chain, x.goods, x.town, x.yard].some((o) => (o?.share ?? 0) >= 0.05)), allChain: quantile(list.map((x) => x.allChain.share), 0.5), chain5: part((x) => x.allChain.share >= 0.05),
      allTown: quantile(list.map((x) => x.allTown.share), 0.5), town5: part((x) => x.allTown.share >= 0.05), townSteps: quantile(list.map((x) => x.allTown.steps), 0.5), townCash: quantile(list.map((x) => x.allTown.cash), 0.5),
      yard: part((x) => (x.yard?.share ?? 0) >= 0.05), kinds: Object.fromEntries(Object.entries(Object.groupBy(list, (x) => x.best?.sort ?? 'none')).map(([k, x]) => [k, Math.round((100 * x.length) / list.length)])),
    })
  }
  return table
}
if (process.argv[1].endsWith('blocked.mjs')) {
  const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  const pc = (x) => `${Math.round(100 * x)}%`
  const r = (x) => `${pc(x.mid)} (${x.range.map(pc).join('–')})`
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ permits: blocked(rows), cash: blocked(rows, (x) => x.hold === 'cash') }, (k, v) => (typeof v === 'number' ? Number(v.toPrecision(4)) : v)))
  for (const [name, is] of [['HELD BY PERMITS', undefined], ['HELD BY CASH', (x) => x.hold === 'cash'], ['FREE TO ACT', (x) => x.hold === 'unattended']]) {
    console.log(`\n${name}`)
    for (const t of blocked(rows, is)) console.log(`${t.hours.padEnd(8)} ${t.player.padEnd(10)} ${t.moments} moments of ${t.runs} runs, cash ${Math.round(t.cash)} | one step of 5% at hand ${r(t.any5)}, of 2% ${r(t.any2)}, best ${JSON.stringify(t.kinds)} | best chain step ${(100 * t.chain).toFixed(1)}%, whole purse on chain ${(100 * t.allChain).toFixed(1)}% (5% or more: ${r(t.chain5)}) | on the town ${(100 * t.allTown).toFixed(1)}% in ${t.townSteps} steps for ${Math.round(t.townCash)} (5% or more: ${r(t.town5)}) | goods to be had ${r(t.goods)} | a line that pays ${r(t.line)}, by 5% and with no warning on its card ${r(t.fineLine)} | 5% by something else ${r(t.other5)} | yard 5% ${r(t.yard)}`)
  }
}
