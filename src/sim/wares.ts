import { LIVERIES, WARES_FROM } from '../kit'
import { SWING, WARE_PAY } from './balance/pay'
import { LICENCES } from './balance/prices'

export { HEFTY } from './balance/effects'
export { DROPS, WARE_SHARE } from './balance/pay'

// Goods with a risk to them. The player takes out a licence for each and says which are taken in and which are sent
// out just now. Each comes in a box of its own shape (`models/wares.ts`), and each has one way to go wrong:
//   late    paid for only if her ship leaves on time
//   price   what it fetches goes up and down by the minute
//   heavy   slow on the crane, which is what makes ships late
//   breaks  now and then one is dropped, and the port pays for it
export type Risk = 'late' | 'price' | 'heavy' | 'breaks'
export type WareId = 'peaches' | 'coffee' | 'marble' | 'glassware' | 'flowers' | 'perfume' | 'bells' | 'paintings'
export type Way = 'in' | 'out'
export interface Ware {
  id: WareId
  name: string
  risk: Risk
  // How many times the ordinary fee one pays, and what the licence costs at the smallest port.
  pays: number
  licence: number
  // The building in the goods yard that has to stand first.
  needs: 'cars' | 'medicine' | 'electronics' | 'luxury'
  livery: number
}

const list: Omit<Ware, 'livery' | 'pays' | 'licence'>[] = [
  { id: 'peaches', name: 'Peaches', risk: 'late', needs: 'cars' },
  { id: 'coffee', name: 'Coffee', risk: 'price', needs: 'cars' },
  { id: 'marble', name: 'Marble', risk: 'heavy', needs: 'medicine' },
  { id: 'glassware', name: 'Glassware', risk: 'breaks', needs: 'medicine' },
  { id: 'flowers', name: 'Cut flowers', risk: 'late', needs: 'electronics' },
  { id: 'perfume', name: 'Perfume', risk: 'price', needs: 'electronics' },
  { id: 'bells', name: 'Church bells', risk: 'heavy', needs: 'luxury' },
  { id: 'paintings', name: 'Paintings', risk: 'breaks', needs: 'luxury' },
]
export const WARES: Ware[] = list.map((ware, i) => ({ ...ware, pays: WARE_PAY[ware.id], licence: LICENCES[ware.id], livery: WARES_FROM + i }))
export const wareOf = (id: WareId): Ware => WARES.find((ware) => ware.id === id)!
export const wareIn = (color: number): Ware | undefined => (color < WARES_FROM ? undefined : WARES[color - WARES_FROM])
export const swatch = (ware: Ware): string => LIVERIES[ware.livery]

// So many can be chosen each way at once.
export const WARES_AT_ONCE = 2

export interface Dealings { owned: WareId[]; in: WareId[]; out: WareId[]; clock: number }
export const newTrade = (): Dealings => ({ owned: [], in: [], out: [], clock: 0 })

// How many times its usual price a ware fetches at a moment. It swings between a quarter and one and three
// quarters, evenly about the usual price, slowly enough to act on.
export function market(ware: Ware, clock: number): number {
  if (ware.risk !== 'price') return 1
  const wave = (minutes: number, on: number) => Math.sin((clock / (minutes * 60)) * Math.PI * 2 + on * ware.livery)
  return 1 + SWING * (0.6 * wave(19, 1) + 0.4 * wave(7.3, 2.1))
}
