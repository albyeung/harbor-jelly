// The players of `test/playtest` at the proposed prices: the first argument is the text of `../economy-proposal/candidate.json`. It must be imported first.
import '../economy-proposal/patch'
import { GOODS_PRICES, QUAY_PRICES } from '../../src/sim/balance/prices'
import '../../test/playtest/worker'

// A game at today's prices would look much the same, so a run without the new ones is no run at all.
if (Number(QUAY_PRICES.dredge.later.first) !== 3e6 || Number(GOODS_PRICES.luxury.first) !== 1e7) throw new Error('The proposed prices are not in force')
