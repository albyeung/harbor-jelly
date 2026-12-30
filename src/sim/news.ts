// Which stories run at a given hour. A story is dealt like a card, so all of them come round before one comes again, and it lasts some whole news days.
// Everything follows from the seed and the hour, so nothing of it has to be saved.
import { GOODS } from './balance/goods'
import { FIRST_NEWS, HERE, NEWS_EVERY, REGION, SHIP_KEYS, WORLD, type Stories, type Story } from './balance/news'
import { CALM, type News } from './port'
import { seeded } from './random'
import { PART_KEYS } from './balance/parts'

export interface Running { story: Story, ends: number, next: Story }
export type Teller = (hour: number) => Running

export function teller(seed: number, { days, list }: Stories): Teller {
  const roll = seeded(seed), told: { story: Story, ends: number }[] = []
  let ends = FIRST_NEWS - NEWS_EVERY * days[1], deck: Story[] = []
  const deal = (): Story => {
    if (!deck.length) {
      deck = list.slice()
      for (let k = deck.length - 1; k > 0; k--) {
        const other = Math.floor(roll() * (k + 1));
        [deck[k], deck[other]] = [deck[other], deck[k]]
      }
      if (deck[0] === told.at(-1)?.story) deck.push(deck.shift()!)
    }
    return deck.shift()!
  }
  const at = (hour: number) => {
    while (!told.length || ends <= hour) {
      ends += NEWS_EVERY * (days[0] + Math.floor(roll() * (days[1] - days[0] + 1)))
      told.push({ story: deal(), ends })
    }
    return told.find((one) => one.ends > hour)!
  }
  return (hour) => {
    const now = at(hour)
    return { ...now, next: at(now.ends).story }
  }
}
// The three that tell of Málaga: the world, its part of the world, and the port itself.
export const tellers = (seed: number): Teller[] => [teller(seed * 7919 + 1, WORLD), teller(seed * 131 + 2, REGION), teller(seed * 31 + 3, HERE)]

// What several stories come to together.
export function news(stories: Story[]): News {
  const all: News = structuredClone(CALM)
  for (const story of stories) {
    for (const way of ['in', 'out', 'deep'] as const) GOODS.forEach(({ id }, good) => { all[way][good] *= story[way]?.[id] ?? 1 })
    PART_KEYS.forEach((key, part) => { all.need[part] *= story.need?.[key] ?? 1 })
    SHIP_KEYS.forEach((key, kind) => { all.big[kind] *= story.big?.[key] ?? 1 })
    if (story.deepAll) all.deep = all.deep.map((times) => times * story.deepAll!)
    all.gas *= story.gas ?? 1
    all.run *= story.run ?? 1
  }
  return all
}
