// The ports. Málaga is the only one so far.
import { GOODS } from './goods'
import { PARTS, ones } from './parts'
import { SHIPS } from './ships'

export interface Place {
  id: string
  name: string
  region: string
  buys: number[] // How prices for what comes in differ here, good by good.
  sells: number[] // And for what goes out.
  need: number[] // How much more of each part a ship takes here.
  big: number[] // How much more each kind of ship carries here.
  tax: number
  gas: number
}

// Málaga is bad with tugs and tanks and good at customs, and its water is deep.
const buys: Record<string, number> = {
  oil: 1.288, petrol: 0.972, wine: 0.713, ore: 0.922, timber: 1.016, wheat: 1.069, cement: 1.187, fruit: 0.646, fish: 1.079,
  medicine: 1.006, flowers: 0.909, gadgets: 1.229, clothes: 0.938, coffee: 1.01, fireworks: 1.202, glassware: 0.823, perfume: 0.665, paintings: 0.802,
  gems: 0.907, cars: 0.893, tractors: 0.896, motorbikes: 0.937, turbines: 1.014, boats: 1.381, engines: 0.872,
}
const sells: Record<string, number> = {
  oil: 0.809, petrol: 1.016, wine: 1.327, ore: 1.054, timber: 1.14, wheat: 1.037, cement: 0.811, fruit: 1.406, fish: 0.862,
  medicine: 0.902, flowers: 0.957, gadgets: 0.704, clothes: 0.856, coffee: 0.876, fireworks: 0.778, glassware: 1.23, perfume: 1.252, paintings: 1.268,
  gems: 1.134, cars: 1.061, tractors: 1.056, motorbikes: 0.949, turbines: 0.957, boats: 0.642, engines: 0.89,
}
const except = (many: number, odd: Record<number, number>): number[] => ones(many).map((one, place) => odd[place] ?? one)
export const MALAGA: Place = {
  id: 'malaga', name: 'Málaga', region: 'The Mediterranean', tax: 0.06, gas: 1,
  buys: GOODS.map(({ id }) => buys[id]),
  sells: GOODS.map(({ id }) => sells[id]),
  need: except(PARTS.length, { 0: 1.6, 3: 1.6, 9: 0.62 }),
  big: except(SHIPS.length, { 0: 1.3, 1: 1.3, 6: 1.3 }), // Tankers, bulk carriers and heavy-lift ships lie deep.
}
