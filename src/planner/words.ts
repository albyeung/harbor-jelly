// The words and figures of the planner. Money comes in thousands of dollars.
import { GOODS } from '../sim/balance/goods'
import { SHIP_KEYS, type Story } from '../sim/balance/news'
import { PARTS, PART_KEYS } from '../sim/balance/parts'
import { SHIPS } from '../sim/balance/ships'

const figure = (value: number) => value.toFixed(value < 9.995 ? 2 : value < 99.95 ? 1 : 0)
export function money(value: number): string {
  const size = Math.abs(value), sign = value <= -0.5 ? '−' : ''
  if (size < 0.5) return '$0'
  return `${sign}$${size < 999.5 ? `${Math.round(size)}K` : size < 999_500 ? `${figure(size / 1000)}M` : `${figure(size / 1e6)}B`}`
}
// What one crate or car fetches, in dollars and in three figures at the most.
export function each(value: number): string {
  const place = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, value))) - 2)
  return `$${(value < 100 ? +value.toFixed(value < 10 ? 2 : 1) : Math.round(value / place) * place).toLocaleString('en-US')}`
}
export const count = (many: number, name: string): string => `${many.toLocaleString('en-US')} ${name}${many === 1 ? '' : /(s|x|ch)$/.test(name) ? 'es' : 's'}`
// Ships an hour. Where they have grown there may be a half or a quarter of one: she comes every other hour, or every fourth.
export const howMany = (many: number): string => `${Math.floor(many) || (many % 1 ? '' : 0)}${['', '¼', '½', '¾'][(many % 1) * 4]}`
export const list = (names: string[]): string => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
export const start = (text: string): string => text && text[0].toUpperCase() + text.slice(1)
export const span = (hours: number): string => hours >= 47.5 ? count(Math.round(hours / 24), 'day') : hours >= 0.95 ? count(Math.round(hours), 'hour') : count(Math.max(1, Math.round(hours * 60)), 'minute')
export const goodName = (good: number): string => good < 0 ? 'nothing' : GOODS[good].name.toLowerCase()
export const shipNames = (kind: number): string => `${SHIPS[kind].name.toLowerCase()}s`

// Ships are called after towns, headlands and winds of the coast round Málaga.
const NAMES = ['Marbella', 'Nerja', 'Estepona', 'Ronda', 'Tarifa', 'Almería', 'Gibralfaro', 'La Caleta', 'Torrox', 'Frigiliana', 'Mijas', 'Coín', 'Antequera', 'Casares', 'Manilva', 'Benalmádena', 'Levante', 'Poniente', 'Terral', 'Pedregalejo', 'El Palo', 'Guadalhorce', 'Axarquía', 'Alborán', 'Cala Honda', 'Punta Mona', 'Motril', 'Salobreña', 'Almuñécar', 'Cómpeta', 'Macharaviaya', 'Álora', 'Ardales', 'Cartajima', 'Genalguacil', 'Ojén']
export const shipName = (id: number): string => NAMES[(id * 7 + Math.floor(id / NAMES.length)) % NAMES.length]

// What each part does, and what happens where it falls short. In the order of `PARTS`.
export const FOR = [
  'Pull every ship in and out, full or empty. Big kinds of ship need more. Too few, and ships are turned away.',
  'Cranes lift goods on and off the ships. Too small, and ships are turned away.',
  'Open ground for big and heavy goods. Too small, and ships are turned away.',
  'Hold oil, petrol and wine. Too few, and ships are turned away.',
  'A dry roof for goods that rain would ruin. Too small, and ships are turned away.',
  'Keep goods cool until they leave. Too few, and goods spoil. You are not paid for those.',
  'Watch over valuable goods. Too few, and some get stolen. You are not paid for those.',
  'Stands by goods that catch fire. Too small, and some burn. You are not paid for those.',
  'Wrap goods that go out, so they don’t break. Goods that come in don’t need it. Too few, and some break. You are not paid for those.',
  'Checks goods that come in. Goods that go out don’t need it. Too small, and ships are turned away.',
  'Take heavy goods to and from the port. Too few, and ships are turned away.',
  'Trucks bring goods and fetch them here. Too small, and ships are turned away.',
]
const VERB = ['pull', 'handles', 'holds', 'hold', 'hold', 'hold', 'cover', 'covers', 'wrap', 'clears', 'carry', 'passes']
export const NAME = PARTS.map((name) => name.toLowerCase())
// How a part fell short, for a ship that was turned away or lost goods over it.
export const LACK = PARTS.map((_, part) => [0, 3, 4, 5, 6, 8, 10].includes(part) ? `too few ${NAME[part]}` : `${NAME[part]} too small`)
export const LOST: Record<number, string> = { 5: 'spoiled', 6: 'stolen', 7: 'burned', 8: 'broken' }
export const ILL = ['Old tugs', 'Short of hands', 'Cramped', 'Old tanks', 'Damp', 'Hot summers', 'Light fingers in town', 'Wooden houses near', 'Clumsy hands', 'Strict office', 'Slow rails', 'Narrow streets']
export const WELL = ['Strong tugs', 'Good crews', 'Wide ground', 'New tanks', 'Dry air', 'Cool air', 'Honest town', 'Stone houses', 'Careful hands', 'Free port', 'Good railway', 'Wide roads']

