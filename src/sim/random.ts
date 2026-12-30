// The simulation's own source of chance, so a run can be repeated exactly from a seed.
// (Three.js draws on Math.random whenever it creates an object, which would otherwise shift every roll.)
let state = (Math.random() * 4294967296) >>> 0

export function reseed(seed: number): void {
  state = seed >>> 0
}

// Where the dice stand. It is saved with the game, so that a save plays on the same way every time.
export function chance(): number {
  return state
}

// Every throw turns the dice on by this much, and what they show is where they stand, well shaken.
export const turned = (dice: number): number => (dice + 0x6d2b79f5) >>> 0
export function shown(dice: number): number {
  let t = Math.imul(dice ^ (dice >>> 15), dice | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function random(): number {
  state = turned(state)
  return shown(state)
}

// A source of chance of its own, for what has to come out the same whenever it is asked and must not shift the simulation's rolls.
export function seeded(seed: number): () => number {
  let own = seed >>> 0
  return () => {
    own = turned(own)
    return shown(own)
  }
}
