// The pictures of the planner: ships, goods and the parts of a port as they are seen in it. All lie on one sheet, which `portraits.ts` takes (`npm run portraits`) and the page cuts up again here.
import { FLAG } from '../icons'
import { GOODS } from '../sim/balance/goods'
import { PARTS } from '../sim/balance/parts'

// A ship takes two tiles side by side. Below the ships come the goods, then the parts, then the can of gas.
export const TILE = 160, COLS = 8, SHIP_ROWS = 2, PART = GOODS.length, GAS = PART + PARTS.length, ROWS = SHIP_ROWS + Math.ceil((GAS + 1) / COLS)

const cut = (look: string, column: number, columns: number, row: number) =>
  `<i class="${look}" style="background-position: ${((column / (columns - 1)) * 100).toFixed(2)}% ${((row / (ROWS - 1)) * 100).toFixed(2)}%" aria-hidden="true"></i>`
const tile = (n: number) => cut('pic', n % COLS, COLS, SHIP_ROWS + Math.floor(n / COLS))
export const ship = (kind: number): string => cut('pic ship', kind % (COLS / 2), COLS / 2, Math.floor(kind / (COLS / 2)))
export const good = (place: number): string => (place < 0 ? '<i class="pic none" aria-hidden="true"></i>' : tile(place))
export const part = (place: number): string => tile(PART + place)
export const gas = tile(GAS)
// The tabs of the planner: a crane, a crate, what each hour made, and the company's flag.
const bar = (x: number, high: number, tone: string) => `<rect x="${x}" y="${28 - high}" width="6" height="${high}" rx="1.6" fill="var(--c-${tone})"/>`
export const TAB_PICTURES = { plan: part(1), goods: good(7), performance: `<svg viewBox="0 0 32 32" aria-hidden="true">${bar(3, 11, 'amber')}${bar(10.5, 17, 'signalRed')}${bar(18, 14, 'signalBlue')}${bar(25.5, 24, 'green')}</svg>`, company: FLAG }