// A share of all there is, and never more.
export const share = (of: number): string => `${Math.round(Math.max(0, Math.min(1, of)) * 100)}%`
export const percent = (times: number): number => Math.round(Math.abs(times - 1) * 100)
export const good = (yes: boolean, text: string): string => `<span class="${yes ? 'up' : 'down'}">${text}</span>`
// A price that is up or down, or nothing.
export const arrow = (times: number): string => percent(times) < 1 ? '' : good(times > 1, `${times > 1 ? '▲' : '▼'}${percent(times)}%`)
// A part does so much more or less for each point, when each ship takes `times` as much of it.
const strength = (times: number) => Math.round(Math.abs(1 / times - 1) * 20) * 5
export const work = (part: number, times: number): string => `${VERB[part]} ${good(times < 1, `${strength(times)}% ${times > 1 ? 'less' : 'more'}`)}`
export const able = (times: number): string => percent(times) < 1 ? '' : good(times < 1, `${times > 1 ? '▼' : '▲'}${strength(times)}%`)
const buyers = (times: number): string => times === 2 ? 'twice the buyers' : `${percent(times)}% more buyers`

// A story in plain words, goods that change alike told together. `mine`: goods to pick out.
export function tell(story: Story, mine: number[] = []): string[] {
  const told: string[] = [], alike = new Map<string, number[]>()
  const name = (one: number) => mine.includes(one) ? `<b>${goodName(one)}</b>` : goodName(one)
  const names = (goods: number[]) => {
    const text = list(goods.map(name))
    return text.startsWith('<b>') ? `<b>${start(text.slice(3))}` : start(text)
  }
  GOODS.forEach(({ id }, place) => {
    const key = `${story.in?.[id] ?? ''}/${story.out?.[id] ?? ''}`
    if (key !== '/') alike.set(key, [...alike.get(key) ?? [], place])
  })
  for (const [key, goods] of alike) {
    const [comesIn, goesOut] = key.split('/').map(Number)
    told.push(`${names(goods)}${comesIn && comesIn === goesOut ? ` ${arrow(comesIn)} both ways` : [comesIn ? ` coming in ${arrow(comesIn)}` : '', goesOut ? ` going out ${arrow(goesOut)}` : ''].filter(Boolean).join(',')}`)
  }
  const together = (of: Partial<Record<string, number>> = {}) => {
    const groups = new Map<number, string[]>()
    for (const [key, times] of Object.entries(of)) groups.set(times!, [...groups.get(times!) ?? [], key])
    return groups
  }
  for (const [times, ids] of together(story.deep)) told.push(`${good(true, start(buyers(times)))} for ${list(ids.map((id) => name(GOODS.findIndex((one) => one.id === id))))}`)
  if (story.deepAll) told.push(`${good(true, start(buyers(story.deepAll)))} for everything`)
  for (const [times, keys] of together(story.big)) told.push(`${start(list(keys.map((key) => shipNames(SHIP_KEYS.indexOf(key as never)))))} carry ${good(times > 1, `${percent(times)}% ${times > 1 ? 'more' : 'less'}`)}`)
  for (const [key, times] of Object.entries(story.need ?? {})) {
    const part = PART_KEYS.indexOf(key as never)
    told.push(`${PARTS[part]} ${work(part, times)}`)
  }
  if (story.gas) told.push(`Gas costs ${good(story.gas < 1, `${percent(story.gas)}% ${story.gas > 1 ? 'more' : 'less'}`)}`)
  if (story.run) told.push(good(true, 'Perfect ships count double'))
  return told.length ? told : ['Nothing out of the ordinary']
}
