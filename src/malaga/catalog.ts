// Everything there is to choose from in Málaga, and how a choice is turned into a model.
import { rbox } from '../kit'
import { C } from '../style'
import { BOATS } from './boats'
import { CAFES } from './cafes'
import { dress } from './extras'
import { GARDENS } from './gardens'
import { HOMES } from './homes'
import { group, type Design, type Model, type Paint } from './parts'
import { CATS } from './cats'
import { SIGHTS } from './sights'
import { LAMPS, PROMENADES } from './streets'

export type KindId = 'homes' | 'cafes' | 'gardens' | 'boats' | 'lamps' | 'promenade' | 'sights' | 'cats'
export interface Kind { id: KindId; designs: Design[] }
export const CATALOG: Kind[] = [
  { id: 'homes', designs: HOMES }, { id: 'cafes', designs: CAFES }, { id: 'gardens', designs: GARDENS }, { id: 'boats', designs: BOATS },
  { id: 'lamps', designs: LAMPS }, { id: 'promenade', designs: PROMENADES }, { id: 'sights', designs: SIGHTS }, { id: 'cats', designs: CATS },
]
// The one sheet with a portrait of every design: `portraits.ts` fills it and `portrait()` in `city.ts` cuts it up again.
const order = CATALOG.flatMap(({ id, designs }) => designs.map((design) => ({ kind: id, design })))
export const SHEET = { cols: 12, rows: Math.ceil(order.length / 12), order }
export const designsOf = (kind: KindId): Design[] => CATALOG.find(({ id }) => id === kind)!.designs
export const designOf = (kind: KindId, id: string): Design => designsOf(kind).find((one) => one.id === id)!

export function build(kind: KindId, id: string, paint: Paint, extras: string[] = [], stage = 3, studio = false): Model {
  const design = designOf(kind, id)
  const model = design.build(paint, stage)
  if (extras.length) dress(kind, model, extras)
  const { span } = design
  if (studio && span) {
    const g = group(model)
    const other = design.build(paint)
    model.position.x = -0.14
    other.position.x = 0.14
    return g.add(other, span(paint, [-0.14, 0, 0], [0.14, 0, 0])) as Model
  }
  if (studio && kind === 'boats') {
    const sea = rbox(0.4, 0.05, 0.22, C.waterBody, 0, -0.026, 0, 0.02)
    return group(model, sea)
  }
  return model
}
export type { Paint }
