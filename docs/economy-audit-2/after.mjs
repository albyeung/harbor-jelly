// Three readings made only after every result was in, to explain what had been seen (they are named as such in the report):  node after.mjs <folder of results>
import { average, load, mean, quantile, troubles, wilson } from './measure.mjs'
const [dir] = process.argv.slice(2)
const pc = (x) => `${Math.round(100 * x)}%`
const all = load(`${dir}/v4/always.jsonl`)
const of = (player) => all.filter((r) => r.plan.player === player)

console.log('LATE SHIPS IN THE HOUR AFTER A LINE IS SIGNED, by what its card said (first eight hours)')
const rows = {}
for (const r of [...all, ...load(`${dir}/v4/workday.jsonl`)]) for (const x of r.log) {
  if (x.kind !== 'sign' || x.port !== r.ports[0].id) continue
  const [a, b] = [r.samples.findLast((s) => s.played <= x.at), r.samples.find((s) => s.played >= x.at + 3600)]
  if (!a || !b || b.played > 28800) continue
  const late = b.late - a.late
  ;(rows[`${r.plan.player} ${x.what.split(' ')[1]}`] ??= []).push(late / Math.max(1, late + b.onTime - a.onTime))
}
for (const [k, x] of Object.entries(rows)) console.log(k.padEnd(20), `${x.length} signed, ${pc(mean(x))} late, over a fifth late after ${pc(x.filter((y) => y > 0.2).length / x.length)}`)

console.log('\nLATE SHIPS AGAINST TIME HELD BY PERMITS, over runs')
const held = (r) => { let [on, sum] = [0, 0]; for (const s of r.samples) for (const [k, n] of Object.entries(s.hold)) if (k !== 'elsewhere') (sum += n), /permits/.test(k) && (on += n); return on / sum }
const late = (r) => { const { onTime, late } = r.ports[0].stats; return late / (late + onTime) }
const together = (a, b) => { const [x, y] = [mean(a), mean(b)]; return a.reduce((s, v, i) => s + (v - x) * (b[i] - y), 0) / Math.sqrt(a.reduce((s, v) => s + (v - x) ** 2, 0) * b.reduce((s, v) => s + (v - y) ** 2, 0)) }
for (const p of ['optimizer', 'expansionist', 'enthusiast', 'advice']) console.log(p.padEnd(13), together(of(p).map(late), of(p).map(held)).toFixed(2))

console.log('\nTHE HOURLY PLAYER')
for (const v of ['v1', 'v4']) {
  const runs = load(`${dir}/${v}/always.jsonl`).filter((r) => r.plan.player === 'spectator')
  const sunk = runs.filter((r) => troubles(r).spells.length)
  console.log(`${v}: trouble in ${sunk.length} of ${runs.length} (${wilson(sunk.length, runs.length).map(pc).join(' to ')}), over again in ${sunk.filter((r) => troubles(r).spells.every((s) => s.over)).length}, cash at the end ${Math.round(quantile(sunk.map((r) => r.samples.at(-1).cash), 0.5))}`)
  for (const r of runs) console.log(`  seed ${r.plan.seed}: signed ${r.log.filter((x) => x.kind === 'sign').map((x) => `${x.what} at ${Math.round(x.at / 60)} min`).join(', ') || 'nothing'}; trouble ${troubles(r).spells.map((s) => `from ${Math.round(s.from / 60)} min`).join(', ') || 'none'}`)
}
