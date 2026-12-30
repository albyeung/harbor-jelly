// The seven kinds of ship. `tug`: points of tugs for one ship an hour, full or empty. `gas`: what one visit of a big one burns, full or empty, in thousands of dollars.
// A save counts them by their place in this list, so a new one goes at the end.
export const SHIPS = [
  { name: 'Tanker', tug: 0.16, gas: 190 },
  { name: 'Bulk carrier', tug: 0.16, gas: 160 },
  { name: 'Refrigerated ship', tug: 0.1, gas: 120 },
  { name: 'Container ship', tug: 0.12, gas: 120 },
  { name: 'Guarded courier', tug: 0.06, gas: 100 },
  { name: 'Car carrier', tug: 0.12, gas: 130 },
  { name: 'Heavy-lift ship', tug: 0.18, gas: 160 },
]
