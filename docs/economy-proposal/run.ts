import { P } from './patch'
import '../../test/playtest/browser'
import { course } from '../../test/economy/course'
import { writeFileSync } from 'node:fs'
declare const process: any, console: any
const [, , , out] = process.argv
const t = Date.now(); const r = course({ hours: P.hours ?? 'day 3.5h', days: P.days ?? 16, start: P.start ?? 'sound', founds: false })
writeFileSync(out, JSON.stringify(r)); const L = r.points[P.start ?? 'sound']
console.log(out.split('/').at(-1), Math.round((Date.now() - t) / 1000), 's', [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16].map((d) => { const p = L.filter((x) => x.day <= d).at(-1)!; return `d${d} ${Math.round(p.keeps / 1000)}k g${p.goods} t${p.town} l${p.lines}` }).join(' | '))
