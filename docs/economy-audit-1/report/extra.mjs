// The matched trials, for the page.
import fs from 'fs'
import {load,mean,half,q} from '../stat.mjs'
const at=(f)=>new URL('../runs/'+f,import.meta.url).pathname, has=f=>fs.existsSync(at(f))&&fs.statSync(at(f)).size
const X={}
const last=t=>t.marks.at(-1)
const late=m=>m.late/Math.max(1,m.late+m.onTime)
// One figure a port: the mean change as a share of what it took with nothing done.
export function pooled(trials,base='nothing'){const S={};for(const g of Object.values(Object.groupBy(trials,t=>t.plan.name))){const ok=g.filter(t=>t.marks.length),B=Object.fromEntries(ok.filter(t=>t.plan.arm===base).map(t=>[t.plan.seed,last(t)]));const b=mean(Object.values(B).map(m=>m.earned))
 for(const [arm,r] of Object.entries(Object.groupBy(ok,t=>t.plan.arm))){if(arm===base)continue;const d=r.filter(t=>B[t.plan.seed]).map(t=>last(t).earned-B[t.plan.seed].earned);(S[arm]??=[]).push({name:g[0].plan.name,rel:mean(d)/b,d:mean(d),h:half(d),b,cost:r[0].cost,late:mean(r.map(t=>late(last(t)))),trust:mean(r.map(t=>last(t).trust)),named:r[0].said?.names?.includes(arm),hours:last(r[0]).at/3600})}}
 return S}
const sum=(S,arm)=>{const v=S[arm],r=v.map(x=>x.rel);return{arm,n:v.length,mean:mean(r),half:half(r),mid:q(r,.5),min:Math.min(...r),max:Math.max(...r),cost:q(v.map(x=>x.cost),.5),lo:Math.min(...v.map(x=>x.cost)),hi:Math.max(...v.map(x=>x.cost)),up:v.filter(x=>x.d-x.h>0).length,down:v.filter(x=>x.d+x.h<0).length,gain:mean(v.map(x=>x.d/x.hours)),payback:mean(v.map(x=>x.cost))/mean(v.map(x=>x.d/x.hours)),named:v.filter(x=>x.named).length,trust:mean(v.map(x=>x.trust)),late:mean(v.map(x=>x.late)),back:v.filter(x=>x.trust>=60).length}}
const col=pooled(load(at('v-collapse.jsonl')));X.collapse=Object.keys(col).map(a=>sum(col,a))
const ov=load(at('v-overload.jsonl'));X.overload=Object.entries(Object.groupBy(ov,t=>t.plan.name)).map(([n,g])=>({n,v:[0,1,2,3,4,5,6].map(k=>mean(g.filter(t=>t.plan.arm==='speed '+k).map(t=>last(t).earned))/1.5),late:[0,1,2,3,4,5,6].map(k=>mean(g.filter(t=>t.plan.arm==='speed '+k).map(t=>late(last(t)))))}))
const fi=load(at('v-first.jsonl'));X.first={};for(const n of ['first feeder','first feeder+intra']){const g=pooled(fi.filter(t=>t.plan.name===n||t.plan.name===n.slice(6)));X.first[n]=Object.keys(g).map(a=>({arm:a,...g[a][0]}))}
if(has('v-purse.jsonl')){const P=load(at('v-purse.jsonl'));X.purse=['advice','enthusiast'].flatMap(p=>[30,90,240].map(m=>{const g=pooled(P.filter(t=>t.plan.name.includes(`${p} `)&&t.plan.name.endsWith(` ${m} min`)));return{p,m,arms:Object.keys(g).map(a=>sum(g,a))}}))}
if(has('v-second.jsonl')){const g=load(at('v-second.jsonl'));X.second=['sound','amber','malaga'].map(p=>({p,at:[1800,3600,10800].map(t=>{const f=a=>g.filter(r=>r.plan.name===p&&r.plan.arm===a).sort((x,y)=>x.plan.seed-y.plan.seed).map(r=>r.marks.find(m=>m.at===t).earned);const a=f('when its card says'),b=f('after 10 min'),d=a.map((x,i)=>b[i]-x);return{t,now:mean(a),wait:mean(b),d:mean(d),h:half(d)}})}))}
const signs=[]
if(has('v-together.jsonl')){const T=load(at('v-together.jsonl'));const g=pooled(T);X.together={};for(const m of [60,240]){const h=pooled(T.filter(t=>t.plan.name.endsWith(` ${m} min`)));X.together[m]=Object.keys(h).map(a=>sum(h,a))}
 const then=Object.fromEntries(T.map(t=>[t.plan.name,t]));for(const x of g['best line']??[])signs.push({n:x.name.replace(/(\d+) at (\d+) min/,(_,s,m)=>`run ${s}, after ${m/60} h`),line:then[x.name].best,then:then[x.name].then,...x,over:'90 min'})}
