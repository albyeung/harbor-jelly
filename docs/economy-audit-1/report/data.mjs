// Gathers every figure the page draws. Run again whenever a batch is done.
import fs from 'fs'
import {load,mean,half,q} from '../stat.mjs'
const at=(f)=>new URL('../runs/'+f,import.meta.url).pathname, has=f=>fs.existsSync(at(f))
const NAME={idle:'Idle control',spectator:'Spectator',casual:'Casual',rule:'Test-suite rule',advice:'Advice follower',careful:'Careful advice follower',novice:'Novice',enthusiast:'Enthusiast',optimizer:'Optimizer',expansionist:'Expansionist',fleet:'Fleet specialist'}
const ORDER=['idle','spectator','casual','novice','fleet','careful','advice','enthusiast','expansionist','optimizer']
const redone=has('x')?load(at('x')):[]
const again=new Set(redone.map(r=>r.plan.player+r.plan.seed))
const base=[...load(at('v-base2.jsonl')).filter(r=>!again.has(r.plan.player+r.plan.seed)),...redone]
const D={}
D.curves=ORDER.map(p=>{const R=base.filter(r=>r.plan.player===p);const t=[.5,1,1.5,2,3,4,5,6,7,8];return{id:p,name:NAME[p],n:R.length,points:t.map(h=>{const v=R.map(r=>r.samples.find(s=>s.played===h*3600).earned);return{t:h,lo:q(v,.1),mid:q(v,.5),hi:q(v,.9)}})}})
// Times where a run may never get there: null once that share of the runs did not.
const reach=(v,n,p)=>{const s=[...v].sort((a,b)=>a-b),i=p*(n-1),l=Math.floor(i),h=Math.ceil(i);return h>=s.length?null:s[l]+(s[h]-s[l])*(i-l)}
D.names=NAME
const MS=['first earnings','first ship','first upgrade','2 lines kept','3 lines kept','5 lines kept','first permit','second berth','dredged 1','dredged 2','first panamax','first neo','goods yard','first yard','first own ship','port 2','port 3','$100 a minute','$300 a minute','$1000 a minute','$3000 a minute','$10000 a minute']
const miles=(R,order)=>Object.fromEntries(MS.map(m=>[m,order.map(p=>{const r=R.filter(x=>x.plan.player===p),hit=r.map(x=>x.milestones[m]).filter(Boolean);const f=k=>[.1,.25,.5,.75,.9].map(z=>{const x=reach(hit.map(k),r.length,z);return x===null?null:+x.toFixed(1)});return{id:p,never:1-hit.length/r.length,n:r.length,played:f(h=>h.played/60),elapsed:f(h=>h.elapsed/60),active:f(h=>(h.looks*15+h.acts*5)/60)}})]))
D.milestones=miles(base,ORDER)
const visits=load(at('v-visits.jsonl')),VO=['spectator','casual','novice','fleet','advice','careful','optimizer','enthusiast']
D.visitMiles=miles(visits,VO)
const holds=(R,p,hours)=>{const out=[];for(let h=0;h<hours;h++){const o={};for(const r of R.filter(r=>r.plan.player===p))for(const s of r.samples)if(s.played>h*3600&&s.played<=(h+1)*3600)for(const[k,v]of Object.entries(s.hold)){const g={cash:'cash',permits:'permits','cash+permits':'permits',crews:'hands',hire:'hands',line:'line',trust:'line',draught:'line',full:'line',unattended:'free',wait:'wait',elsewhere:'away'}[k];o[g]=(o[g]??0)+v}
 const t=Object.values(o).reduce((a,b)=>a+b,0);out.push(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v/t])))}return out}
D.holds=['advice','careful','enthusiast','optimizer'].map(p=>({name:NAME[p]+', left open',hours:holds(base,p,8)}))
D.holdsVisits=['advice','careful','enthusiast','casual'].map(p=>({name:NAME[p]+', short visits',hours:holds(visits,p,5)}))
const table=(R,order,hs)=>order.map(p=>{const r=R.filter(x=>x.plan.player===p);const g=(h,k)=>r.map(x=>x.samples.filter(s=>s.elapsed<=h*3600).at(-1)[k]);return{name:NAME[p],n:r.length,at:hs.map(h=>({earned:[.1,.5,.9].map(z=>q(g(h,'earned'),z)),trust:q(g(h,'trust'),.5),sunk:mean(g(h,'trust').map(x=>+(x<40))),cash:q(g(h,'cash'),.5),permits:q(g(h,'permits'),.5),wage:q(g(h,'wage'),.5),ports:q(g(h,'ports'),.5)})),offline:mean(r.map(x=>x.offline/x.earned)),by:Object.fromEntries(Object.keys(r[0].by).map(k=>[k,r.reduce((s,x)=>s+x.by[k],0)/r.reduce((s,x)=>s+x.earned,0)]))}})
D.base=table(base,ORDER,[1,4,8]);D.visits=table(visits,VO,[8,24,48,72,120])
if(has('v-workday.jsonl')){const w=load(at('v-workday.jsonl'));D.workday=table(w,['advice','careful','enthusiast','expansionist','optimizer'].filter(p=>w.some(r=>r.plan.player===p)),[8,32,56,72]);D.workMiles=miles(w,D.workday.map(x=>Object.keys(NAME).find(k=>NAME[k]===x.name)))}
// Habits: what each is worth to the enthusiast, seed by seed.
if(has('v-habits.jsonl')){const H=load(at('v-habits.jsonl')),e=Object.fromEntries(base.filter(r=>r.plan.player==='enthusiast').map(r=>[r.plan.seed,r]));D.habits=['goods','forecast','crew','spot','rush','berth','town','events'].map(k=>{const r=H.filter(x=>x.plan.player==='no '+k);const ratio=r.map(x=>x.earned/e[x.plan.seed].earned-1);return{k,mean:mean(ratio),half:half(ratio),n:r.length,mid:q(ratio,.5)}})}
fs.writeFileSync(new URL('data.json',import.meta.url),JSON.stringify(D));console.log(Object.keys(D).join(),fs.statSync(new URL('data.json',import.meta.url)).size)
if(D.habits)console.table(D.habits)
