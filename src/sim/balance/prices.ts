// What everything costs. Numbers alone: how a price is worked out from them is in `economy.ts`, and what it buys in `game.ts`. All of them are
// set by hand so far. Prices are those of the smallest port; `Port.size` scales them, except where a row says that it is the same everywhere.

// A price that climbs by the level. Most ladders come in two parts: the first levels build a young port; the later ones are for a full quay
// with good boxes crossing it, and start again at a price of their own, so that each is worth some hours of what such a port takes.
export interface Climb { first: number; step: number; later?: { from: number; first: number; step: number } }
// `permits` are those of each level; past the end of the list a level needs none. `cut` levels start at a share of their price (`OPENING`).
export interface Row extends Climb { permits?: readonly number[]; cut?: true; everywhere?: true }

// The share of its full price that each of an upgrade's first levels goes for, so that a new port has something
// to buy every minute or so. Berths and dredging, which wait on permits, and gangs are never cut.
export const OPENING = [0.25, 0.4, 0.55, 0.7, 0.85]

export const QUAY_PRICES = {
  berth: { first: 6000, step: 3.2, permits: [2, 4, 6] },
  dredge: { first: 2500, step: 3.6, later: { from: 2, first: 400_000, step: 22 }, permits: [1, 3, 6, 12, 20, 25] },
  tug: { first: 600, step: 2, later: { from: 3, first: 60_000, step: 6 }, cut: true },
  // Gangs work the yards, whose customers pay the same in every harbour.
  gang: { first: 700, step: 1.5, everywhere: true },
  tools: { first: 3000, step: 2.8 },
  crane: { first: 800, step: 1.5, cut: true },
  craneSpeed: { first: 400, step: 1.8, later: { from: 5, first: 150_000, step: 2.4 }, cut: true },
  spreader: { first: 250_000, step: 1, later: { from: 1, first: 80_000_000, step: 1 }, permits: [3, 8] },
  carrier: { first: 300, step: 1.25, cut: true },
  carrierSpeed: { first: 350, step: 1.8, later: { from: 5, first: 150_000, step: 2.4 }, cut: true },
  trailer: { first: 100_000, step: 1, later: { from: 1, first: 8_000_000, step: 25 }, permits: [2, 5, 8] },
  dispatch: { first: 20_000, step: 1 },
  // The first six blocks are land the port already has leave to use.
  yardBlock: { first: 500, step: 1.45, permits: [0, 0, 0, 0, 1, 1, 1, 1, 1, 1], cut: true },
  stackHeight: { first: 900, step: 2.2, later: { from: 2, first: 500_000, step: 60 }, cut: true },
  yardCrane: { first: 450, step: 1.8, later: { from: 4, first: 150_000, step: 2.4 }, cut: true },
  yardSpreader: { first: 200_000, step: 1, later: { from: 1, first: 50_000_000, step: 1 }, permits: [2, 6] },
  gate: { first: 450, step: 1.9, cut: true },
  truckSpeed: { first: 2000, step: 2.2, later: { from: 3, first: 60_000, step: 2.7 } },
  truckLoad: { first: 100_000, step: 1, later: { from: 1, first: 5_000_000, step: 30 }, permits: [2, 5, 8] },
} satisfies Record<string, Row>

// The town of a port without designs of its own. The first steps cost pocket money and the last ones the best part of a day's takings, so that a
// port has something to save for long after its quay is full.
export const TOWN_PRICES = {
  homes: { first: 300, step: 3.2 },
  gardens: { first: 200, step: 5 },
  lamps: { first: 400, step: 6 },
  market: { first: 1000, step: 5.5 },
  cafes: { first: 800, step: 5.5 },
  promenade: { first: 600, step: 6 },
  jetty: { first: 1500, step: 5 },
  landmarks: { first: 3000, step: 3.6 },
  cats: { first: 500, step: 3.2 },
} satisfies Record<string, Row>

// The goods yard. Breaking the ground takes the council's leave. What is added to a building after that does not.
export const GOODS_PRICES = {
  cars: { first: 8000, step: 1.35, permits: [1] },
  medicine: { first: 50_000, step: 1.35, permits: [2] },
  electronics: { first: 250_000, step: 1.35, permits: [3] },
  luxury: { first: 1_000_000, step: 1.35, permits: [4] },
} satisfies Record<string, Row>

// A town with designs of its own (`city.ts`). Its levels are counted from 1, and the first is there from the start. Early levels cost pocket money,
// and the last about a day's takings.
export const CITY_PRICES = {
  homes: { first: 1200, step: 4.3 },
  cafes: { first: 1500, step: 9 },
  gardens: { first: 800, step: 9.2 },
  boats: { first: 1500, step: 8.7 },
  lamps: { first: 1000, step: 9 },
  promenade: { first: 1500, step: 9.4 },
} satisfies Record<string, Climb>
// Its sights, and what restoring one a stage further costs for each stage it has, against building it. Its cats, in the order of `CATS`.
export const SIGHT_PRICES = {
  farola: 4e6, atarazanas: 9e6, teatro: 18e6, malagueta: 35e6, cubo: 70e6, catedral: 140e6, alcazaba: 260e6, gibralfaro: 450e6,
}
export const RESTORING = 1.5
export const CAT_PRICES: Climb = { first: 500, step: 2.2 }

// A licence for each ware with a risk to it.
export const LICENCES = {
  peaches: 40_000, coffee: 100_000, marble: 350_000, glassware: 900_000, flowers: 2_500_000, perfume: 6_000_000, bells: 14_000_000, paintings: 30_000_000,
}

// Founding a yard that is no container berth, against a container berth on the same site, and the permits on top. What turning one over to another use
// costs, against founding it new.
export const YARD_PRICES = {
  shipyard: { price: 1, permits: 0 }, repair: { price: 0.8, permits: 0 }, navy: { price: 0.7, permits: 1 }, ferry: { price: 0.5, permits: 0 },
}
export const CONVERT = 0.5
// What it costs to run a quay crane along the rails to the next berth.
export const CRANE_MOVE = 500
// What selling a ship brings back, against her price new.
export const RESALE = 0.4

// What a new port opens with, before its size is counted.
export const START_CASH = 600
// What the company pays for its next port of the smallest size, by how many it has already. A built-out port
// brings the company about $1 million over a working day and the night after it, with its goods yard and its town
// finished, and a tenth of that with only its quay. The first few come easily; from then on the price keeps step
// with the ports paying for it, so that the wait never shrinks to nothing.
export const FOUNDING = { first: [75_000, 2_000_000, 8_000_000, 30_000_000, 75_000_000], each: 30_000_000 }
// Permits that come with a founded port, enough for its second berth. Without them a harbour with a hard rule of
// its own (Shanghai and its typhoons) can sit at one berth, too late with its ships to earn the permits for another.
export const FOUNDING_PERMITS = 2
