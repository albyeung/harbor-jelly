// How second lines fare in the first hours: what the card forecast, and what came of it.
import fs from 'fs'
const R=process.argv.slice(2).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse))
const at=(r,t)=>r.samples.filter(s=>s.played<=t).at(-1)
const rows=[]
for(const r of R){ if(r.plan.hours!=='always')continue
 const ev=r.log.filter(e=>['sign','drop','sail'].includes(e.kind)&&e.port===r.ports[0].id)
 ev.forEach((e,i)=>{ if(e.kind!=='sign')return; const [line,then]=e.what.split(' '); const next=ev[i+1]?.at??Infinity; const T=e.at+2700; if(T>r.played)return
  const s=at(r,T); const dropped=ev.slice(i+1).some(x=>x.kind==='drop'&&x.at<e.at+3600)
  rows.push({player:r.plan.player,line,then:parseInt(then),load:s.load*100,trust:s.trust,dropped,n:s.lines,clean:next>T,first:s.played<4*3600}) })}
const b=[[0,70],[70,85],[85,100],[100,115],[115,1000]]
console.log('forecast on card | signings | berths busy 45 min on (median, only if no line signed or dropped since) | reliability under 60% then | dropped within the hour')
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:NaN}
for(const [lo,hi] of b){const x=rows.filter(r=>r.then>=lo&&r.then<hi);const c=x.filter(r=>r.clean);console.log(`${lo}-${hi}%`.padEnd(10),String(x.length).padStart(5),'  ',med(c.map(r=>r.load)).toFixed(0)+'%','n',c.length,'  ',(100*x.filter(r=>r.trust<60).length/x.length).toFixed(0)+'%','  ',(100*x.filter(r=>r.dropped).length/x.length).toFixed(0)+'%')}
