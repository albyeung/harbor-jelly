import fs from 'fs'
const r=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const fill=fs.existsSync(new URL('fill.json',import.meta.url))?JSON.parse(r('fill.json')):{}
let page=r('page.html');for(const k in fill)page=page.replaceAll(`[[${k}]]`,fill[k]);const left=page.match(/\[\[\w+\]\]/g);if(left)console.log('still open:',left.join())
const D=JSON.parse(r('data.json')),X=JSON.parse(r('extra.json'))
const safe=o=>JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toPrecision(5):v).replace(/</g,'\\u003c')
const out=`<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Harbor Jelly economy audit</title><style>${r('style.css')}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style></head><body>${page}<script type="module">\nconst D=${safe({...D,habits:undefined})}\nconst X=${safe({overload:X.overload,upgrades:X.upgrades,signs:X.signs})}\nwindow.LABELS=${JSON.stringify(fill.LABELS??{})}\n${r('charts.js')}\n${r('draw.js')}\n</script></body></html>`
fs.writeFileSync(new URL('economy-audit.html',import.meta.url),out);console.log(out.length)
