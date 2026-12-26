// How near the averages of a port out of sight come to the port itself: `npm run bench:accuracy`. The same ports every time, frozen in
// `accuracy.json` with what was measured when they were chosen, so that whoever works on `outlook.ts` can see what it did. `BENCH_KEEP=<file>`
// writes the numbers of this run down in the same form. What is promised is held by `test/forecast.test.ts`; this only measures.
import { readFileSync, writeFileSync } from 'node:fs'
import { afterAll, test } from 'vitest'
import { compared, type Arranged } from '../test/compared'
import type { Setup } from '../test/ports'

interface Case { setup: Setup; arranged?: Arranged; was: Near }
interface Near { boxes: number; pays: number }
// `typical`: as chance made them up. `hard`: those of a hundred that were furthest off, and last a port whose
// yard fills up behind too slow a gate just while it is being measured. `arranged`: ordinary ports that the player has given berths
// kept for a line and a berth with first call on tractors, which the averages know nothing of.
const cases = JSON.parse(readFileSync(new URL('accuracy.json', import.meta.url), 'utf8')) as Record<string, Case[]>
const now: Record<string, (Near | null)[]> = {}

// How far off, whichever way: 1.25 is a quarter too much or a fifth too little.
const off = (ratio: number) => Math.max(ratio, 1 / ratio)
const told = (ratios: number[]) => {
  const sorted = ratios.map(off).sort((a, b) => a - b)
  const within = (most: number) => sorted.filter((one) => one <= most).length
  return `within 5% ${String(within(1.05)).padStart(2)}  within a fifth ${String(within(1.25)).padStart(2)} of ${sorted.length}  median ${sorted[sorted.length >> 1].toFixed(2)}  worst ${sorted.at(-1)!.toFixed(2)}  range ${Math.min(...ratios).toFixed(2)} to ${Math.max(...ratios).toFixed(2)}`
}

for (const [name, list] of Object.entries(cases)) test(name, () => {
  now[name] = list.map(({ setup, arranged }) => compared(setup, undefined, arranged))
  const lines: string[] = []
  for (const what of ['pays', 'boxes'] as const) {
    lines.push(`${name.padEnd(9)} ${what.padEnd(5)} then  ${told(list.map(({ was }) => was[what]))}`)
    lines.push(`${''.padEnd(9)} ${''.padEnd(5)} now   ${told(now[name].flatMap((one) => (one ? [one[what]] : [])))}`)
  }
  // Those few by name, for they are what there is to mend.
  if (name !== 'typical') list.forEach(({ setup, was }, k) => lines.push(`  ${setup.port.padEnd(11)} lines ${String(setup.lines).padStart(2)}  ${setup.yards.join() || 'one berth'}: pays ${was.pays.toFixed(2)} then, ${now[name][k]?.pays.toFixed(2) ?? 'too little to tell'} now`))
  console.log(lines.join('\n'))
}, 300_000)

afterAll(() => {
  if (!process.env.BENCH_KEEP) return
  const kept = Object.fromEntries(Object.entries(cases).map(([name, list]) => [name, list.map((one, k) => ({ ...one, was: now[name]?.[k] ?? one.was }))]))
  const rows = (list: unknown[]) => list.map((one) => `    ${JSON.stringify(one, (_, value: unknown) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value))}`).join(',\n')
  writeFileSync(process.env.BENCH_KEEP, `{\n${Object.entries(kept).map(([name, list]) => `  "${name}": [\n${rows(list)}\n  ]`).join(',\n')}\n}\n`)
})
