// Puts the report together from page.html, data.json and the charts:  node report/build.mjs
// (`focus.json` is written by focus.mjs, `blocked.json` by blocked.mjs)
import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const all = JSON.parse(read('data.json'))
const focus = JSON.parse(read('focus.json'))
const D = { miles: all.miles, checks: all.checks, recover: all.recover, trouble: all.trouble, holds: focus.holds, mastery: focus.mastery, change: focus.change, blocked: JSON.parse(read('blocked.json')) }
const data = JSON.stringify(D).replace(/</g, '\\u003c')
const html = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Harbor Jelly economy audit: the new baseline</title><style>${read('style.css')}</style></head><body>${read('page.html')}<script type="module">\nconst D=${data}\n${read('charts.js')}\n${read('draw.js')}\n</script></body></html>`
writeFileSync(new URL('../../economy-audit-2.html', import.meta.url), html)
console.log(html.length)
