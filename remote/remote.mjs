// Long calculations on GitHub's machines in place of one's own: `npm run remote -- <what> …`. docs/remote-experiments.md explains.
//
//   submit <kind> [options]   starts one and prints its number at once. `--wait` stays until it is done and fetches it
//   get <number>              waits if need be, then puts the results into remote-results/<number>/
//   list                      what is under way and what came of the last ones
//   cancel <number>           stops one. `cancel --obsolete`: every one of yours whose branch has moved on or is gone
//   retry <number>            does the failed shares again, and those alone
//   pilot                     the same small experiment on one machine and on six: what is gained, and does it come out the same?
//   try <kind> [options]      the very same here, a share at a time, on the files as they are: for a handful of short runs. --code=<folder> tries another
//                             folder's in their place (a commit checked out by `git worktree`), --with=<folder> a second version beside them
//
// Kinds: plays (--players --seeds --length [--hours --owned --start --every --luck --keep]), trials (--experiment [--seeds --runs=<number>]),
// deep (--seeds [--deep=5]), accuracy, speed (--against [--rounds=2 --minutes=5]).
// Every one: --ref=<branch or commit> (or else the commit that is checked out), --against=<branch or commit>, --name, --shares, --repo, --dry.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LIMITS, advised, check, secondsOf, unitsOf } from './shares.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const [what, ...rest] = process.argv.slice(2)
const args = Object.fromEntries(rest.filter((arg) => arg.startsWith('--')).map((arg) => { const [name, value] = arg.slice(2).split(/=(.*)/s); return [name, value ?? true] }))
const [first] = rest.filter((arg) => !arg.startsWith('--'))
const WORKFLOW = 'experiment.yml'
const RESULTS = resolve(here, '..', 'remote-results')
const pause = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000))

class Mistake extends Error {}
function ask(command, given, { quiet = false } = {}) {
  const { status, stdout, stderr, error } = spawnSync(command, given, { encoding: 'utf8', maxBuffer: 1 << 28 })
  if (error) throw new Mistake(command === 'gh' ? 'This needs the GitHub CLI: https://cli.github.com, then `gh auth login`' : String(error))
  if (status !== 0) {
    if (quiet) return null
    throw new Mistake(`${command} ${given.slice(0, 3).join(' ')}: ${stderr.trim()}`)
  }
  return stdout.trim()
}
const git = (...given) => ask('git', given)
let repo = args.repo
// The branch whose workflow and `remote/` are used unless told otherwise.
let main
const gh = (...given) => ask('gh', given)
const inRepo = (...given) => gh(...given, '--repo', repo)

// Only where standard machines cost nothing.
function open() {
  // Not by `gh repo view`: that asks GraphQL, which Claude's cloud sessions may not. `gh` itself fills in {owner}/{repo}, from the folder.
  const about = JSON.parse(gh('api', `repos/${repo ?? '{owner}/{repo}'}`))
  if (about.visibility !== 'public') throw new Mistake(`${about.full_name} is not public, and there these machines cost money. Nothing was started.`)
  repo = about.full_name
  main = about.default_branch
}
// The branches as they are on GitHub now.
const branches = () => new Map(ask('git', ['ls-remote', '--heads', `https://github.com/${repo}`]).split('\n').filter(Boolean).map((line) => {
  const [sha, ref] = line.split('\t')
  return [ref.replace('refs/heads/', ''), sha]
}))

// A branch as it stands on GitHub, or a commit that is on one of its branches. Whatever has not been pushed is not there to be tried.
function commit(name, heads) {
  if (heads.has(name)) return { label: name, sha: heads.get(name), branch: name }
  const sha = ask('git', ['rev-parse', '--verify', '--quiet', `${name}^{commit}`], { quiet: true })
  if (!sha) throw new Mistake(`"${name}" is neither a branch of ${repo} nor a commit known here`)
  const at = [...heads].find(([, head]) => head === sha)?.[0]
  const on = at ?? [...heads].find(([, head]) => ask('git', ['merge-base', '--is-ancestor', sha, head], { quiet: true }) !== null)?.[0]
  if (!on) throw new Mistake(`${sha.slice(0, 10)} is on no branch of ${repo} (or \`git fetch\` first). Push it to a branch, never mind which, and try again.`)
  // An older commit asked for by its name is not made obsolete by what came after.
  return { label: sha.slice(0, 10), sha, branch: at ?? null }
}

