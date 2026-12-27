// Puts played games into words: how each way of playing did beside the one that follows the advice, and what went wrong that the averages cannot see.
import type { Record_ } from '../playtest/record'
import { HOURS } from '../playtest/mind'
import { ALONE } from '../playtest/alone'
import { founding } from '../../src/sim/economy'
import { sum } from './report'

interface Game {
  plan: { player: string; hours: string; seed: number; length: number }; earned: number; played: number; seconds: number
  samples: Record_['samples']; ports: { trust: number; money: number; contracts: string[]; stats: { onTime: number; late: number; diverted: number } }[]
}
const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)]
const span = (list: number[], say: (n: number) => string): string => (list.length > 1 ? `${say(middle(list))} (${say(Math.min(...list))} to ${say(Math.max(...list))}, ${list.length} games)` : `${say(list[0])} (one game)`)

export function games(all: Game[]): string {
  const groups = new Map<string, Game[]>()
  for (const one of all) {
    const name = `${one.plan.player}, ${one.plan.hours}, ${one.plan.length / 3600} h`
    groups.set(name, [...(groups.get(name) ?? []), one])
  }
  const out = ['# The economy as played', '', 'Rules of play, not people: nothing here says how many would play so, or like it.', '']
  for (const [name, list] of groups) {
    const { player, hours, length } = list[0].plan
    const beside = groups.get(`advice, ${hours}, ${length / 3600} h`)
    const share = player !== 'advice' && beside ? list.flatMap((one) => beside.filter(({ plan }) => plan.seed === one.plan.seed).map(({ earned }) => one.earned / earned)) : []
    // The first time the company had a second port's price, or a second port.
    const ready = list.map(({ samples }) => samples.find(({ company, ports }) => ports > 1 || company >= founding(1, 1))?.elapsed)
    const bad = list.map(({ ports: [{ stats: { onTime, late, diverted } }] }) => (100 * (late + diverted)) / Math.max(1, onTime + late + diverted))
    // A port that the averages think well of and that takes in less than half as much, for half an hour on end.
    const stuck = list.filter(({ samples }) => {
      let row = 0
      return samples.some(({ each: [port], hold }) => {
        row = !hold.elsewhere && port.able > 2000 && port.rate < port.able / 2 ? row + 1 : 0
        return row >= 6
      })
    })
    out.push(`- ${name}${player in ALONE ? ' (never hears the advice)' : ''}: takings ${span(list.map(({ earned }) => earned), sum)}${share.length ? `, ${span(share, (n) => n.toFixed(2))} of the follower's` : ''}; `
      + `late or turned away ${span(bad, (n) => `${n.toFixed(0)}%`)}; ends with ${span(list.map(({ ports: [port] }) => port.contracts.length), String)} lines at ${span(list.map(({ ports: [port] }) => port.trust), (n) => `${n.toFixed(0)}%`)}; `
      + `second port within reach in ${ready.filter((at) => at !== undefined).length} of ${list.length}${ready.some((at) => at !== undefined) && HOURS[hours].turns.length ? `, on day ${ready.filter((at) => at !== undefined).map((at) => Math.floor(at! / 86400) + 1).join(', ')}` : ''}`
      + (stuck.length ? `; STUCK for half an hour or more: seed ${stuck.map(({ plan: { seed } }) => seed).join(', ')}` : ''))
  }
  return out.join('\n')
}