if(has('v-upgrades.jsonl')){const U=load(at('v-upgrades.jsonl'));const g=pooled(U);X.upgrades=Object.keys(g).filter(a=>!a.startsWith('sign ')).map(a=>sum(g,a)).sort((a,b)=>b.mean-a.mean)
 const said=Object.fromEntries(U.map(t=>[t.plan.name,t.said]));for(const a of Object.keys(g).filter(a=>a.startsWith('sign ')))for(const x of g[a])signs.push({n:x.name,line:a.slice(5),then:said[x.name].cards[a.slice(5)],...x,over:'50 min'})
 // How often the step the advice names is among the better ones.
 X.advice=Object.keys(said).map(n=>{const all=Object.entries(g).flatMap(([a,v])=>/^(sign|found|own)/.test(a)?[]:v.filter(x=>x.name===n).map(x=>({a,d:x.d,h:x.h,cost:x.cost,b:x.b}))).sort((x,y)=>y.d-x.d);const named=all.filter(x=>said[n].names.includes(x.a)).sort((x,y)=>x.cost-y.cost)[0];return{n,text:said[n].text,best:all[0],named,rank:named?all.indexOf(named)+1:null,of:all.length}})}
X.signs=signs.filter(s=>Number.isFinite(s.then)).map(({named,trust,cost,...s})=>s)
fs.writeFileSync(new URL('extra.json',import.meta.url),JSON.stringify(X))
if(process.argv[2]){const p=x=>(100*x).toFixed(1).padStart(6)
 for(const k of ['collapse','upgrades'])if(X[k]){console.log('\n'+k);for(const r of X[k])console.log(r.arm.padEnd(34),'n',r.n,p(r.mean),'±',p(r.half),'mid',p(r.mid),'up',r.up,'down',r.down,'cost',Math.round(r.lo),'-',Math.round(r.hi),'gain/h',Math.round(r.gain),'payback h',r.payback.toFixed(1),'named',r.named,'trust',r.trust.toFixed(0),'back',r.back)}
 for(const m in X.together??{}){console.log('\ntogether',m);for(const r of X.together[m])console.log(r.arm.padEnd(38),'n',r.n,p(r.mean),'±',p(r.half),'mid',p(r.mid),'up',r.up,'down',r.down,'cost',Math.round(r.cost),'gain/h',Math.round(r.gain),'payback h',r.payback.toFixed(1))}
 for(const r of X.purse??[])for(const a of r.arms)console.log(r.p,r.m,a.arm.padEnd(26),p(a.mean),'±',p(a.half),'mid',p(a.mid))
 console.log(JSON.stringify(X.second,(k,v)=>typeof v==='number'?Math.round(v):v))
 for(const [a,b] of [[0,1],[1,1.15],[1.15,9]]){const x=X.signs.filter(s=>s.then>=a&&s.then<b);if(x.length)console.log('signs',a,b,'n',x.length,'median',p(q(x.map(s=>s.rel),.5)),'gained',x.filter(s=>s.d-s.h>0).length,'lost',x.filter(s=>s.d+s.h<0).length)}
 for(const a of X.advice??[])console.log(a.n.padEnd(26),a.text.slice(0,52).padEnd(53),'named rank',a.rank,'/',a.of,a.named&&`${a.named.a} ${Math.round(a.named.d)}±${Math.round(a.named.h)}`,'best',a.best.a,`${Math.round(a.best.d)}±${Math.round(a.best.h)} $${a.best.cost}`,'takings',Math.round(a.best.b))}
