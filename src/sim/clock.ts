// Both games go on in steps of this length, in sight or out of it, at any speed and however many pictures a machine manages. So from one
// save, with the same things bought at the same steps, a game plays out the same.
export const TICK = 1 / 30

// One day lasts 24 minutes of game time, and a new game opens at nine in the morning.
export const DAY = 1440
const START = 9

export const hourAt = (time: number): number => (START + (time / DAY) * 24) % 24
