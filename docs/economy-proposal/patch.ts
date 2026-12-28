// Has to be the first import: changes the numbers before anything reads them.
import * as prices from '../../src/sim/balance/prices'
import * as pay from '../../src/sim/balance/pay'
import { PORTS, SAILINGS } from '../../src/sim/balance/ports'
declare const process: any
export const P = JSON.parse(process.argv[2] || '{}')
const merge = (to: any, from: any) => { for (const k in from) if (from[k] && typeof from[k] === 'object' && !Array.isArray(from[k]) && to[k]) merge(to[k], from[k]); else to[k] = from[k] }
for (const t of ['QUAY_PRICES', 'GOODS_PRICES', 'TOWN_PRICES', 'FOUNDING']) if (P[t]) merge((prices as any)[t], P[t])
if (P.GOODS_PAY) merge(pay.GOODS_PAY, P.GOODS_PAY)
if (P.lines) for (const p of PORTS) for (const c of p.contracts) if (P.lines[c.id]) { const m = P.lines[c.id]; c.fee = Math.round(c.fee * (m.fee ?? 1)); c.bonus = Math.round(c.bonus * (m.bonus ?? 1)); if (m.every) c.every *= m.every }
if (P.SAILINGS) SAILINGS.push(...P.SAILINGS)
