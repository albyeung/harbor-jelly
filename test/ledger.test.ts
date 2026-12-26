import { expect, test } from 'vitest'
import { Ledger } from '../src/sim/ledger'

const STEP = 1 / 30
// Plays as `main.ts` does, a picture at a time, and says how many steps came of so many seconds.
function played(seconds: number, picture: (n: number) => number): { steps: number; most: number } {
  const ledger = new Ledger(STEP, 60)
  let [steps, most, clock] = [0, 0, 0]
  for (let n = 0; clock < seconds; n++) {
    const gap = Math.min(picture(n), seconds - clock)
    clock += gap
    ledger.owe(gap)
    const due = ledger.steps
    ledger.paid(due * STEP)
    steps += due
    most = Math.max(most, due)
  }
  return { steps, most }
}

test('no time is lost, however few pictures there are', () => {
  for (const rate of [60, 30, 20, 10, 5, 2, 0.5]) expect(played(120, () => 1 / rate).steps, `${rate} a second`).toBe(3600)
  // Now and then one takes long, and the clock is read in whole milliseconds.
  expect(played(120, (n) => (n % 40 ? 0.033 : 1.4)).steps).toBe(3600)
})

test('at thirty pictures a second each shows one step', () => {
  expect(played(60, (n) => [0.033, 0.034, 0.033][n % 3]).most).toBe(1)
})

test('time that cannot be made up is let go, and a clock put back takes nothing away', () => {
  const ledger = new Ledger(STEP, 60)
  ledger.owe(3600)
  expect(ledger.steps).toBe(1800)
  ledger.paid(60)
  ledger.owe(-5)
  expect(ledger.steps).toBe(0)
})
