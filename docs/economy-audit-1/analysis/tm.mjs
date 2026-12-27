import {load,q,mean} from './stat.mjs'
const R=[...load('runs/v-base2.jsonl')]
for(const p of ['careful','advice','enthusiast','optimizer','expansionist','novice','fleet']){const rs=R.filter(r=>r.plan.player===p);console.log('\n'+p)
 for(let h=0;h<8;h++){const x=rs.flatMap(r=>r.samples.filter(s=>s.played>h*3600&&s.played<=(h+1)*3600));const L={},H={};for(const s of x){for(const k in s.lost)L[k]=(L[k]??0)+s.lost[k];for(const k in s.hold)H[k]=(H[k]??0)+s.hold[k]}
  const pc=o=>{const t=Object.values(o).reduce((a,b)=>a+b,0);return Object.entries(o).sort((a,b)=>b[1]-a[1]).filter(e=>e[1]/t>.03).map(([k,v])=>k+' '+Math.round(100*v/t)).join(', ')}
  console.log(' h'+(h+1),'berth time:',pc(L),'| next step:',pc(H),'| idle posts',mean(x.map(s=>s.idle)).toFixed(2),'hall',mean(x.map(s=>s.hall)).toFixed(1),'permits',q(x.map(s=>s.permits),.5),'load',q(x.map(s=>s.load),.5).toFixed(2),'pay/gross',(100*mean(x.map(s=>s.payroll/(s.allRate+s.payroll)))).toFixed(0)+'%')}}
// wages: what a raise costs against what a strike costs
console.log('\nWAGES: payroll share and break-even of refusing');
for(const p of ['advice','enthusiast','optimizer']){for(const h of [1,4,8]){const x=R.filter(r=>r.plan.player===p).map(r=>r.samples.find(s=>s.played===h*3600));const be=x.map(s=>{const g=s.allRate+s.payroll;return .4*1.5*g/(.1*s.payroll)});console.log(p,h+'h payroll/min',q(x.map(s=>s.payroll),.5).toFixed(0),'gross/min',q(x.map(s=>s.allRate+s.payroll),.5).toFixed(0),'a refusal pays for itself after, min',q(be,.5).toFixed(0))}}
