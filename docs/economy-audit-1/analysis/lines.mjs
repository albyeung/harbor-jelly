import fs from 'fs'
import {load,mean,half,q} from './stat.mjs'
// Lines signed in the matched trials: what the card forecast, and what 50 minutes brought.
const about=Object.fromEntries(JSON.parse(fs.readFileSync('roi-about.json')).map(a=>[a.name,a]))
const by=Object.groupBy(load('runs/roi.jsonl'),r=>r.plan.name);const rows=[],ups={},near=[]
for(const n in by){const a=about[n],base=Object.fromEntries(by[n].filter(r=>r.plan.arm==='nothing').map(r=>[r.plan.seed,r.marks.at(-1)])),B=mean(Object.values(base).map(b=>b.earned))
 const g=[]
 for(const [arm,rs] of Object.entries(Object.groupBy(by[n],r=>r.plan.arm))){if(arm==='nothing')continue;const d=rs.map(r=>r.marks.at(-1).earned-base[r.plan.seed].earned)
  if(arm.startsWith('sign '))rows.push({n,line:arm.slice(5),then:a.then[arm.slice(5)],d:mean(d),h:half(d),rel:mean(d)/B,late:mean(rs.map(r=>{const m=r.marks.at(-1);return m.late/(m.late+m.onTime)})),load:a.load})
  else {(ups[arm]??=[]).push({rel:mean(d)/B,d:mean(d),cost:rs[0].cost,sig:mean(d)-half(d)>0,neg:mean(d)+half(d)<0,named:a.named.includes(arm),t:a.t}); if(!/found|own|both|and/.test(arm))g.push({arm,d:mean(d),named:a.named.includes(arm),cost:rs[0].cost})}}
 g.sort((x,y)=>y.d-x.d);const i=g.findIndex(x=>x.named);near.push({n,text:a.advice.slice(0,60),kind:a.kind,rank:i+1,of:g.length,best:g[0].arm,bestGain:Math.round(g[0].d),namedGain:i<0?null:Math.round(g[i].d),B:Math.round(B)})}
rows.sort((a,b)=>a.then-b.then);console.log('SIGNING: state, line, berths on card, change in takings over 50 min');for(const r of rows)console.log(r.n.padEnd(26),r.line.padEnd(9),(100*r.then).toFixed(0)+'%',r.d.toFixed(0),'+-',r.h.toFixed(0),(100*r.rel).toFixed(0)+'%','late',(100*r.late).toFixed(0)+'%')
for(const [lo,hi] of [[0,1],[1,1.15],[1.15,9]]){const x=rows.filter(r=>r.then>=lo&&r.then<hi);console.log(lo,hi,'n',x.length,'median change',(100*q(x.map(r=>r.rel),.5)).toFixed(0)+'%','gained',x.filter(r=>r.d-r.h>0).length,'lost',x.filter(r=>r.d+r.h<0).length)}
console.log('\nUPGRADES, across states: mean share of takings, half-width over states, clearly up, clearly down, named, cost range')
for(const [k,v] of Object.entries(ups).sort((a,b)=>mean(b[1].map(x=>x.rel))-mean(a[1].map(x=>x.rel))))console.log(k.padEnd(18),'n',String(v.length).padStart(2),(100*mean(v.map(x=>x.rel))).toFixed(1).padStart(6)+'%','+-',v.length>1?(100*half(v.map(x=>x.rel))).toFixed(1):'-','median',(100*q(v.map(x=>x.rel),.5)).toFixed(1)+'%','up',v.filter(x=>x.sig).length,'down',v.filter(x=>x.neg).length,'named',v.filter(x=>x.named).length,'cost',Math.min(...v.map(x=>x.cost)),'-',Math.max(...v.map(x=>x.cost)))
console.log();for(const r of near)console.log(r.n.padEnd(26),'takings',r.B,'|',r.text,'| best named ranks',r.rank,'of',r.of,'gain',r.namedGain,'| best',r.best,r.bestGain)
