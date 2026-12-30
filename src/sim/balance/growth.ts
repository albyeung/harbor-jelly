// What money buys and how a port grows. Numbers somebody chose, in thousands of dollars.
export const FIRST_POINTS = 8, MOST_POINTS = 50
// The company's part of what a port makes. It is the only money that ever leaves a port.
export const SHARE = 0.1
// Enough for two points at once, so that there is something to do in the first minute.
export const PURSE = 100

// Two figures, or a price looks like a sum somebody forgot to round.
const nice = (value: number): number => {
  const place = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1)
  return Math.round(value / place) * place
}
// The next point, for a port that has so many. Each costs 28% more than the last, and the first eighteen are cheaper still: they climb from $30K to meet
// that line at `JOIN`. With one line for all, a new player bought four points in the first hour and then waited for 42 minutes.
const JOIN = 26, CHEAPEST = 30, STEEP = 1.28, FULL = 320
export function pointPrice(have: number): number {
  const at = (points: number) => FULL * STEEP ** (points - FIRST_POINTS)
  return nice(have < JOIN ? CHEAPEST * (at(JOIN) / CHEAPEST) ** ((have - FIRST_POINTS) / (JOIN - FIRST_POINTS)) : at(have))
}

// How ships grow with the port. A small port is sent small ships, and works that much quicker: with ships of a quarter of the size everything in it takes a
// quarter of the time, so it earns the same and something happens every minute or two. `size` is what a ship carries as a share of a big one's load.
export const SIZES = [
  { from: 0, size: 1 / 4, name: 'Small' },
  { from: 16, size: 1 / 2, name: 'Medium' },
  { from: 24, size: 1, name: 'Big' },
]
export const sizeOf = (points: number) => SIZES.filter(({ from }) => points >= from).at(-1)!

// A voucher makes one good pay more at one port, both ways. They are bought by the company, each dearer than the last.
export const VOUCHERS = 5, VOUCHER_PAYS = 1.5, VOUCHER_HOURS = 24
export const voucherPrice = (bought: number): number => nice(1e6 * (bought + 1) ** 0.25)

// What Málaga opens with, in big ships an hour. It takes just the first eight points and earns three quarters of what they could, so there is something to do better.
export const OPENING: [comesIn: string, goesOut: string, ships: number][] = [['gadgets', 'coffee', 5]]
