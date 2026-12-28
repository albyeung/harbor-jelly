import '../../test/playtest/browser'
import { writeFileSync } from 'node:fs'
import { GOODS, Game, TOWN, UPGRADES, type Port, type UpgradeId } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
type Kind='quay'|'goods'|'town'
const chain=UPGRADES.map(u=>u.id).filter(i=>i!=='gang'&&i!=='tools')
const goods=GOODS.map(x=>x.id) as UpgradeId[], town=TOWN.map(x=>x.id) as UpgradeId[]
const kindOf=(i:UpgradeId):Kind=>goods.includes(i)?'goods':town.includes(i)?'town':'quay'
export interface Row{t:number;pays:number;net:number;spent:number;what:string;cash:number;payback:number;lines:number;permits:number}
export function grow(id:string,kinds:Kind[],eff:number,permitted=true,hours=3.5,days=45,seedMoney?:number){
  const daily:{day:number;gross:number;night:number;close:number;cap:number;spent:number}[]=[];let today=0,left=hours*60,bySight=0
  const g=new Game();g.save=()=>{};const p=g.ports.find(p=>p.def.id===id)!;for(const q of g.ports)q.owned=q===p;g.active=g.ports.indexOf(p);p.reliability=95
  const ids=[...(kinds.includes('quay')?chain:[]),...(kinds.includes('goods')?goods:[]),...(kinds.includes('town')?town:[])]
  let cash=seedMoney??600*p.size,permits=0,t=0,spent=0
  const rich=()=>{p.money=1e15;p.permits=1e6}
  const value=(add=true)=>{ // best with at most one line more
    let b=outlook(g,p).pays; if(!add)return b
    const was=p.contracts
    for(const c of p.def.contracts)if(!was.includes(c.id)&&p.canSign(c.id)){p.contracts=[...was,c.id];b=Math.max(b,outlook(g,p).pays)}
    p.contracts=was;return b}
  const settle=()=>{ // sign, and set the sailings, while it pays
    for(let n=0;n<20;n++){const base=outlook(g,p).pays;let b=base*1.002,pick:null|(()=>void)=null;const was=p.contracts,s={...p.sailings}
      for(const c of p.def.contracts){
        if(!was.includes(c.id)){if(!p.canSign(c.id))continue;p.contracts=[...was,c.id];const v=outlook(g,p).pays;if(v>b){b=v;const k=p.contracts;pick=()=>{p.contracts=k}}p.contracts=was}
        else for(const l of [0,1,2]){if((s[c.id]??1)===l)continue;p.sailings={...s,[c.id]:l};const v=outlook(g,p).pays;if(v>b){b=v;const k=p.sailings;pick=()=>{p.sailings=k}}p.sailings=s}
        if(was.includes(c.id)&&was.length>1){p.contracts=was.filter(x=>x!==c.id);const v=outlook(g,p).pays;if(v>b){b=v;const k=p.contracts;pick=()=>{p.contracts=k}}p.contracts=was}
      }
      if(!pick)break;pick()}}
  const rows:Row[]=[];let idle=false
  rich();settle()
  for(;;){
    rich()
    const o=outlook(g,p),pays=o.pays*60*eff,pay=g.payroll(p),net=pays*0.95-pay
    const perPermit=permitted?Math.max(1e-9,(o.prompt-0.2*0-2*(o.late+o.diverted)*0.5)*60/10):1e9 // permits a minute
    const base=outlook(g,p).pays
    type C={ids:UpgradeId[];cash:number;permits:number;gain:number}
    const snap=JSON.stringify(p.toJSON())
    const tryIt=(list:UpgradeId[]):C|null=>{let c=0,k=0;for(const i of list){if(!g.canBuy(p,i)){p.restore(JSON.parse(snap));p.owned=true;return null}const pr=g.price(p,i);c+=pr.cash;k+=pr.permits;g.buy(p,i);rich()}
      const v=value();p.restore(JSON.parse(snap));p.owned=true;rich();return {ids:list,cash:c,permits:k,gain:(v-base)*60*eff*0.95}}
    const can=ids.filter(i=>g.canBuy(p,i));if(!can.length)break
    const singles=can.map(i=>tryIt([i])).filter(Boolean) as C[]
    const time=(c:C)=>Math.max(0,(c.cash-cash)/net,(c.permits-permits)/perPermit)+ (c.gain>base*60*1e-4?c.cash/c.gain:1e12)
    let best=singles.sort((a,b)=>time(a)-time(b))[0]
    // Where the slowest link hides what a step is worth: two at once, of the quay's.
    const q=can.filter(i=>kindOf(i)==='quay')
    if(q.length>0){const pairs:C[]=[];for(let a=0;a<q.length;a++)for(let b=a;b<q.length;b++){const c=tryIt([q[a],q[b]]);if(c)pairs.push(c)}
      const bp=pairs.sort((a,b)=>time(a)-time(b))[0];if(bp&&time(bp)<time(best)*0.98)best=bp}
    if(time(best)>1e11)best=singles.sort((a,b)=>a.cash-b.cash)[0]
    if(best.cash/Math.max(best.gain,1e-9)/60>400&&best.cash>net*60*40)idle=true
    const cap=160*p.fee*p.worth*p.appeal
    // Runs the clock to the moment it can be had, night by night.
    for(;;){
      const wait=idle?1e9:Math.max(0,(best.cash-cash)/net,(best.permits-permits)/perPermit)
      const go=Math.min(wait,left);t+=go;left-=go;cash+=go*net;permits+=go*perPermit;today+=go*pays
      if(wait<=go+1e-9)break
      const night=480*0.5*Math.min(pays-pay,cap)
      daily.push({day:daily.length+1,gross:today,night,close:pays,cap,spent});cash+=night*0.95;today=0;left=hours*60
      if(daily.length>=days)break
    }
    if(daily.length>=days)break
    cash-=best.cash;permits-=best.permits;spent+=best.cash
    for(const i of best.ids){g.buy(p,i);rich()}
    settle()
    const n=outlook(g,p).pays*60*eff
    rows.push({t,pays:n,net:n*0.95-g.payroll(p),spent,what:best.ids.join('+'),cash:best.cash,payback:best.gain>0?best.cash/best.gain/60:Infinity,lines:p.contracts.length,permits})
    if(rows.length>400)break
  }
  return {rows,daily}
}
const [name,k,id,hours,days]=process.argv.slice(2)
const {rows,daily}=grow(id,k.split(',') as Kind[],1,true,Number(hours),Number(days))
writeFileSync(`curves/c-${name}.json`,JSON.stringify({name,k,id,hours,rows,daily}))
console.log(name.padEnd(12),'close-of-day $/min:',daily.filter((_,i)=>[0,1,2,3,4,5,6,7,9,11,14,19,24,29,39].includes(i)).map(d=>`d${d.day} ${(d.close/1e3).toFixed(1)}k`).join(' '),'| last payback',rows.at(-1)!.payback.toFixed(0),'spent',(rows.at(-1)!.spent/1e6).toFixed(0)+'M','permits',rows.at(-1)!.permits.toFixed(0))
