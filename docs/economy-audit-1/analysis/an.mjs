import {load,mean,half,q} from './stat.mjs'
const P=load('runs/pairs.jsonl')
const by=Object.groupBy(P,({plan})=>plan.name)
const E=(a,arm)=>{const g=a.filter(t=>t.plan.arm===arm&&t.marks.length);return g.length?mean(g.map(t=>t.marks.at(-1).earned)):null}
console.log('state, forecast with best line on card, takings nothing, then % : line, berth, berth+line, big+line, speeds, speeds+line')
const rows=[]
for(const [n,a] of Object.entries(by)){const b=E(a,'nothing');const t=a[0].then;const p=x=>{const e=E(a,x);return e===null?null:100*(e/b-1)}
 const costs=Object.fromEntries(a.filter(t=>t.plan.seed===1).map(t=>[t.plan.arm,t.cost]))
 rows.push({n,then:t,b,line:p('best line'),berth:p('berth'),bl:p('berth + best line'),big:p('berth, crane, 3 tractors + best line'),sp:p('both speeds'),spl:p('both speeds + best line'),g3:p('goods +3'),g1:p('goods +1'),tr:p('trailer + spreader'),costs})}
rows.sort((a,b)=>(a.then??9)-(b.then??9))
const f=x=>x===null||x===undefined?'   –':x.toFixed(0).padStart(4)
for(const r of rows)console.log(r.n.padEnd(26),r.then?(100*r.then).toFixed(0).padStart(4)+'%':'  – ',Math.round(r.b).toString().padStart(8),f(r.line),f(r.berth),f(r.bl),f(r.big),f(r.sp),f(r.spl),'|goods',f(r.g1),f(r.g3),'tr',f(r.tr))
const pool=(sel,k)=>{const v=rows.filter(sel).map(r=>r[k]).filter(x=>x!==null&&x!==undefined);return v.length?`${mean(v).toFixed(1)} ± ${half(v).toFixed(1)} median ${q(v,.5).toFixed(1)} n ${v.length}`:'–'}
for(const m of [60,240])for(const k of ['line','berth','bl','big','sp','spl','g1','g3','tr'])console.log(m,k,pool(r=>r.n.endsWith(`at ${m} min`),k))
console.log('payback alone (h), cost / extra a hour')
for(const [arm,k] of [['goods +1','g1'],['goods +3','g3'],['trailer + spreader','tr'],['both speeds','sp'],['berth','berth']])for(const m of [60,240]){const v=rows.filter(r=>r.n.endsWith(`at ${m} min`)&&r[k]!==null&&r[k]!==undefined&&r.costs[arm]).map(r=>({c:r.costs[arm],g:r.b*r[k]/100/1.5}));if(v.length)console.log(arm,m,'cost',Math.round(q(v.map(x=>x.c),.5)),'mean extra/h',Math.round(mean(v.map(x=>x.g))),'payback of means h',(mean(v.map(x=>x.c))/mean(v.map(x=>x.g))).toFixed(1))}
const M=load('runs/m-purse.jsonl');console.log('\npurse: share of takings over 2 h')
for(const pl of ['advice','enthusiast'])for(const m of [30,90,240]){const g=Object.values(Object.groupBy(M.filter(t=>t.plan.name.startsWith(`purse, ${pl}`)||t.plan.name.includes(`${pl} `)).filter(t=>t.plan.name.endsWith(`at ${m} min`)),t=>t.plan.name));
 for(const arm of ['cash, 10 min of takings','3 permits','3 hands','all three']){const v=g.map(a=>100*(E(a,arm)/E(a,'nothing')-1));if(v.length)console.log(pl.padEnd(11),m,arm.padEnd(26),mean(v).toFixed(1),'±',half(v).toFixed(1),'median',q(v,.5).toFixed(1),'n',v.length)}}
