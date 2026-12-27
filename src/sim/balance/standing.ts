// A port's name, the council's stamps and the ranks of a town. Numbers alone.

// Reliability, out of a hundred: what a port opens with, and how much each ship that leaves counts for against all before her.
export const TRUST = { start: 70, weight: 0.15 }
// The council stamps the port's record for every ship that leaves on time. This many stamps make a permit.
export const STAMPS_PER_PERMIT = 10
export const STAMPS_LOST = 2

// What a town is called once it has taken so many steps. Each new name comes with a permit.
export const TOWN_RANKS = [
  { from: 0, name: 'Hamlet' }, { from: 8, name: 'Village' }, { from: 20, name: 'Town' }, { from: 36, name: 'City' },
  { from: 53, name: 'Pride of the coast' },
]
export const CITY_RANKS = [
  { from: 0, name: 'Hamlet' }, { from: 10, name: 'Village' }, { from: 18, name: 'Town' }, { from: 26, name: 'City' },
  { from: 33, name: 'Pride of the coast' },
]
