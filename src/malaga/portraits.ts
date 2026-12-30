// Takes a portrait of every design in the town, all on one sheet, for the cards. Run by `npm run portraits`, whenever a
// design changes, and never by the game itself.
import { fuse } from '../kit'
import { studio } from '../studio'
import { CATALOG, build } from './catalog'

// `portrait()` in `city.ts` cuts the sheet up again, in the same number of columns.
const COLS = 12
const all = CATALOG.flatMap(({ id, designs }) => designs.map((design) => ({ kind: id, design })))
const { take, url } = await studio(240, COLS, Math.ceil(all.length / COLS))
for (const [n, { kind, design }] of all.entries()) {
  await take(fuse(build(kind, design.id, design.paint, [], 3, true)), {
    // The promenade runs on past the edges of its picture.
    reach: ({ x, y, z }) => Math.max(y * 1.02 + z * 0.25, x * 1.02 + z * 0.25) * (kind === 'promenade' ? 0.27 : 0.56), from: [0.27, 0.27, 0.92],
  }, n % COLS, Math.floor(n / COLS))
}
;(window as unknown as { sheet: string }).sheet = url()
