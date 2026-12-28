import fs from 'fs'
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)))
const a=read('mine.json'),b=read('out.json')
for(const k in a){const x=a[k],y=b[k];if(!y){console.log(k,'no answer');continue}
const d=Object.keys(x).filter(f=>JSON.stringify(x[f])!==JSON.stringify(y[f]));console.log(k.padEnd(36),'earned',Math.round(x.earned),Math.round(y.earned),'boxes',x.boxes,y.boxes,'differs:',d.map(f=>f+' '+JSON.stringify(x[f])+'/'+JSON.stringify(y[f])).join('; ').slice(0,260)||'nothing')}