const list = (value) => value === undefined ? undefined : String(value).split(',')
function requestOf(kind, refs) {
  if (kind === 'plays' && !args.length) throw new Mistake('How long is each game to be? Give --length, such as --length=8h')
  const request = {
    name: String(args.name ?? args.experiment ?? kind).replace(/[^\w.-]+/g, '-'), kind, refs: refs.map(({ label, ...ref }) => ({ label: label.replace(/[^\w.-]+/g, '-'), sha: ref.sha, ...(ref.changed && { changed: true }) })),
    ...(kind === 'plays' && { players: list(args.players), seeds: args.seeds ?? '1-8', length: secondsOf(args.length), hours: list(args.hours), owned: list(args.owned), start: args.start,
      every: args.every && secondsOf(args.every), luck: args.luck && Number(args.luck), keep: list(args.keep)?.map(secondsOf) }),
    ...(kind === 'trials' && { experiment: args.experiment, seeds: args.seeds }),
    ...(kind === 'deep' && { seeds: args.seeds ?? '1-4', deep: Number(args.deep ?? 5) }),
    ...(kind === 'speed' && { rounds: Number(args.rounds ?? 2), minutes: Number(args.minutes ?? 5) }),
    shares: 1,
  }
  if (request.refs.length === 2 && request.refs[0].label === request.refs[1].label) throw new Mistake('Those are one and the same')
  check(request)
  // How many trials there are only their own code knows, so there it is as many machines as go at once unless told otherwise.
  request.shares = Number(args.shares ?? (kind === 'trials' ? LIMITS.atOnce : advised(unitsOf(request), request)))
  // The matrix has no use for more machines than there are runs.
  if (kind !== 'trials' && kind !== 'speed') request.shares = Math.min(request.shares, unitsOf(request).length)
  return JSON.parse(JSON.stringify(check(request)))
}

const FIELDS = 'databaseId,displayTitle,status,conclusion,createdAt,updatedAt,url'
const experiments = (...more) => JSON.parse(inRepo('run', 'list', '--workflow', WORKFLOW, '--limit', '100', '--json', FIELDS, ...more))
const underWay = (runs) => runs.filter(({ status }) => status !== 'completed')
// What a title says: `name · branch@commit [· …] · mark`. A branch that is not followed has no `@`.
const followed = (title) => title.split(' · ').slice(1, -1).map((part) => part.split('@')).filter((part) => part.length === 2)

