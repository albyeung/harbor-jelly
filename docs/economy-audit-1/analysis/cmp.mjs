import fs from 'fs'
const read=(f)=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse)
const key=({plan:p})=>[p.player,p.hours,p.seed,p.owned??''].join('/')
const old=new Map(read(process.argv[2]).map(r=>[key(r),r]))
for(const r of read(process.argv[3])){const o=old.get(key(r));if(!o){console.log(key(r),'no old');continue}
 let k=0;const n=Math.min(o.samples.length,r.samples.length);while(k<n&&o.samples[k].earned===r.samples[k].earned&&o.samples[k].boxes===r.samples[k].boxes&&o.samples[k].cash===r.samples[k].cash)k++
 console.log(key(r).padEnd(28),k===n?'identical':`same until ${r.samples[k-1]?.played/60} min`, 'port 2 at',Math.round((r.milestones['port 2']?.played??NaN)/60),'was',Math.round((o.milestones['port 2']?.played??NaN)/60),'earned',Math.round(o.earned),Math.round(r.earned))}
