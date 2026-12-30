// Takes a portrait of every design in the town, all on one sheet, for the cards. Run by `npm run portraits`, whenever a
// design changes, and never by the game itself.
import { fuse } from '../kit'
import { studio } from '../studio'
import { SHEET, build } from './catalog'

const { cols, rows, order } = SHEET
const { take, url } = await studio(240, cols, rows)
for (const [n, { kind, design }] of order.entries()) {
  await take(fuse(build(kind, design.id, design.paint, [], 3, true)), {
    // The promenade runs on past the edges of its picture.
    reach: ({ x, y, z }) => Math.max(y * 1.02 + z * 0.25, x * 1.02 + z * 0.25) * (kind === 'promenade' ? 0.27 : 0.56), from: [0.27, 0.27, 0.92],
  }, n % cols, Math.floor(n / cols))
}
;(window as unknown as { sheet: string }).sheet = url()
