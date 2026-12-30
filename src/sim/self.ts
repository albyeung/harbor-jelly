// A port nobody has touched for two days runs itself, simply, and worse than a player would. Once a day it puts a new point where ships were turned away or goods were
// lost, or else where the port is fullest. It sends for fewer ships if any went wrong and for more if there is room everywhere, and with every tenth point it adds a
// kind of ship. It never changes what it trades already, and does not read the news.
import { GOODS } from './balance/goods'
import { CARE } from './balance/parts'
import type { Place } from './balance/world'
import { CARRIES, earns, takings } from './plan'
import { busy, can, kindOf, takes, type Line, type Log, type News } from './port'

export const SELF_AFTER = 48, SELF_EVERY = 24
const ROOM_LEFT = 0.8 // How full it lets a port get before it stops sending for more.

export interface Did { parts: number[], ships: number, kinds: number[] }
export const nothing = (): Did => ({ parts: [], ships: 0, kinds: [] })

const total = (points: number[]) => points.reduce((a, b) => a + b, 0)
// The part that let the port down since the last look, or -1.
export function worst(log: Log): number {
  let part = -1, most = 0.05 * log.calls
  log.turned.forEach((ships, k) => {
    if (ships <= most) return
    most = ships
    part = k
  })
  if (part >= 0) return part
  let share = 0.02
  log.lost.forEach((loads, good) => {
    const lost = loads / Math.max(1, log.in[good] + log.out[good])
    if (lost <= share) return
    share = lost
    part = CARE.filter((one) => GOODS[good].need[one]).reduce((a, b) => log.short[b] > log.short[a] ? b : a)
  })
  return part
}
// One look at the port. `log`: what went on since the last one. `spare`: whether there is a point to place. Lines are in big ships an hour.
export function look(place: Place, news: News, points: number[], lines: Line[], log: Log, spare: boolean, did: Did): void {
  const use = busy(log, points, place, news), lost = worst(log), fullest = () => use.reduce((most, share, part) => points[part] && share > use[most] ? part : most, points.findIndex((own) => own > 0))
  const wrong = log.calls ? 1 - log.perfect / log.calls : 0
  if (spare) {
    const part = lost >= 0 ? lost : fullest()
    use[part] *= can(points[part]) / can(points[part] + 1)
    points[part]++
    did.parts.push(part)
    const own = total(points)
    if (own % 10 === 0 && lines.length < Math.min(CARRIES.length, own / 10 + 1) && branchOut(place, news, points, lines, use, did)) return
  }
  if (wrong > 0.05) {
    const part = lost >= 0 ? lost : fullest(), work = (line: Line) => line[2] * takes(kindOf(line), line[0], line[1], 1, part)
    const line = lines.filter((one) => one[2] > 1).sort((a, b) => work(b) - work(a))[0]
    if (!line) return
    line[2]--
    did.ships--
  } else if (use.every((share, part) => !points[part] || share < ROOM_LEFT)) {
    const now = takings(place, news, lines), more = (line: Line) => takings(place, news, lines.map((one) => one === line ? [one[0], one[1], one[2] + 1] : one)) - now
    const line = lines.slice().sort((a, b) => more(b) - more(a))[0]
    if (!line || more(line) <= 0) return
    line[2]++
    did.ships++
  }
}
// The best paying kind of ship that does not come here yet, and a point for each part she cannot do without, taken from the emptiest.
function branchOut(place: Place, news: News, points: number[], lines: Line[], use: number[], did: Did): boolean {
  const here = new Set(lines.map(kindOf))
  let best: Line | null = null, most = 0
  CARRIES.forEach((goods, kind) => {
    if (here.has(kind)) return
    for (const comesIn of goods) for (const goesOut of goods) {
      if (comesIn === goesOut) continue
      const line: Line = [comesIn, goesOut, 1], { net } = earns(place, news, line, [line])
      if (net <= most) continue
      most = net
      best = line
    }
  })
  if (!best) return false
  const line: Line = best
  lines.push(line)
  did.kinds.push(kindOf(line))
  points.forEach((own, part) => {
    if (own || takes(kindOf(line), line[0], line[1], 1, part) <= 0) return
    const from = points.reduce((least, had, k) => had > 1 && (least < 0 || use[k] < use[least]) ? k : least, -1)
    if (from < 0) return
    points[from]--
    points[part]++
  })
  return true
}
