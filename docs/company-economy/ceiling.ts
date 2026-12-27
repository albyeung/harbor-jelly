import '../../test/playtest/browser'
import { GOODS, Game, TOWN, UPGRADES, PORTS, COMPANY_SHARE, type Port, type UpgradeId } from '../../src/sim/game'
import { LEVELS, LEVEL_KINDS, SIGHTS, CITY_PAYS, JOB } from '../../src/sim/city'
import { outlook } from '../../src/sim/outlook'
const mk=(id:string):[Game,Port]=>{const g=new Game();g.save=()=>{};const p=g.ports.find(p=>p.def.id===id)!;for(const q of g.ports)q.owned=q===p;g.active=g.ports.indexOf(p);p.money=1e15;p.permits=9999;p.reliability=99;return [g,p]}
const chain=UPGRADES.map(u=>u.id).filter(i=>i!=='gang'&&i!=='tools')
function all(g:Game,p:Port,ids:UpgradeId[]){let c=0,k=0,go=true;while(go){go=false;for(const i of ids)while(g.canBuy(p,i)){c+=g.price(p,i).cash;const b=p.levels[i];g.buy(p,i);if(p.levels[i]===b)break;k++;go=true}}return [c,k]}
function lines(g:Game,p:Port){p.contracts=[p.def.contracts[0].id];p.sailings={};for(;;){let b=outlook(g,p).pays,pick:null|(()=>void)=null;const was=[p.contracts,{...p.sailings}] as const
 for(const c of p.def.contracts){if(!p.contracts.includes(c.id)&&p.canSign(c.id)){p.contracts=[...was[0],c.id];const v=outlook(g,p).pays;if(v>b*1.0001){b=v;pick=()=>{p.contracts=[...was[0],c.id]}}p.contracts=was[0]}
 }if(!pick)break;pick()}return outlook(g,p)}
console.log('ports',PORTS.length)
for(const d of PORTS){const [g,p]=mk(d.id);const s=p.size;const a=lines(g,p).pays*60;const q=all(g,p,chain);const oq=lines(g,p);const go=all(g,p,GOODS.map(x=>x.id));const og=lines(g,p);const t=all(g,p,TOWN.map(x=>x.id));const ot=lines(g,p)
console.log(d.id.padEnd(11),'size',s.toFixed(2),'start',a.toFixed(0),'| quay $',(q[0]/1e6).toFixed(0)+'M',q[1],'->',(oq.pays*60/1e3).toFixed(1)+'k/min lines',p.contracts.length,'boxes',(oq.boxes*60).toFixed(0),'| goods',(go[0]/1e6).toFixed(1)+'M',go[1],'->',(og.pays*60/1e3).toFixed(1)+'k | town',(t[0]/1e6).toFixed(1)+'M',t[1],'->',(ot.pays*60/1e3).toFixed(1)+'k payroll',g.payroll(p).toFixed(0),'ontime',(ot.prompt/(ot.prompt+ot.late+ot.diverted)).toFixed(2))
}
const g=new Game();g.save=()=>{};console.log('price of nth port, size 1:');const it:string[]=[];for(let n=1;n<g.ports.length;n++){for(let i=0;i<n;i++)g.ports[i].owned=true;const small=g.onSale.sort((a,b)=>a.size-b.size);it.push(`port ${n+1}: `+small.map(p=>p.def.id+' '+(g.portPrice(p)/1e6)).join(', '))}console.log(it.join('\n'))
// quay cost by ladder part
for(const u of UPGRADES){let c=0;const L=[];for(let n=0;n<u.max;n++){c+=u.cost(n);L.push(u.cost(n))}console.log(u.id,u.max,(c/1e6).toFixed(2)+'M','last',(L.at(-1)!/1e6).toFixed(2))}
console.log('city',LEVEL_KINDS.map(k=>k+':'+LEVELS[k].max+' '+Array.from({length:LEVELS[k].max-1},(_,i)=>LEVELS[k].first*LEVELS[k].step**i).reduce((a,b)=>a+b,0).toExponential(2)).join(' '),CITY_PAYS,JSON.stringify(JOB),'sights',SIGHTS.map(s=>s.price*(1+1.5+3)).reduce((a,b)=>a+b,0).toExponential(2))
