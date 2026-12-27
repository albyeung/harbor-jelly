import {load,q} from './stat.mjs'
const R=load('runs/base.jsonl')
for(const seed of [2,3]){const r=R.find(r=>r.plan.player==='advice'&&r.plan.seed===seed);console.log('advice',seed,r.log.filter(e=>e.at>4200&&e.at<9000&&(e.kind==='buy'||e.kind==='sign'||e.kind==='drop')).map(e=>`${(e.at/60).toFixed(0)}m ${e.kind} ${e.what}`).join(', '));console.log('  allRate',r.samples.filter(s=>s.played>=4200&&s.played<=10800).map(s=>`${s.played/60}:${Math.round(s.allRate)}/${Math.round(s.trust)}/${s.load.toFixed(2)}`).join(' '))}
console.log(Object.keys(R[0].samples[5]),R[0].samples[5])
// When was the first yard block or stack bought, by player
for(const [p,rs] of Object.entries(Object.groupBy(R,r=>r.plan.player))){const f=(w)=>rs.map(r=>r.log.find(e=>e.kind==='buy'&&w.includes(e.what))?.at/60).map(x=>x||999);console.log(p.padEnd(13),'yard first bought, min',[.1,.5,.9].map(x=>q(f(['yardBlock','stackHeight']),x).toFixed(0)).join('/'),' goods',[.1,.5,.9].map(x=>q(f(['cars']),x).toFixed(0)).join('/'))}
