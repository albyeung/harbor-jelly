// Puts courses of play into words, and holds them against the aims. It passes and fails nothing.
import { minutesADay, company, growth, saving, type Founded, type Growth } from './metrics'
import type { Result } from './course'
import { TARGETS, type Target } from './targets'
import { COMPANY_SHARE } from '../../src/sim/balance/pay'
import { founding } from '../../src/sim/economy'

export const sum = (n: number): string => (n >= 1e6 ? `$${Number((n / 1e6).toPrecision(3))}M` : n >= 1e4 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`)
const range = (list: number[], digits = 1): string => {
  const [low, high] = [Math.min(...list), Math.max(...list)].map((n) => n.toFixed(digits))
  return low === high ? low : `${low} to ${high}`
}
const mark = ({ from = -Infinity, to = Infinity, status }: Target, values: number[]): string =>
  (status === 'undecided' ? 'nothing to hold it against' : values.every((n) => n >= from && n <= to) ? 'met' : values.some((n) => n >= from && n <= to) ? 'met by some' : 'MISSED')

export function report(results: Result[]): string {
  const out: string[] = ['# The economy by the averages', '', 'Nobody plays here: whoever follows the advice, no chance, no jams, no events. Small harbours. See docs/economy.md for what that leaves out.', '']
  const daily = results.filter(({ course: { hours } }) => hours.startsWith('day'))
  const long = results.filter(({ course: { days } }) => days >= 5)
  const known = new Map<Result, Growth>(results.map((one) => [one, growth(one)]))
  out.push('## Ports')
  for (const one of results) {
    const { course: { start, hours, days }, points } = one
    const { complete, last, unspent, ends, dry } = known.get(one)!
    out.push(`- ${start}, ${hours}, ${days} days: ${complete ? `goods and town complete on day ${complete.day}, after ${complete.played.toFixed(1)} h` : 'goods and town not complete'}; last thing bought that pays soon on day ${last.day} (${last.played.toFixed(1)} h); `
      + `longest wait before that ${dry.toFixed(1)} h of play; ends at ${sum(ends)} a minute with ${sum(unspent)} unspent and ${points[start].at(-1)!.lines} lines`)
  }
  const measured: Record<string, number[]> = {}
  // The company's purse as the course itself has it, against the second port's price at a harbour as small as the first.
  measured['port 2, day'] = daily.map(({ company: list }) => (list.find(({ money, ports }) => ports > 1 || money >= founding(1, 1))?.day ?? Infinity)).map((day) => Math.floor(day) + 1)
  const sums = long.map((one) => ({ one, founded: company(one.points[one.course.start], Array<number>(9).fill(1), one.course.hours) }))
  out.push('', '## The company, if every port grows as the one measured (a sum; past the days above it is a guess)')
  for (const { one: { course: { start, hours } }, founded } of sums) {
    out.push(`- like ${start}, ${hours}: ports 2 to ${founded.length + 1} on days ${founded.map(({ day }) => Math.floor(day)).join(', ')}; waits of ${founded.map(({ wait }) => wait.toFixed(1)).join(', ')} days`)
  }
  out.push('', '## Halfway, by each meaning of it, and what the tenth port then takes to save for with nine such ports')
  const days: number[] = []
  for (const { one, founded } of sums) {
    const { halfway } = known.get(one)!
    if (!halfway) { out.push(`- ${one.course.start}: unresolved, it was not complete in the time`); continue }
    const price = founding(9, 1)
    for (const [name, { played, takes }] of Object.entries(halfway)) {
      const wait = saving(price, 0, 9 * takes * COMPANY_SHARE, one.course.hours)
      days.push(wait)
      out.push(`- ${one.course.start}, half the ${name}: after ${played.toFixed(1)} h, taking in ${sum(takes)} a minute: ${wait.toFixed(0)} days for today's ${sum(price)}; seven days would be ${sum(7 * 9 * takes * COMPANY_SHARE * minutesADay(one.course.hours))}`)
    }
    const tenth = founded.at(8) as Founded | undefined
    if (tenth) out.push(`- ${one.course.start}, as the sum has it, where nearly all nine are complete by then: ${tenth.wait.toFixed(1)} days`)
  }
  measured['port 10, days of saving'] = days
  measured['last growth, day'] = long.map((one) => known.get(one)!.last.day)
  out.push('', '## Against the aims')
  for (const target of TARGETS) {
    const values = measured[target.measure]
    out.push(`- [${target.status}] ${target.says}. ${values?.length ? `${target.measure}: ${range(values)}. ${mark(target, values)}` : 'Not measured here'}`)
  }
  return out.join('\n')
}
