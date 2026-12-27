// Moves a few measured constants to where the ports for fitting want them, and no farther than that pays: straying from where they start costs.
import { cases, rate, tell, outlook, before, FIT } from './score'
const list = cases(), F = FIT as Record<string, number>, start = { ...F }
tell('old', rate(list, before as never)); tell('nothing fitted', rate(list, outlook))
const free = ['bays', 'jam', 'dig', 'sharp', 'spill', 'stray'], near: Record<string, number> = { jam: 0.05 }
const cost = () => rate(list, outlook).loss + 0.02 * free.reduce((a, k) => a + ((F[k] - start[k]) / (near[k] ?? start[k] * 0.3)) ** 2, 0) / free.length
let best = cost(); const step: Record<string, number> = Object.fromEntries(free.map((k) => [k, near[k] ?? start[k] * 0.15]))
for (let round = 0; round < 7; round++) for (const k of free) { let moved = false; for (const way of [1, -1]) { const was = F[k]; F[k] = Math.max(0.01, was + way * step[k]); const now = cost(); if (now < best - 1e-6) { best = now; moved = true; break } F[k] = was } if (!moved) step[k] /= 2 }
console.log(free.map((k) => `${k} ${start[k]} > ${F[k].toFixed(3)}`).join(', ')); tell('fitted', rate(list, outlook))
for (const r of rate(list, outlook).rows) if (!r.c.set.startsWith('stored')) console.log(r.c.name.padEnd(20), `keeps ${Math.exp(r.k).toFixed(2)} in time ${(100 * r.c.good!).toFixed(0)}: ${(100 * r.s.good).toFixed(0)} busy ${(100 * r.c.rush!).toFixed(0)}: ${(100 * r.s.rush).toFixed(0)} stay ${r.c.stay!.toFixed(0)}: ${r.s.stay.toFixed(0)}`)
