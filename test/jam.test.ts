// KNOWN FAULT, not yet mended: a stoppage can leave a busy port jammed at its gate. See "The jam at the gate" in `docs/economy.md`.
import { expect, test } from 'vitest'
import { GOODS, TOWN } from '../src/sim/game'
import { Vehicle } from '../src/sim/vehicles'
import { Play } from './harness'

// While work is stopped the lorries queueing at the booths stand still, as they should. But whoever stands for 15 seconds is taken for stuck, and is let through
// whoever is in front (`KNOT` in `vehicles.ts`). So a stoppage puts lorries on top of each other at the turn into the gate. Mostly they part again. Now and then
// they do not: every one of them then gets by only once in 15 seconds, hardly anything leaves, and the yard fills. Once this is mended the `fails` goes.
test.fails('lorries that wait because work is stopped are not taken for stuck', () => {
  const play = new Play({ prepare: (game) => {
    const [port] = game.owned
    Object.assign(port.levels, {
      berth: 3, dredge: 4, tug: 6, crane: 11, craneSpeed: 9, carrier: 15, carrierSpeed: 6, yardBlock: 10, stackHeight: 2, yardCrane: 5, gate: 4,
      spreader: 1, trailer: 1, yardSpreader: 1, truckSpeed: 4, truckLoad: 1, dispatch: 1,
    })
    for (const { id, max } of [...GOODS, ...TOWN]) port.levels[id] = max
    port.contracts = port.def.contracts.map(({ id }) => id).filter((id) => id !== 'titan')
  } })
  const { game } = play
  play.run(900)
  const before = Vehicle.knots
  for (let n = 0; n < 4; n++) {
    game.port.holdUntil = game.time + 45
    play.run(120)
  }
  expect(Vehicle.knots - before).toBe(0)
})
