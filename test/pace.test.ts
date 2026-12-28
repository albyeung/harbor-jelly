// How many pictures a second are drawn (`src/pace.ts`): fewer whenever nobody has a hand on the strip, and never while somebody has.
import { expect, test } from 'vitest'
import { pictures } from '../src/pace'

const POWERS = [false, true].flatMap((battery) => [false, true].map((away) => ({ battery, away })))
const still = { moving: false, touched: Infinity }

test('whoever has a hand on the strip gets them all, whatever the computer runs on', () => {
  for (const power of POWERS) {
    for (const touched of [0, 5, 9.9]) expect(pictures({ moving: false, touched }, power)).toBe(30)
    // The view may still be on its way long after the touch that sent it.
    for (const touched of [0, Infinity]) expect(pictures({ moving: true, touched }, power)).toBe(60)
  }
})

test('left alone it draws fewer, plugged in as well, and fewer still for nobody', () => {
  for (const power of POWERS) expect(pictures(still, power)).toBe(!power.away ? 20 : power.battery ? 10 : 15)
  expect(pictures({ moving: false, touched: 10 }, { battery: false, away: false })).toBe(20)
})

test('they come at an even beat, and the port never stands still', () => {
  for (const power of POWERS) for (const touched of [0, Infinity]) {
    const rate = pictures({ moving: false, touched }, power)
    expect(60 % rate).toBe(0)
    expect(rate).toBeGreaterThanOrEqual(10)
  }
})
