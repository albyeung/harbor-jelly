// Settled before any of them is played: the first five draws from 41 on where the two differ by over 2% and neither expects the yard to fill up.
import { draw, says, OLD } from './draw'
const RULE = { ...OLD, single: true, piles: true, ceil: true }
let got = 0
for (let n = 41; n <= 120 && got < 5; n++) { const { game, about } = draw(n), a = says(game, OLD), b = says(game, RULE)
  if (a.piling || b.piling || Math.abs(b.keeps / a.keeps - 1) < 0.02) continue
  got++; console.log(n, about, '| old', Math.round(a.keeps), 'rule', Math.round(b.keeps), ((b.keeps / a.keeps - 1) * 100).toFixed(1) + '%') }
