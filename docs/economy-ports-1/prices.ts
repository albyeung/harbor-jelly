// The proposed prices, and with them the proposed law for new ports, which `patch.ts` leaves out: from the fifth on $2.3M times the square of the ports there are.
import '../economy-proposal/patch'
import { FOUNDING, GOODS_PRICES, QUAY_PRICES } from '../../src/sim/balance/prices'
import { founding } from '../../src/sim/economy'

for (let had = FOUNDING.first.length = 4; had < 60; had++) FOUNDING.first[had] = 2.3e6 * (had + 1) ** 2

// A game at today's prices would look much the same, so a run without the new ones is no run at all.
const right = [[QUAY_PRICES.dredge.later.first, 3e6], [GOODS_PRICES.luxury.first, 1e7], [founding(1, 1), 75e3], [founding(4, 1), 30e6], [founding(5, 1), 57.5e6], [founding(9, 1), 186.3e6]]
for (const [is, wanted] of right) if (Number(is) !== Number(wanted)) throw new Error(`The proposed prices are not in force: ${is} for ${wanted}`)
