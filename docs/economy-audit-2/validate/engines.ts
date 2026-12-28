import './test/playtest/browser'
import { Play } from './test/harness'
import { chance, reseed } from './src/sim/random'
declare const JOB: { save: string; away: number; seed: number }
const out: unknown[] = []
for (const ff of [1, 1800]) {
  reseed(JOB.seed)
  const p = new Play({ from: { save: JOB.save, away: JOB.away } })
  p.run(ff)
  out.push([ff, chance(), p.terminal.port.stats.boxes, Math.round(p.terminal.port.stats.earned)])
}
// Functions whose rounding is left to the engine.
const f: Record<string, number> = {}
let s = 1
const r = () => (s = (s * 48271) % 2147483647) / 2147483647
for (const name of ['hypot', 'pow', 'sin', 'cos', 'exp', 'log', 'atan2', 'sqrt', 'tan', 'cbrt', 'expm1'] as const) {
  let sum = 0
  for (let i = 0; i < 20000; i++) { const x = (Math[name] as (...a: number[]) => number)(r() * 3, r() * 3); sum = (sum * 31 + (x * 2 ** 52) % 1e9) % 1e9 }
  f[name] = sum
}
console.log('STATS ' + JSON.stringify({ out, f }))
