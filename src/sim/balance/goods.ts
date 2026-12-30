// The twenty-five goods. Numbers somebody chose, and nothing else. A ship carries one kind in and one kind out.
import { PARTS } from './parts'

export interface Good {
  id: string
  name: string
  ship: number // The kind that carries it, by its place in `SHIPS`.
  price: number // What a big ship's load brings in an ordinary place, in thousands of dollars.
  stay: number // So many steps it lies in the port.
  depth: number // So many loads an hour halve the price.
  unit: [many: number, name: string] // What a big ship's load comes to.
  need: number[] // Points of each part for one big ship an hour, one way. Customs only looks at what comes in, packers only at what goes out.
}
type Needs = Partial<Record<'quay' | 'yard' | 'tanks' | 'sheds' | 'cold' | 'guards' | 'fire' | 'packers' | 'customs' | 'trains' | 'gate', number>>
const KEYS = ['tugs', 'quay', 'yard', 'tanks', 'sheds', 'cold', 'guards', 'fire', 'packers', 'customs', 'trains', 'gate']
const good = (id: string, name: string, ship: number, price: number, stay: number, depth: number, unit: Good['unit'], needs: Needs): Good =>
  ({ id, name, ship, price, stay, depth, unit, need: PARTS.map((_, part) => needs[KEYS[part] as keyof Needs] ?? 0) })

// A save counts goods by their place in this list, so a new one goes at the end.
export const GOODS: Good[] = [
  good('oil', 'Oil', 0, 198, 40, 128, [2000, 'barrel'], { quay: 0.05, tanks: 0.24, fire: 0.06, trains: 0.12 }),
  good('petrol', 'Petrol', 0, 205, 36, 108, [2000, 'barrel'], { quay: 0.05, tanks: 0.12, fire: 0.24, gate: 0.08 }),
  good('wine', 'Wine', 0, 194, 44, 84, [1000, 'barrel'], { quay: 0.05, tanks: 0.16, packers: 0.12, customs: 0.12, gate: 0.08 }),
  good('ore', 'Iron ore', 1, 175, 50, 140, [1000, 'ton'], { quay: 0.14, yard: 0.14, trains: 0.22 }),
  good('timber', 'Timber', 1, 181, 50, 116, [500, 'log'], { quay: 0.1, yard: 0.18, fire: 0.1, gate: 0.1 }),
  good('wheat', 'Wheat', 1, 169, 40, 128, [1000, 'sack'], { quay: 0.05, sheds: 0.24, trains: 0.16 }),
  good('cement', 'Cement', 1, 155, 40, 116, [1000, 'sack'], { quay: 0.08, sheds: 0.14, gate: 0.24 }),
  good('fruit', 'Fruit', 2, 147, 20, 96, [500, 'crate'], { quay: 0.07, cold: 0.2, packers: 0.1, gate: 0.12 }),
  good('fish', 'Fish', 2, 143, 20, 90, [500, 'crate'], { quay: 0.1, cold: 0.3, gate: 0.06 }),
  good('medicine', 'Medicine', 2, 134, 30, 64, [100, 'case'], { quay: 0.03, cold: 0.13, guards: 0.14, customs: 0.22, gate: 0.02 }),
  good('flowers', 'Flowers', 2, 128, 18, 70, [1000, 'bouquet'], { quay: 0.04, cold: 0.14, packers: 0.24, gate: 0.05 }),
  good('gadgets', 'Gadgets', 3, 162, 36, 76, [100, 'crate'], { quay: 0.04, sheds: 0.1, guards: 0.16, customs: 0.2, gate: 0.03 }),
  good('clothes', 'Clothes', 3, 152, 36, 90, [500, 'crate'], { quay: 0.05, sheds: 0.18, customs: 0.14, trains: 0.1 }),
  good('coffee', 'Coffee', 3, 156, 40, 84, [500, 'sack'], { quay: 0.05, sheds: 0.22, customs: 0.04, trains: 0.16 }),
  good('fireworks', 'Fireworks', 3, 177, 36, 52, [200, 'crate'], { quay: 0.04, sheds: 0.08, fire: 0.3, customs: 0.1, gate: 0.02 }),
  good('glassware', 'Glassware', 3, 94, 36, 64, [200, 'crate'], { quay: 0.04, sheds: 0.1, packers: 0.3, gate: 0.04 }),
  good('perfume', 'Perfume', 4, 132, 34, 58, [100, 'case'], { quay: 0.03, guards: 0.14, fire: 0.2, customs: 0.14, gate: 0.01 }),
  good('paintings', 'Paintings', 4, 151, 34, 52, [5, 'painting'], { quay: 0.03, cold: 0.08, guards: 0.22, packers: 0.24, customs: 0.06, gate: 0.01 }),
  good('gems', 'Gems', 4, 120, 30, 52, [10, 'chest'], { quay: 0.03, guards: 0.4, customs: 0.08, gate: 0.01 }),
  good('cars', 'Cars', 5, 142, 44, 90, [10, 'car'], { quay: 0.06, yard: 0.22, customs: 0.16, trains: 0.1 }),
  good('tractors', 'Tractors', 5, 130, 44, 70, [10, 'tractor'], { quay: 0.1, yard: 0.2, gate: 0.18 }),
  good('motorbikes', 'Motorbikes', 5, 154, 40, 70, [20, 'motorbike'], { quay: 0.05, yard: 0.12, guards: 0.16, packers: 0.16, gate: 0.05 }),
  good('turbines', 'Wind turbines', 6, 181, 50, 52, [10, 'turbine'], { quay: 0.14, yard: 0.26, gate: 0.16 }),
  good('boats', 'Boats', 6, 192, 44, 52, [10, 'boat'], { quay: 0.1, yard: 0.14, packers: 0.24, customs: 0.1, gate: 0.04 }),
  good('engines', 'Train engines', 6, 185, 40, 58, [10, 'engine'], { quay: 0.14, yard: 0.1, trains: 0.3 }),
]
export const goodOf = (id: string): number => {
  const place = GOODS.findIndex((one) => one.id === id)
  if (place < 0) throw new Error(`There is no good called ${id}`)
  return place
}
