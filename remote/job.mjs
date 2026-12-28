// What GitHub's machines do for an experiment (`.github/workflows/experiment.yml`), and `npm run remote -- try` does here:
//
//   node remote/job.mjs share <n> --code=<folder>[,<folder>] --out=<folder>     one machine's share
//   node remote/job.mjs gather --in=<folder of shares> --out=<folder>           everybody's put together
//
// The request comes in REQUEST, as JSON. Each folder of code is one of the commits asked for, in their order, with its packages installed.
// This program is always the one from `main`; only the game, its players and its benchmarks come from the commit under test.
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism, cpus, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { again, audit, check, compared, dealt, printOf, ratios, unitsOf } from './shares.mjs'

const [what, ...rest] = process.argv.slice(2)
const args = Object.fromEntries(rest.filter((arg) => arg.startsWith('--')).map((arg) => arg.slice(2).split(/=(.*)/s).slice(0, 2)))
const request = check(JSON.parse(process.env.REQUEST))
const { kind, refs, shares } = request
const out = resolve(args.out)
const jobs = Number(process.env.REMOTE_JOBS ?? availableParallelism())
const lines = (file) => existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : []
const jsonl = (list) => list.map((one) => `${JSON.stringify(one)}\n`).join('')
mkdirSync(out, { recursive: true })

