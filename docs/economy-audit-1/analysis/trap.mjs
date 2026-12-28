import {load,mean,half} from './stat.mjs'
const R=load('runs/trap.jsonl'),by=Object.groupBy(R,r=>r.plan.name),all={}
for(const n in by){const base=Object.fromEntries(by[n].filter(r=>r.plan.arm==='nothing').map(r=>[r.plan.seed,r.marks.at(-1)]));console.log('\n'+n)
 for(const [arm,rs] of Object.entries(Object.groupBy(by[n],r=>r.plan.arm))){const e=rs.map(r=>r.marks.at(-1)),d=rs.map(r=>r.marks.at(-1).earned-base[r.plan.seed].earned)
  const o={rel:mean(d)/mean(Object.values(base).map(b=>b.earned)),trust:mean(e.map(x=>x.trust)),late:mean(e.map(x=>x.late/(x.late+x.onTime||1))),permits:mean(e.map(x=>x.permits))};(all[arm]??=[]).push(o)
  console.log('  ',arm.padEnd(24),'earned 2h',mean(e.map(x=>x.earned)).toFixed(0).padStart(7),'diff',mean(d).toFixed(0).padStart(7),'+-',half(d).toFixed(0),' late',(o.late*100).toFixed(0)+'%',' trust 30/60/90/120:',[0,1,2,3].map(i=>mean(rs.map(r=>r.marks[i].trust)).toFixed(0)).join('/'),' stamps',o.permits.toFixed(1),'lines',mean(e.map(x=>x.lines)).toFixed(1))}}
console.log('\nALL STATES');for(const a in all)console.log(a.padEnd(24),'states',all[a].length,'takings',(100*mean(all[a].map(x=>x.rel))).toFixed(0)+'%','+-',(all[a].length>1?100*half(all[a].map(x=>x.rel)):0).toFixed(0),'trust at 2h',mean(all[a].map(x=>x.trust)).toFixed(0),'back over 60:',all[a].filter(x=>x.trust>60).length)
