import fs from 'fs'
const [f,base,at='last']=process.argv.slice(2); const R=fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse)
const by={}; for(const r of R)((by[r.plan.name]??={})[r.plan.arm]??={})[r.plan.seed]=r.marks.at(-1)
for(const n in by)for(const arm in by[n]){ if(arm===base)continue; for(const k of ['earned','boxes','late','trust']){
 const d=[],b=[];for(const s in by[n][base])if(by[n][arm][s]){d.push(by[n][arm][s][k]-by[n][base][s][k]);b.push(by[n][base][s][k])}
 const m=d.reduce((a,x)=>a+x,0)/d.length, sd=Math.sqrt(d.reduce((a,x)=>a+(x-m)**2,0)/(d.length-1)), B=b.reduce((a,x)=>a+x,0)/b.length
 console.log(n,'|',arm,'vs',base,k,'base',B.toFixed(1),'diff',m.toFixed(1),'+-',(1.96*sd/Math.sqrt(d.length)).toFixed(1),'n',d.length)}}
