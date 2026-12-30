// What an experiment is made of, how it is dealt out to machines, and how it is put together again. Nothing here touches a disk or the
// network, so that `test/remote.test.ts` can hold it to its word. `docs/remote-experiments.md` says how to use it.
//
// An experiment is a list of units, worked out from the request alone. Every machine works out the same list and takes its own share, so
// nobody has to hand the list round, and whoever gathers the results knows what should be there.
import { createHash } from 'node:crypto'

export const KINDS = ['plays', 'trials', 'deep', 'accuracy', 'speed']
// GitHub allows 256 jobs in a matrix and, on its free plan, 20 at a time for everything the owner of the repository has. Two experiments at
// eight apiece leave four for the checks and for other people.
export const LIMITS = { shares: 40, atOnce: 8, inFlight: 2, minutes: 60, refs: 2 }
// Processor seconds for an hour of a game: measured from 0.4 to 4, by who plays and how far they come.
const HOUR = 2

const sorted = (value) => Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value
// The same however its parts are ordered.
export const keyOf = (value) => createHash('sha256').update(JSON.stringify(sorted(value))).digest('hex').slice(0, 16)

// `1-24` or `3,7,40-60`. A seed named twice is a mistake in the request, for it would count one run as two.
export function seedsOf(text) {
  const seeds = String(text).split(',').flatMap((part) => {
    const found = /^(\d+)(?:-(\d+))?$/.exec(part.trim())
    const [from, to] = [Number(found?.[1]), Number(found?.[2] ?? found?.[1])]
    if (!found || from < 1 || to < from || to - from >= 100_000) throw new Error(`Not a range of seeds: "${part}"`)
    return Array.from({ length: to - from + 1 }, (_, i) => from + i)
  })
  if (new Set(seeds).size < seeds.length) throw new Error(`A seed is named twice in "${text}"`)
  return seeds
}
export function secondsOf(text) {
  const found = /^(\d+(?:\.\d+)?)([smhd]?)$/.exec(String(text))
  if (!found) throw new Error(`Not a length of time: "${text}"`)
  return Number(found[1]) * { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[found[2]]
}

// Throws unless the request is one that can be carried out.
export function check(request) {
  const { kind, refs, shares } = request
  if (!KINDS.includes(kind)) throw new Error(`There are only these kinds: ${KINDS.join(', ')}`)
  if (!refs?.length || refs.length > LIMITS.refs || refs.some(({ sha }) => !/^[0-9a-f]{40}$/.test(sha))) throw new Error('One or two whole commit hashes are needed')
  if (kind === 'speed' && refs.length < 2) throw new Error('Speed on a borrowed machine only means something beside another version: give --against')
  if (!Number.isInteger(shares) || shares < 1 || shares > LIMITS.shares) throw new Error(`From 1 to ${LIMITS.shares} shares`)
  if (kind === 'plays' && !request.players?.length) throw new Error('Who is to play? Give --players')
  if (kind === 'trials' && !request.experiment) throw new Error('Which trials? Give --experiment')
  // The games made up by chance count what was in them, and with fewer than this too little is.
  if (kind === 'deep' && !(request.deep >= 3)) throw new Error('At least --deep=3')
  return request
}

// The units of an experiment. `trials` are those that `experiments.ts` lists, which only somebody who has the code can ask it.
export function unitsOf(request, trials = []) {
  const { kind } = request
  let plans
  if (kind === 'plays') {
    const { players, hours = ['always'], length, every, luck, start, owned = [''], keep } = request
    plans = owned.flatMap((port) => players.flatMap((player) => hours.flatMap((open) => seedsOf(request.seeds).map((seed) => ({
      player, hours: open, seed, length, ...(start && { start }), ...(port && { owned: port }), ...(every && { every }), ...(luck && { luck: luck * seed }), ...(keep && { keep }),
    })))))
  } else if (kind === 'trials') {
    // With seeds of one's own each arm is played from those in place of the few that are written down.
    const arms = new Map(trials.map(({ seed: _, ...arm }) => [keyOf(arm), arm]))
    plans = request.seeds ? [...arms.values()].flatMap((arm) => seedsOf(request.seeds).map((seed) => ({ ...arm, seed }))) : trials
  } else if (kind === 'deep') {
    // `forecast` draws its ports from a seed of its own, whatever it is told: twice would be the same twice. So it goes once, in full.
    const seeds = seedsOf(request.seeds)
    plans = [{ tests: ['forecast'], seed: seeds[0], deep: request.deep * seeds.length }, ...seeds.map((seed) => ({ tests: ['books', 'play.'], seed, deep: request.deep }))]
  } else if (kind === 'speed') plans = Array.from({ length: request.shares }, (_, i) => ({ machine: i + 1 }))
  else plans = [{ bench: 'accuracy' }]
  const units = plans.map((plan) => ({ key: keyOf(plan), plan }))
  if (!units.length) throw new Error('There is nothing to do')
  if (new Set(units.map(({ key }) => key)).size < units.length) throw new Error('The same run is in there twice')
  return units
}

// One machine's share, from 1. Dealt like cards, so that long games and short ones are spread about.
export const dealt = (units, share, shares) => units.filter((_, i) => i % shares === share - 1)
// What a machine plays over again to see that it comes to the same as elsewhere: the first of its neighbour's.
export const again = (units, share, shares) => shares > 1 ? dealt(units, (share % shares) + 1, shares).slice(0, 1) : []

// How many machines to ask for, so that each is busy for some five minutes: less, and most of the time goes on getting ready.
export function advised(units, { kind, refs, rounds = 1 }) {
  if (kind === 'speed') return 4
  if (kind === 'accuracy') return 1
  if (kind === 'deep') return Math.min(units.length, LIMITS.atOnce)
  const work = units.reduce((sum, { plan }) => sum + (((plan.prior?.until ?? 0) + (plan.warm ?? 0) + plan.length) / 3600) * HOUR, 0) * refs.length * rounds
  // Four processors, which are two that each do two things: they get through some two and a half times as much as one.
  return Math.max(1, Math.min(units.length, LIMITS.atOnce, Math.ceil(work / 2.5 / 300)))
}

// What came of a run, less how long it took, which is the machine's doing.
export const printOf = ({ seconds: _, ...result }) => keyOf(result)

// Whether everything is there, once, and came out the same wherever it was played twice.
// A row is { ref, key, print, again?, failed? }.
export function audit(units, refs, rows) {
  const wrong = { missing: [], twice: [], strange: [], failed: [], differs: [] }
  for (const { label } of refs) {
    const seen = new Map()
    const mine = rows.filter(({ ref }) => ref === label)
    for (const row of mine.filter((one) => !one.again)) {
      if (seen.has(row.key)) wrong.twice.push(`${label} ${row.key}`)
      seen.set(row.key, row)
      if (row.failed) wrong.failed.push(`${label} ${row.key}`)
    }
    const known = new Set(units.map(({ key }) => key))
    for (const { key } of units) if (!seen.has(key)) wrong.missing.push(`${label} ${key}`)
    for (const key of seen.keys()) if (!known.has(key)) wrong.strange.push(`${label} ${key}`)
    for (const row of mine.filter((one) => one.again)) if (seen.has(row.key) && seen.get(row.key).print !== row.print) wrong.differs.push(`${label} ${row.key}`)
  }
  return { ...wrong, checkedTwice: rows.filter((one) => one.again).length, whole: Object.values(wrong).every((list) => !list.length) }
}

const T = [NaN, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05, 2.04]
export const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length
// The mean and half the width of its 95% range (Student's t). One figure alone has no range, and says so.
export function spread(list) {
  if (list.length < 2) return { mean: list.length ? mean(list) : null, half: null, n: list.length }
  const m = mean(list)
  const deviation = Math.sqrt(list.reduce((sum, x) => sum + (x - m) ** 2, 0) / (list.length - 1))
  return { mean: m, half: ((T[list.length - 1] ?? 2) * deviation) / Math.sqrt(list.length), n: list.length }
}

// Two versions run by run, each pair from the same seed, for every way of playing. `pairs` is [{ group, before, after, same }].
export const compared = (pairs) => Object.fromEntries(Object.entries(Object.groupBy(pairs, ({ group }) => group)).map(([group, list]) => [group, {
  before: mean(list.map(({ before }) => before)), after: mean(list.map(({ after }) => after)), change: spread(list.map(({ before, after }) => after - before)), same: list.filter(({ same }) => same).length,
}]))

// How much longer a step takes than before, from machines that each ran both in turns. Every machine gives one figure, for machines differ
// from one another and not only from minute to minute. Worked out on the logarithm, so that twice and half weigh alike.
export function ratios(machines) {
  const { mean: m, half, n } = spread(machines.map(({ before, after }) => Math.log(after / before)))
  return { ratio: Math.exp(m), low: half === null ? null : Math.exp(m - half), high: half === null ? null : Math.exp(m + half), n }
}
