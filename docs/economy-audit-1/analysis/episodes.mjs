import fs from 'fs'
const R=process.argv.slice(2).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse))
const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:NaN}
const by=Object.groupBy(R,r=>r.plan.player+' / '+r.plan.hours)
console.log('player | runs | runs that fell under 40% reliability for 30 min+ | median length of a spell, min | still down at end | median load, queue in spell | money held at spell end')
for(const [k,rs] of Object.entries(by)){const spells=[];let hit=0
 for(const r of rs){let s=null,any=false;for(const x of r.samples){if(x.trust<40){s??={from:x.played,x:[]};s.x.push(x)}else if(s){s.to=x.played;if(s.to-s.from>=1800){spells.push({...s,open:false});any=true}s=null}}
  if(s&&r.played-s.from>=1800){spells.push({...s,to:r.played,open:true});any=true} if(any)hit++}
 console.log(k.padEnd(24),String(rs.length).padStart(3),String(hit).padStart(4),'  ',(q(spells.map(s=>(s.to-s.from)/60),.5)||0).toFixed(0).padStart(5),String(spells.filter(s=>s.open).length).padStart(4),'  ',(q(spells.flatMap(s=>s.x.map(x=>x.load)),.5)||0).toFixed(2),(q(spells.flatMap(s=>s.x.map(x=>x.waiting)),.5)||0),'  lines',q(spells.flatMap(s=>s.x.map(x=>x.lines)),.5),'cash',q(spells.map(s=>s.x.at(-1).cash),.5))}
console.log('\nplayer | wages as share of takings | wage level at end P10/50/90 | wage decisions: agreed/refused | rush taken, rush income share | spot taken')
for(const [k,rs] of Object.entries(by)){const w=rs.map(r=>r.ports.reduce((s,p)=>s+p.stats.wages,0)/r.earned);const ev=rs.flatMap(r=>r.log.filter(e=>e.kind==='event'))
 const n=f=>rs.reduce((s,r)=>s+r.log.filter(f).length,0)
 console.log(k.padEnd(24),(100*q(w,.5)).toFixed(0)+'%',' ',[.1,.5,.9].map(p=>q(rs.map(r=>r.wage),p).toFixed(2)).join('/'),'  events answered',(ev.length/rs.length).toFixed(1),'  rush',(n(e=>e.kind==='rush')/rs.length).toFixed(1),(100*q(rs.map(r=>r.by.rush/r.earned),.5)).toFixed(0)+'%','  spot',(n(e=>e.kind==='spot')/rs.length).toFixed(1),(100*q(rs.map(r=>r.by.spot/r.earned),.5)).toFixed(0)+'%','  yards',(100*q(rs.map(r=>r.by.yards/r.earned),.5)).toFixed(0)+'%','fleet',(100*q(rs.map(r=>r.by.fleet/r.earned),.5)).toFixed(0)+'%')}
const kinds={};for(const r of R)for(const e of r.log)kinds[e.kind]=(kinds[e.kind]??0)+1;console.log(kinds)
const evs={};for(const r of R)for(const e of r.log)if(e.kind==='event')evs[e.what]=(evs[e.what]??0)+1;console.log(evs)
