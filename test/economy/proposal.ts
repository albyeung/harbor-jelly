// Today's prices and the proposed ones side by side, as a page.
import { climb, founding } from '../../src/sim/economy'
import { GOODS_PRICES } from '../../src/sim/balance/prices'
import { acquisitions, INTENTS, keepsAt, ladder, WAITS } from './candidates'
import { company, minutesADay } from './metrics'
import { sum } from './report'
import type { Result } from './course'

const times = (n: number) => `${n.toFixed(2)}×`
export function proposal([one]: Result[]): string {
  const { course: { start, hours }, points, buys, left } = one
  const list = points[start]
  const day = minutesADay(hours) / 60
  const out = ['# Prices today and prices from hours of saving', '', '**A proposal. The game uses none of it.** Made by `npm run economy:prices` from a course of play by the averages: '
    + `${start}, the advice followed, ${hours}. A day of that is worth ${day.toFixed(1)} hours of a port's income, time away counted in.`, '',
  'Saving is price over the income of the purse that pays. Payback is price over what the step adds. They are different things and stand apart.', '',
  '## Built at a port, paid by that port', '', '| Step | Bought after | Today | Proposed | Proposed to today | Saving today | Saving proposed | Payback today | Payback proposed |', '|---|---|---|---|---|---|---|---|---|']
  for (const intent of INTENTS) {
    const row = ladder(intent, list)
    const bought = buys.filter(({ port, what, cash }) => port === start && what === intent.row && cash > 0)
    for (const level of [0, 3, 7]) {
      const buy = bought[level]
      if (!buy) continue
      const [now, then] = [climb(GOODS_PRICES[intent.row as keyof typeof GOODS_PRICES], level), climb(row, level)]
      const keeps = keepsAt(list, buy.played) * 60
      out.push(`| ${intent.row} ${level + 1} | ${buy.played.toFixed(1)} h | ${sum(now)} | ${sum(then)} | ${times(then / now)} | ${(now / keeps).toFixed(2)} h | ${(then / keeps).toFixed(2)} h | ${buy.payback.toFixed(1)} h | ${((buy.payback * then) / now).toFixed(1)} h |`)
    }
  }
  const sizes = WAITS.map(() => 1)
  const [now, then] = [company(list, sizes, hours), acquisitions(list, WAITS, sizes, hours)]
  out.push('', '## New ports, paid by the company', '', 'By what all its ports bring the company at that stage, if each grows as this one did. Beyond the first days this is a sum and was never played.', '',
    '| Port | Today | Proposed | Day today | Day proposed | Wait today | Wait proposed |', '|---|---|---|---|---|---|---|')
  for (const [n, { port, price, day: at, wait }] of then.entries()) {
    const was = now[n] as (typeof now)[number] | undefined
    out.push(`| ${port} | ${sum(founding(n + 1, 1))} | ${sum(price)} | ${was ? Math.floor(was.day) : '-'} | ${Math.floor(at)} | ${was?.wait.toFixed(1) ?? '-'} | ${wait.toFixed(1)} |`)
  }
  const end = list.at(-1)!.keeps
  const { unbuilt, plans } = left[start]
  out.push('', '## What is still for sale when nothing pays soon', '', `${unbuilt} steps are unbuilt after ${one.course.days} days. By the averages, with all that has to come before each:`, '', '| Plan | Price | Saving | Adds a minute | Payback |', '|---|---|---|---|---|')
  for (const { what, cash, gain } of [...plans].sort((a, b) => b.gain - a.gain)) {
    const [first, ...rest] = what.split(' + ')
    out.push(`| ${rest.length > 1 ? `${first}, ${rest.length - 1} more and ${rest.at(-1)}` : what} | ${sum(cash)} | ${(cash / end / 60).toFixed(1)} h | ${gain < 0 ? '-' : ''}${sum(Math.abs(gain))} | ${gain > 0 ? `${Math.round(cash / gain / 60)} h` : 'never'} |`)
  }
  return out.join('\n')
}
