// What every way of playing is made of, whatever it goes by: what a player keeps in mind, how often one looks, and when the game is open.
import type { PortEvent } from '../../src/sim/events'
import type { Desk } from './desk'

export interface Mind { roll: () => number; signedAt: Record<string, number>; now: number; memo: Record<string, number> }
export interface Player<At extends Desk = Desk> {
  about: string
  // Seconds from one look at the game to the next, while it is open.
  every: (mind: Mind) => number
  // How likely a rare decision, which chimes and sends a notification, brings the player over in time.
  alert: number
  answer: (event: PortEvent, desk: At, mind: Mind) => number
  // One look at one port.
  look: (desk: At, mind: Mind) => void
  // Whether ports are bought as soon as the company can.
  founds: boolean
}

export const every = (from: number, to = from) => ({ roll }: Mind) => from + roll() * (to - from)
export const id = ({ port }: Desk) => port.def.id
export const since = (desk: Desk, mind: Mind) => mind.now - (mind.signedAt[id(desk)] ?? -Infinity)
export const ignored = (event: PortEvent) => event.fallback
export const SELDOM = every(600, 1800)
export const times = (n: number, act: () => boolean) => { while (n-- > 0 && act()); }

// A line that is too much is let go once the port has been in the red for a while.
export const shed = (desk: Desk, mind: Mind, floor: number) => {
  const { port } = desk
  if (port.reliability >= floor || port.contracts.length < 2 || since(desk, mind) < 900) return
  mind.signedAt[id(desk)] = mind.now
  desk.drop(port.contracts.at(-1)!)
}


// When the game is open. `always` leaves the strip up; the others close it, in seconds open and seconds shut by turns.
export const HOURS: Record<string, { about: string; turns: [open: number, shut: number][] }> = {
  always: { about: 'Never closed', turns: [] },
  workday: { about: 'Up for eight hours, closed for sixteen', turns: [[8 * 3600, 16 * 3600]] },
  visits: {
    about: 'Four visits of a quarter of an hour a day, four hours apart, and a night',
    turns: [[900, 3.75 * 3600], [900, 3.75 * 3600], [900, 3.75 * 3600], [900, 11.75 * 3600]],
  },
  // Three to four hours a day in two sittings, five hours between them, and a night.
  'day 3h': { about: 'Two hours and one', turns: [[2 * 3600, 5 * 3600], [3600, 16 * 3600]] },
  'day 3.5h': { about: 'Two hours and one and a half', turns: [[2 * 3600, 5 * 3600], [1.5 * 3600, 15.5 * 3600]] },
  'day 4h': { about: 'Two hours, twice', turns: [[2 * 3600, 5 * 3600], [2 * 3600, 15 * 3600]] },
  glances: {
    about: 'Six visits of three minutes a day, three hours apart, and a night',
    turns: [...Array.from({ length: 5 }, (): [number, number] => [180, 3 * 3600 - 180]), [180, 9 * 3600 - 180]],
  },
}