async function submit(kind, change = {}) {
  open()
  const heads = branches()
  // In the order they are compared: what there was, then what is new.
  const now = commit(args.ref ?? git('rev-parse', 'HEAD'), heads)
  const refs = args.against ? [commit(args.against, heads), now] : [now]
  if (!args.ref && git('status', '--porcelain', '--untracked-files=no')) console.error('Mind: what is changed here and not committed is not part of it.')
  const request = { ...requestOf(kind, refs), ...change }
  const busy = underWay(experiments())
  const mark = Math.random().toString(36).slice(2, 8)
  const title = [request.name, ...refs.map(({ branch, sha }) => branch ? `${branch}@${sha.slice(0, 10)}` : sha.slice(0, 10)), mark].join(' · ')
  // The same question about the same branches, by the same person: the newer one stops the older. A commit asked for by name is always the same question.
  const who = args.dry ? 'you' : gh('api', 'user', '--jq', '.login')
  const group = [who, request.name, ...refs.map(({ branch, sha }) => branch ?? sha.slice(0, 10))].join('/')
  const replaced = busy.filter((run) => run.displayTitle.split(' · ').slice(0, -1).map((part) => part.split('@')[0]).join('/') === group.split('/').slice(1).join('/'))
  if (busy.length - replaced.length >= LIMITS.inFlight) throw new Mistake(`${busy.length} experiments are under way, and more would keep the checks waiting (${busy.map(({ databaseId }) => databaseId).join(', ')}). Try again when one is done, or cancel one.`)
  const inputs = { title, group, request: JSON.stringify(request), machines: JSON.stringify(Array.from({ length: request.shares }, (_, i) => i + 1)), before: refs[0].sha, after: refs[1]?.sha ?? '', runs: args.runs ?? '' }
  if (args.dry) {
    console.log(JSON.stringify(inputs, null, 1))
    return null
  }
  // --tools=<branch> tries out a change to the workflow or to this folder itself.
  inRepo('workflow', 'run', WORKFLOW, '--ref', args.tools ?? main, ...Object.entries(inputs).flatMap(([name, value]) => ['-f', `${name}=${value}`]))
  for (let k = 0; k < 20; k++) {
    await pause(2)
    const mine = experiments().find(({ displayTitle }) => displayTitle === title)
    if (mine) {
      console.log(`${mine.databaseId}: ${title}, on ${request.shares} machines. ${mine.url}\nResults: npm run remote -- get ${mine.databaseId}`)
      return String(mine.databaseId)
    }
  }
  throw new Mistake('It was sent off but has not turned up in the list. See `npm run remote -- list` in a minute, before sending it again.')
}

const view = (id, fields) => JSON.parse(inRepo('run', 'view', id, '--json', fields))
async function finished(id) {
  for (let k = 0; ; k++) {
    let run = null
    // A long wait is not to end because the line dropped for once.
    try { run = view(id, 'status,conclusion') } catch (error) { if (k % 5 === 4) throw error }
    if (run?.status === 'completed') return run.conclusion
    await pause(Math.min(30, 10 + k))
  }
}
async function get(id) {
  // It names a folder that is emptied first.
  if (!/^\d+$/.test(id)) throw new Mistake(`"${id}" is not the number of an experiment`)
  open()
  const conclusion = await finished(id)
  const folder = join(RESULTS, id)
  if (conclusion === 'cancelled') throw new Mistake(`${id} was cancelled, or a newer one took its place`)
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  if (ask('gh', ['run', 'download', id, '--name', 'results', '--dir', folder, '--repo', repo], { quiet: true }) === null) throw new Mistake(`${id} ended as "${conclusion}" and left no results. See: gh run view ${id} --log-failed --repo ${repo}`)
  console.log(readFileSync(join(folder, 'summary.md'), 'utf8'))
  console.log(`In ${folder}: ${readdirSync(folder).join(', ')}`)
  if (conclusion !== 'success') {
    console.error(`It is not complete. \`npm run remote -- retry ${id}\` does what is missing again; a failure that comes back is the code's.`)
    process.exitCode = 1
  }
  return JSON.parse(readFileSync(join(folder, 'summary.json'), 'utf8'))
}

async function pilot() {
  Object.assign(args, { players: 'advice,optimizer', seeds: args.seeds ?? '1-24', length: args.length ?? '4h' })
  const found = []
  for (const shares of [1, 6]) {
    args.name = `pilot-${shares}`
    const id = await submit('plays', { shares })
    const summary = await get(id)
    const { createdAt, updatedAt, jobs } = view(id, 'createdAt,updatedAt,jobs')
    const at = (time) => Date.parse(time) / 1000
    const work = jobs.filter(({ name }) => name.startsWith('share'))
    found.push({ id, shares, whole: summary.whole, wall: at(updatedAt) - at(createdAt), waited: Math.max(...work.map(({ startedAt }) => at(startedAt) - at(createdAt))),
      longest: summary.busy.longest, all: summary.busy.all, ready: Math.max(...work.map(({ startedAt, completedAt }) => at(completedAt) - at(startedAt))) - summary.busy.longest })
  }
  const label = readdirSync(join(RESULTS, found[0].id)).find((name) => name.startsWith('runs-'))
  const played = found.map(({ id }) => readFileSync(join(join(RESULTS, id), label), 'utf8').trim().split('\n').map((line) => ({ ...JSON.parse(line), seconds: 0 })))
  const same = JSON.stringify(played[0]) === JSON.stringify(played[1])
  const result = { found, speedup: found[0].wall / found[1].wall, speedupOfTheWork: found[0].longest / found[1].longest, same }
  writeFileSync(join(RESULTS, 'pilot.json'), JSON.stringify(result, null, 1))
  console.log(`\n${JSON.stringify(result, null, 1)}`)
  if (!same || found.some(({ whole }) => !whole)) process.exitCode = 1
}

