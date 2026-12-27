// Plays the game many times over, without a window, and writes one line of JSON for each run.
//
//   node test/playtest/run.mjs --out=runs.jsonl --players=advice,casual --hours=always --seeds=1-24 --length=8h
//
// --start=<port id>    the harbour begun at, or --owned=<port id,...> to give a new company any harbour, famous or not
// --jobs=<n>           runs at a time (a third of the processor is left alone unless told otherwise)
// --plans=<file>       a JSON list of plans in place of all that
// --experiment=<name>  the matched trials of that name in `experiments.ts`, from earlier runs in --runs=<file> where they need any
// Nothing is read from or written to the player's own save: each run has a save of its own that ends with the process.
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { folder, pack, play, usual } from './many.mjs'

const args = Object.fromEntries(process.argv.slice(2).map((arg) => arg.replace(/^--/, '').split(/=(.*)/s).slice(0, 2)))
const seconds = (text) => Number(text.replace(/[hdm]$/, '')) * ({ h: 3600, d: 86400, m: 60 }[text.at(-1)] ?? 1)
const [from, to] = (args.seeds ?? '1-8').split('-').map(Number)
const lines = (file) => readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line))
async function trials(name) {
  const file = join(folder, 'experiments.mjs')
  await pack('experiments.ts', file)
  const { EXPERIMENTS } = await import(file)
  if (!EXPERIMENTS[name]) throw new Error(`There are only these experiments: ${Object.keys(EXPERIMENTS).join(', ')}`)
  return EXPERIMENTS[name](args.runs ? lines(args.runs) : [])
}
const plans = args.experiment ? await trials(args.experiment) : args.plans ? JSON.parse(readFileSync(args.plans, 'utf8')) : (args.owned ?? '').split(',').flatMap((owned) =>
  args.players.split(',').flatMap((player) => (args.hours ?? 'always').split(',').flatMap((hours) =>
    Array.from({ length: (to ?? from) - from + 1 }, (_, i) => ({
      player, hours, seed: from + i, length: seconds(args.length ?? '8h'), ...(args.start && { start: args.start }), ...(owned && { owned }),
      ...(args.every && { every: seconds(args.every) }), ...(args.luck && { luck: Number(args.luck) * (from + i) }), ...(args.step && { step: 1 / Number(args.step) }),
      ...(args.full && { hasty: false }), ...(args.noevents && { events: false }),
    })))))
const out = resolve(args.out ?? 'runs.jsonl')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, '')

const jobs = Number(args.jobs ?? usual())
const began = Date.now()
const done = await play(args.worker ?? (args.experiment ? 'trial.ts' : 'worker.ts'), plans, jobs, (result) => appendFileSync(out, `${JSON.stringify(result)}\n`))
rmSync(folder, { recursive: true })
console.log(`${done} runs in ${Math.round((Date.now() - began) / 1000)} s, in ${out}`)
