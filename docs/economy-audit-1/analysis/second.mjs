import {load,mean,half,q} from './stat.mjs'
const R=[...load('runs/base.jsonl'),...load('runs/early.jsonl')]
for(const p of ['advice','careful','rule','enthusiast','optimizer','expansionist','novice','casual']){
 const r=R.filter(x=>x.plan.player===p);const at=[],fc=[],t15=[],t30=[],t60=[],e60=[],buys=[]
 for(const x of r){const s=x.log.filter(l=>l.kind==='sign')[0];if(!s)continue;at.push(s.at/60);fc.push(parseFloat(s.what.split(' ')[1]));buys.push(x.log.filter(l=>l.kind==='buy'&&l.at<s.at).length)
  const g=m=>x.samples.filter(z=>z.played<=m*60).at(-1);t15.push(g(15).trust);t30.push(g(30).trust);t60.push(g(60).trust)}
 const f=a=>[.1,.5,.9].map(z=>q(a,z).toFixed(0)).join('/')
 console.log(p.padEnd(12),'n',at.length,'of',r.length,'second line min',f(at),'| card %',f(fc),'| upgrades before',f(buys),'| reliability 15',f(t15),'30',f(t30),'60',f(t60),'first line signed:',[...new Set(r.map(x=>x.log.find(l=>l.kind==='sign')?.what.split(' ')[0]))].join())}
const x=R.find(x=>x.plan.player==='careful'&&x.plan.seed===3);console.log(x.log.slice(0,40).map(l=>`${(l.at/60).toFixed(1)} ${l.kind} ${l.what} $${l.cash??''} (has ${l.money})`).join('\n'))