// What is in a folder, so that a run made here can be told apart from every other: its commit, and whether anything was changed since.
function version(folder) {
  const sha = ask('git', ['-C', folder, 'rev-parse', 'HEAD'])
  const changed = Boolean(ask('git', ['-C', folder, 'status', '--porcelain', '--untracked-files=no']))
  return { sha, ...(changed && { changed }) }
}
// The same two programs GitHub's machines run, one share after another.
function tryHere(kind) {
  // In the order they are compared, as in `submit`: what there was, then what is new.
  const codes = [...(args.with ? [resolve(args.with)] : []), resolve(args.code ?? join(here, '..'))]
  const request = requestOf(kind, (codes.length > 1 ? ['before', 'after'] : ['here']).map((label, i) => ({ label, ...version(codes[i]) })))
  const folder = mkdtempSync(join(tmpdir(), 'harbor-try-'))
  const env = { ...process.env, REQUEST: JSON.stringify(request), REMOTE_JOBS: String(Math.max(1, Math.floor((availableParallelism() * 2) / 3))) }
  const step = (...given) => spawnSync(process.execPath, [join(here, 'job.mjs'), ...given], { env, stdio: 'inherit' }).status
  const out = join(RESULTS, 'try')
  for (let k = 1; k <= request.shares; k++) step('share', String(k), `--code=${codes.join(',')}`, `--out=${join(folder, `share-${k}`)}`, ...(args.runs ? [`--runs=${resolve(args.runs)}`] : []))
  rmSync(out, { recursive: true, force: true })
  process.exitCode = step('gather', `--in=${folder}`, `--out=${out}`)
  rmSync(folder, { recursive: true })
  console.log(`In ${out}`)
}

try {
  if (what === 'submit') {
    const id = await submit(first)
    if (id && args.wait) await get(id)
  } else if (what === 'get' && first) await get(first)
  else if (what === 'pilot') await pilot()
  else if (what === 'try') tryHere(first)
  else if (what === 'list') {
    open()
    for (const { databaseId, displayTitle, status, conclusion, createdAt } of experiments().slice(0, 20)) console.log(`${databaseId}  ${createdAt}  ${(conclusion || status).padEnd(11)}  ${displayTitle}`)
  } else if (what === 'retry' && first) {
    open()
    inRepo('run', 'rerun', first, '--failed')
    console.log(`Results: npm run remote -- get ${first}`)
  } else if (what === 'cancel' && (first || args.obsolete)) {
    open()
    let ids = [first]
    if (!first) {
      const heads = branches()
      const mine = underWay(experiments('--user', gh('api', 'user', '--jq', '.login')))
      ids = mine.filter(({ displayTitle }) => followed(displayTitle).some(([branch, sha]) => !heads.get(branch)?.startsWith(sha))).map(({ databaseId }) => String(databaseId))
    }
    for (const id of ids) inRepo('run', 'cancel', id)
    console.log(ids.length ? `Stopped: ${ids.join(', ')}` : 'None of yours is out of date')
  } else throw new Mistake(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\nimport')[0].replaceAll(/^\/\/ ?/gm, ''))
} catch (error) {
  // A mistake in what was asked needs no list of where in the program it was noticed.
  console.error(error instanceof Mistake || !(error instanceof TypeError || error instanceof ReferenceError) ? error.message : error)
  process.exitCode = 1
}
