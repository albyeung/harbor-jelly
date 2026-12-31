// `npm run bench`, and `submit speed` on GitHub's machines: `sim.bench.ts` in one file, as the game has it in its window and the playtests in
// their workers. Vitest runs file by file and looks an import up at every use, which takes up to three times as long and finds losses that
// are not there (`docs/performance.md`).
//
//   node bench/sim.mjs [folder of another version]
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const code = resolve(process.argv[2] ?? join(import.meta.dirname, '..'))
const { rolldown } = await import(pathToFileURL(createRequire(join(code, 'package.json')).resolve('rolldown')))
const parts = {
  // The little of a browser that the simulation asks for has to be there first. Versions from before 2026-12-31 ask for vitest too.
  start: ['browser', 'sim'].map((name) => `import ${JSON.stringify(join(code, { browser: 'test/playtest/browser.ts', sim: 'bench/sim.bench.ts' }[name]))}`).join('\n'),
  vitest: 'export const test = (_, run) => run()',
}
const folder = mkdtempSync(join(tmpdir(), 'harbor-bench-'))
try {
  const build = await rolldown({
    input: 'start', platform: 'node', logLevel: 'silent',
    plugins: [{ name: 'parts', resolveId: (id) => (id in parts ? `\0${id}` : null), load: (id) => parts[id.slice(1)] ?? null }],
  })
  await build.write({ file: join(folder, 'sim.mjs'), format: 'esm' })
  await import(pathToFileURL(join(folder, 'sim.mjs')))
} finally {
  rmSync(folder, { recursive: true })
}
