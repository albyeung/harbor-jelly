import fs from 'fs';import {load,mean,q} from './stat.mjs'
const D=JSON.parse(fs.readFileSync('report/data.json')),X=JSON.parse(fs.readFileSync('report/extra.json'))
const f=X.first;for(const n in f)console.log(n,f[n].length,f[n].sort((a,b)=>b.rel-a.rel).slice(0,4).map(x=>x.arm+' '+(100*x.rel).toFixed(1)+'±'+(100*x.h/x.b).toFixed(1)).join(', '),'min',(100*Math.min(...f[n].map(x=>x.rel))).toFixed(1))
for(const m of ['second berth','first permit','first panamax','port 2'])console.log(m,'advice visits',JSON.stringify(D.visitMiles[m].find(x=>x.id==='advice')))
const W=load('runs/v-workday.jsonl');for(const p of ['advice','careful','enthusiast','optimizer'])console.log(p,W.filter(r=>r.plan.player===p).map(r=>(100*r.ports[1].stats.earned/r.earned).toFixed(0)+'% p3 '+(r.ports[2]?(100*r.ports[2].stats.earned/r.earned).toFixed(0)+'%':'-')).join(' '))
const c=load('runs/v-collapse.jsonl');for(const a of ['both speeds +1','drop the last line','then plays as advice'])console.log(a,Object.entries(Object.groupBy(c.filter(t=>t.plan.arm===a),t=>t.plan.name)).map(([n,r])=>mean(r.map(t=>t.marks.at(-1).trust)).toFixed(0)).join(' '),'length',c[0].plan.length)
console.log(JSON.stringify(D.workday.map(w=>[w.name,w.n,w.at.map(a=>a.earned[1]|0)])));console.log(D.visits.map(w=>w.name+' '+w.at.map(a=>Math.round(a.earned[1]))+' cash '+w.at.at(-1).cash+' permits '+w.at.at(-1).permits).join('\n'))