function run(command, given, options) {
  const { status, error, stdout } = spawnSync(command, given, { stdio: ['ignore', options.keep ? 'pipe' : 'inherit', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 28, ...options })
  if (stdout) process.stdout.write(stdout)
  if (error) console.error(String(error))
  return { good: status === 0, said: stdout ?? '' }
}
const vitest = (code, given, env) => run(process.execPath, [join(code, 'node_modules/vitest/vitest.mjs'), 'run', ...given], { cwd: code, keep: true, env: { ...process.env, ...env } })

// The trials that the code itself lists, with the runs they go on from if they need any.
async function trialsOf(code) {
  const folder = mkdtempSync(join(tmpdir(), 'harbor-trials-'))
  const { rolldown } = await import(pathToFileURL(createRequire(join(code, 'package.json')).resolve('rolldown')))
  const build = await rolldown({ input: join(code, 'test/playtest/experiments.ts'), platform: 'node', logLevel: 'silent' })
  const file = join(folder, 'experiments.mjs')
  await build.write({ file, format: 'esm' })
  const { EXPERIMENTS } = await import(pathToFileURL(file))
  rmSync(folder, { recursive: true })
  if (!EXPERIMENTS[request.experiment]) throw new Error(`There are only these trials: ${Object.keys(EXPERIMENTS).join(', ')}`)
  return EXPERIMENTS[request.experiment](args.runs ? lines(args.runs) : [])
}

// A list of plans, by the playtest harness of that commit. What was done before something failed is kept.
function played(code, units) {
  const folder = mkdtempSync(join(tmpdir(), 'harbor-share-'))
  const [plans, file] = [join(folder, 'plans.json'), join(folder, 'runs.jsonl')]
  writeFileSync(plans, JSON.stringify(units.map(({ plan }) => plan)))
  run(process.execPath, [join(code, 'test/playtest/run.mjs'), `--plans=${plans}`, `--worker=${kind === 'trials' ? 'trial.ts' : 'worker.ts'}`, `--jobs=${jobs}`, `--out=${file}`], { cwd: code })
  const results = lines(file)
  rmSync(folder, { recursive: true })
  return results
}
// A trial gives back its plan without the save it began from, so the save is left out on both sides when they are matched.
const plain = ({ save: _, ...plan }) => printOf(plan)

async function share(n) {
  const began = Date.now()
  const codes = args.code.split(',').map((folder) => resolve(folder))
  if (codes.length !== refs.length) throw new Error('As many folders as commits')
  const units = unitsOf(request, kind === 'trials' ? await trialsOf(codes[0]) : [])
  const mine = dealt(units, n, shares)
  const rows = []
  // Every other machine begins with the second version, so that neither always has the cold one.
  const order = refs.map((ref, i) => ({ ...ref, code: codes[i] }))
  if (n % 2 === 0) order.reverse()

  if (kind === 'plays' || kind === 'trials') {
    const twice = again(units, n, shares)
    for (const { label, code } of order) {
      // Matched by plan, for several are played at a time and they end in any order. A save long enough to tell two plans apart would be missed, so it is looked for.
      const names = new Map([...mine.map((unit) => [plain(unit.plan), { key: unit.key }]), ...twice.map((unit) => [plain(unit.plan), { key: unit.key, again: true }])])
      if (names.size < mine.length + twice.length) throw new Error('Two plans that differ only in their save')
      for (const result of played(code, [...mine, ...twice])) rows.push({ ref: label, share: n, ...names.get(plain(result.plan)), print: printOf(result), result })
    }
  } else if (kind === 'deep') {
    for (const { label, code } of order) for (const { key, plan } of mine) {
      const from = Date.now()
      const { good, said } = vitest(code, plan.tests, { HARBOR_SEED: String(plan.seed), HARBOR_DEEP: String(plan.deep) })
      rows.push({ ref: label, share: n, key, failed: !good, result: { plan, seconds: (Date.now() - from) / 1000, passed: good, ...(!good && { said: said.slice(-20_000) }) } })
    }
  } else if (kind === 'accuracy') {
    for (const { label, code } of order) for (const { key, plan } of mine) {
      const file = join(out, `accuracy-${label}.json`)
      const { good, said } = vitest(code, ['--disable-console-intercept'], { HARBOR_BENCH: 'accuracy', BENCH_KEEP: file })
      rows.push({ ref: label, share: n, key, failed: !good, result: { plan, said, ports: good ? JSON.parse(readFileSync(file, 'utf8')) : null } })
    }
  } else {
    // In turns within the same few minutes, one, two, two, one, with nothing else going on.
    const taken = Object.fromEntries(refs.map(({ label }) => [label, []]))
    let good = true
    for (let k = 0; k < request.rounds; k++) for (const { label, code } of [...order, ...order.toReversed()]) {
      const file = join(mkdtempSync(join(tmpdir(), 'harbor-speed-')), 'bench.txt')
      good = vitest(code, [], { HARBOR_BENCH: 'sim', BENCH_MINUTES: String(request.minutes), BENCH_OUT: file }).good && good
      taken[label].push(Object.fromEntries((existsSync(file) ? readFileSync(file, 'utf8') : '').split('\n').flatMap((line) => {
        const found = /^(\S+)\s+([\d.]+) ms a step, worst .* boxes (\d+)\s+(\w+)$/.exec(line)
        return found ? [[found[1], { ms: Number(found[2]), boxes: Number(found[3]), print: found[4] }]] : []
      })))
    }
    for (const { label } of refs) rows.push({ ref: label, share: n, key: mine[0].key, failed: !good || taken[label].some((one) => !Object.keys(one).length), result: { plan: mine[0].plan, taken: taken[label] } })
  }

  writeFileSync(join(out, `share-${n}.jsonl`), jsonl(rows))
  // Kept beside the results: what the machine was, for speed is only to be compared on one and the same.
  writeFileSync(join(out, `share-${n}.about.json`), JSON.stringify({ share: n, units: units.map(({ key }) => key), seconds: (Date.now() - began) / 1000, node: process.version, processor: cpus()[0].model.trim(), processors: cpus().length }))
  const { missing } = audit(mine, refs, rows)
  if (missing.length || rows.some(({ failed }) => failed)) {
    console.error(`Not all of it came off: ${missing.length} missing, ${rows.filter(({ failed }) => failed).length} failed. What did is kept.`)
    process.exitCode = 1
  }
}

const n = (x, digits = 0) => x === null || x === undefined ? '–' : x.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const table = (head, body) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---|').join('')}`, ...body.map((row) => `| ${row.join(' | ')} |`)].join('\n')
// What two versions of a run are compared by.
const earned = ({ earned: all, marks }) => marks ? marks.at(-1)?.earned : all
const groupOf = ({ plan }) => plan.arm ? `${plan.name} / ${plan.arm}` : [plan.player, plan.hours, plan.owned ?? plan.start].filter(Boolean).join(' / ')

function gather() {
  const files = readdirSync(resolve(args.in), { recursive: true }).map((file) => join(resolve(args.in), file)).sort()
  const about = files.filter((file) => file.endsWith('.about.json')).map((file) => JSON.parse(readFileSync(file, 'utf8')))
  if (!about.length) throw new Error('No share arrived')
  // Everybody works the list out alike. If not, they were not doing the same experiment.
  const units = about[0].units.map((key) => ({ key }))
  const agreed = about.every((one) => String(one.units) === String(about[0].units))
  const rows = files.filter((file) => /share-\d+\.jsonl$/.test(file)).flatMap(lines)
  const checked = audit(units, refs, rows)
  const absent = Array.from({ length: shares }, (_, i) => i + 1).filter((k) => !about.some((one) => one.share === k))
  const nodes = [...new Set(about.map(({ node }) => node))]
  const whole = checked.whole && agreed && !absent.length && nodes.length === 1
  const once = rows.filter((row) => !row.again)
  const of = (label) => new Map(once.filter(({ ref }) => ref === label).map((row) => [row.key, row]))
  const said = []
  let comparison = null

  if (kind === 'plays' || kind === 'trials') {
    // One file for each version, as `run.mjs` would have written it, in the order of the plans. `analyse.mjs` and `compare.mjs` read them as they are.
    for (const { label } of refs) {
      const mine = of(label)
      writeFileSync(join(out, `runs-${label}.jsonl`), jsonl(units.flatMap(({ key }) => mine.has(key) ? [mine.get(key).result] : [])))
    }
    if (refs.length === 2) {
      const [before, after] = refs.map(({ label }) => of(label))
      const pairs = units.flatMap(({ key }) => {
        const [a, b] = [before.get(key), after.get(key)]
        const [from, to] = [a && earned(a.result), b && earned(b.result)]
        return from === undefined || to === undefined ? [] : [{ group: groupOf(a.result), before: from, after: to, same: a.print === b.print }]
      })
      comparison = compared(pairs)
      said.push(table(['Earned', refs[0].label, refs[1].label, 'change, 95% range', 'pairs', 'exactly alike'], Object.entries(comparison).map(([group, c]) =>
        [group, n(c.before), n(c.after), `${n(c.change.mean)} ± ${n(c.change.half)}`, c.change.n, c.same])))
    }
  } else if (kind === 'deep') {
    said.push(table(['Version', 'tests', 'seed', 'times as many', 'passed', 's'], once.map(({ ref, result: { plan, passed, seconds } }) => [ref, plan.tests.join(' '), plan.seed, plan.deep, passed ? 'yes' : '**no**', n(seconds)])))
    for (const { ref, result } of once.filter(({ failed }) => failed)) said.push(`\`HARBOR_SEED=${result.plan.seed} HARBOR_DEEP=${result.plan.deep} npx vitest run ${result.plan.tests.join(' ')}\` at ${ref} plays it again.`)
  } else if (kind === 'accuracy') {
    for (const { ref, result } of once) said.push(`${ref}\n\n\`\`\`\n${result.said.trim()}\n\`\`\``)
  } else {
    const [before, after] = refs.map(({ label }) => of(label))
    const middle = (list) => list.toSorted((a, b) => a - b).reduce((sum, x, i, all) => sum + (i === (all.length - 1) >> 1 || i === all.length >> 1 ? x : 0), 0) / (list.length % 2 ? 1 : 2)
    const names = Object.keys(once.find(({ result }) => result.taken[0])?.result.taken[0] ?? {})
    comparison = Object.fromEntries(names.map((name) => {
      const each = (row) => row?.result.taken.flatMap((one) => one[name] ? [one[name]] : []) ?? []
      const machines = units.map(({ key }) => [each(before.get(key)), each(after.get(key))]).filter(([a, b]) => a.length && b.length)
      const prints = (which) => [...new Set(machines.flatMap((pair) => pair[which].map(({ print }) => print)))]
      return [name, { ...ratios(machines.map(([a, b]) => ({ before: middle(a.map(({ ms }) => ms)), after: middle(b.map(({ ms }) => ms)) }))), prints: { [refs[0].label]: prints(0), [refs[1].label]: prints(1) } }]
    }))
    said.push(table(['Port', `time a step, ${refs[1].label} over ${refs[0].label}`, '95% range', 'machines', 'plays alike'], Object.entries(comparison).map(([name, c]) => {
      const [a, b] = Object.values(c.prints)
      return [name, n(c.ratio, 3), `${n(c.low, 3)} to ${n(c.high, 3)}`, c.n, a.length === 1 && b.length === 1 && a[0] === b[0] ? 'yes' : '**no**']
    })))
  }
  if (kind !== 'plays' && kind !== 'trials') writeFileSync(join(out, 'results.jsonl'), jsonl(once.map(({ ref, share: from, result }) => ({ ref, share: from, ...result }))))

  const busy = about.map(({ seconds }) => seconds)
  const summary = {
    request, tools: process.env.GITHUB_SHA ?? null, run: process.env.GITHUB_RUN_ID ?? null, at: new Date().toISOString(), whole, units: units.length, results: once.length, audit: { ...checked, agreed, absent, nodes }, comparison,
    machines: about.map(({ units: _, ...one }) => one), busy: { longest: Math.max(...busy), all: busy.reduce((a, b) => a + b, 0) },
  }
  writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 1))
  const { refs: _, ...asked } = request
  const text = [
    `## ${request.name}: ${whole ? 'complete' : 'NOT COMPLETE'}`,
    `${kind}, ${refs.map(({ label, sha, changed }) => `${label} = \`${sha}\`${changed ? ' **with changes that are in no commit**' : ''}`).join(', ')}. ${once.length} of ${units.length * refs.length} results from ${about.length} of ${shares} machines; ${checked.checkedTwice} played twice on different machines, ${checked.differs.length} of them otherwise.`,
    `Longest share ${n(summary.busy.longest)} s, all together ${n(summary.busy.all)} s. Processors: ${[...new Set(about.map(({ processor }) => processor))].join('; ')}. Node ${nodes.join(', ')}.`,
    `Asked for: \`${JSON.stringify(asked)}\``,
    ...(whole ? [] : [`Wrong: ${JSON.stringify(Object.fromEntries(Object.entries(summary.audit).filter(([, v]) => v === false || (Array.isArray(v) && v.length))))}`]),
    ...said,
  ].join('\n\n')
  writeFileSync(join(out, 'summary.md'), `${text}\n`)
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
  if (!whole) process.exitCode = 1
}

if (what === 'share') await share(Number(rest[0]))
else if (what === 'gather') gather()
else throw new Error('share or gather')
