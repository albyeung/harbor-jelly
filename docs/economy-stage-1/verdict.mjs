// node verdict.mjs <folder of results>: the verdict by the marks of README.md from repeats 1 and 2, then what all repeats say of it.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const { projects } = JSON.parse(readFileSync(fileURLToPath(new URL('foretold.json', import.meta.url))))
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length
const sd = (l) => Math.sqrt(l.reduce((s, x) => s + (x - mean(l)) ** 2, 0) / (l.length - 1))
// 97.5% point of Student's t for so many degrees of freedom.
const T = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13]
const read = (which, n) => { const f = `${process.argv[2]}/${which}-${n}.json`; return existsSync(f) ? JSON.parse(readFileSync(f)).keeps : null }
const k = (x) => `${(x / 1000).toFixed(1)}k`
for (const { name, from, to, cash, gain } of projects) {
  const pairs = Array.from({ length: 16 }, (_, i) => [read(from, i + 1), read(to, i + 1)]).map(([a, b]) => (a === null || b === null ? null : b - a))
  const told = (g) => `gain ${k(g)} = ${(g / gain).toFixed(2)} of ${k(gain)}, pays back in ${g > 0 ? (cash / g / 60).toFixed(0) + ' h' : 'never'}`
  const passes = (g) => g >= gain / 2 && g > 0 && cash / g / 60 <= 150
  const first = pairs.slice(0, 2)
  if (first.includes(null)) { console.log(name, 'not played'); continue }
  console.log(`${passes(mean(first)) ? 'PASS' : 'FAIL'}  ${name}: ${told(mean(first))}`)
  const all = pairs.filter((x) => x !== null), half = T[all.length - 1] * sd(all) / Math.sqrt(all.length)
  if (all.length > 2) console.log(`      ${all.length} repeats: ${told(mean(all))}; 95% ${k(mean(all) - half)} to ${k(mean(all) + half)}; spread of one repeat ${k(sd(all))}; by all of them it would ${passes(mean(all)) ? 'pass' : 'fail'}`)
}
