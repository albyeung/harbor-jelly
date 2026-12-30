// How one plan did, from the first ship that was sent for under it until the player started another. Only what happened is kept here, never what would have been best.
import { PARTS, nils } from './balance/parts'
import type { Call, Fate, Line } from './port'

export const STINTS = 10 // Plans remembered after the one that runs.

// A plan as the player makes it: ships an hour of the size that comes here now, and where the points are.
export interface Draft { lines: Line[], placed: number[] }
export const FAULTS = ['late', 'spoilt', 'gone'] as const
export interface Stint {
  plan: Draft
  self: boolean // The port ran itself, and changed the plan as it went.
  last: number // The last ship sent for under an older plan. Neither she nor any before her counts.
  from: number // The beat in which its first ship came in, or -1.
  to: number // The beat in which the next plan was started, or -1.
  made: number
  perfect: number
  faults: number[][] // Ships that went wrong in each of the ways of `FAULTS`, by the part that was to blame.
  fleets: [comesIn: number, goesOut: number, ships: number, perfect: number, made: number][]
  full: number[] // How full each part was, times the beats it was so.
}

export const newStint = ({ lines, placed }: Draft, last: number, from = -1, self = false): Stint =>
  ({ plan: structuredClone({ lines, placed }), self, last, from, to: -1, made: 0, perfect: 0, faults: FAULTS.map(() => nils(PARTS.length)), fleets: [], full: nils(PARTS.length) })
export const shipsOf = (stint: Stint): number => stint.fleets.reduce((sum, fleet) => sum + fleet[2], 0)
export const failed = (stint: Stint, fate: (typeof FAULTS)[number]): number[] => stint.faults[FAULTS.indexOf(fate)]

export function note(stint: Stint, ship: Call, fate: Fate, paid: number, part: number): void {
  let fleet = stint.fleets.find((one) => one[0] === ship.in && one[1] === ship.out)
  if (!fleet) stint.fleets.push(fleet = [ship.in, ship.out, 0, 0, 0])
  fleet[2]++
  fleet[4] += paid
  stint.made += paid
  if (fate !== 'perfect') {
    if (part >= 0) failed(stint, fate)[part]++
    return
  }
  fleet[3]++
  stint.perfect++
}
