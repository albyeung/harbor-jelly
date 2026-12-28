// How many pictures a second are drawn (`src/pace.ts`): fewer where nobody would miss them, and never where somebody would.
import { expect, test } from 'vitest'
import { pictures } from '../src/pace'
import { ROLL } from '../src/sim/motion'

// Points of the screen for a unit of the world: the whole port, a step further off than usual, as the game opens, and nearer.
const SCALES = [50, 81, 122, 183, 600]
const POWERS = [false, true].flatMap((battery) => [false, true].map((away) => ({ battery, away })))
const still = { moving: false, touched: Infinity }

test('whoever has a hand on the strip never gets fewer than ever, whatever the computer runs on', () => {
  for (const power of POWERS) for (const scale of SCALES) {
    expect(pictures({ ...still, scale, touched: 0 }, power)).toBe(30)
    expect(pictures({ moving: true, scale, touched: 0 }, power)).toBe(60)
  }
  // Nor does anybody at a computer that is plugged in.
  for (const scale of SCALES) expect(pictures({ ...still, scale }, { battery: false, away: false })).toBe(30)
})

test('on a battery and for nobody there are fewer, at an even beat, and the port never stands still', () => {
  for (const power of POWERS) for (const scale of SCALES) {
    const rate = pictures({ ...still, scale }, power)
    expect(60 % rate).toBe(0)
    expect(rate).toBeGreaterThanOrEqual(10)
    if (power.away) expect(rate).toBeLessThanOrEqual(15)
  }
})

test('on a battery nothing leaps much further from picture to picture than it does as the game opens', () => {
  const leap = (scale: number, rate: number) => (ROLL.tractor * scale) / rate
  const usual = leap(122, 30)
  for (const scale of SCALES.filter((one) => one <= 122)) expect(leap(scale, pictures({ ...still, scale }, { battery: true, away: false }))).toBeLessThanOrEqual(usual * 1.5)
  // From nearer by it would show, so there none are saved.
  expect(pictures({ ...still, scale: 183 }, { battery: true, away: false })).toBe(30)
})
