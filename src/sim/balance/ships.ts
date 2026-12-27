// Ships of the player's own: what a slip can build, what sending one to sea costs and what she earns. Each row is a card, with its words beside its numbers.
import type { ClassId } from '../layout'
import type { CargoId } from './ports'

// The boxes she carries each way, her price and the seconds of one gang's work in her,
// and what one round trip overseas costs to run at the standard speed.
export const HOLDS: Partial<Record<ClassId, { boxes: number; price: number; work: number; running: number }>> = {
  feeder: { boxes: 22, price: 5000, work: 1500, running: 300 },
  panamax: { boxes: 56, price: 16000, work: 3200, running: 760 },
}
// Speed at sea against fuel burnt. Crew are paid by the day, so a slow ship saves less than her fuel.
export const ENGINES = [
  { name: 'Economy', pace: 0.75, fuel: 0.55, price: 0.9, note: 'A quarter slower at sea, on about half the fuel' },
  { name: 'Standard', pace: 1, fuel: 1, price: 1, note: 'The usual service speed' },
  { name: 'Fast', pace: 1.4, fuel: 2, price: 1.3, note: 'Two fifths faster at sea, on twice the fuel' },
]
// What her holds are fitted for. Special cargo pays more a box but there is less of it to carry, so a ship
// fitted for it earns about the same on a voyage in fewer lifts: it pays where berth time is what is short.
export const FITS: Record<CargoId, { name: string; price: number; freight: number; boxes: number }> = {
  goods: { name: 'Dry holds', price: 1, freight: 1, boxes: 1 },
  food: { name: 'Reefer plugs', price: 1.2, freight: 1.35, boxes: 0.75 },
  machines: { name: 'Heavy-lift deck', price: 1.3, freight: 1.6, boxes: 0.6 },
}
// What an own ship earns for each box she lands or takes on, against the first line's handling fee at that
// port. There is no bonus on top: a quicker turn pays by getting her back sooner.
export const FREIGHT = 2.6
// Seconds at sea each way to the ports overseas, at the standard speed. A longer haul pays more a box.
export const OVERSEAS = 300
export const HAUL = { base: 0.6, perLeg: 0.4 }
// The share of a voyage's cost that is crew. The rest is fuel.
export const CREW_SHARE = 0.4
