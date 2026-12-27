import fs from 'fs'
import {load} from './stat.mjs'
const S=process.env.S + '/'
// collapse, live
const plans=[],taken={}
for(const r of load(S+'runs/base.jsonl')){const {player,seed}=r.plan;if(!['spectator','novice','stubborn','rule'].includes(player)||(taken[player]??0)>=4)continue
 let from=null;for(const x of r.samples){if(x.trust<40&&x.lines>=2){from??=x.played;if(x.played-from>=1200){const until=x.played;taken[player]=(taken[player]??0)+1
  const lines=r.samples.find(y=>y.played===until).lines
  const buy=(...a)=>a.map(id=>({buy:id})),name=`${player} ${seed} at ${until/60} min`,last={drop:'$last'}
  const arms={nothing:{changes:[]},'good standing back':{changes:[{trust:80}]},'closed and reopened':{changes:[{reopen:true}]},'drop the last line':{changes:[last]},'drop it, sign it again 20 min on':{changes:[last],later:{at:1200,changes:[{sign:'$last'}]}},
   'crane speed +1':{changes:buy('craneSpeed')},'tractor speed +1':{changes:buy('carrierSpeed')},'both speeds +1':{changes:buy('craneSpeed','carrierSpeed')},'then plays as advice':{changes:[],player:'advice'},'then plays as rule':{changes:[],player:'rule'}}
  for(const [arm,a] of Object.entries(arms))for(let s=1;s<=3;s++)plans.push({name,arm,seed:s,prior:{player,seed,until},warm:1,length:7200,every:1200,...a});break}}else from=null}}
// which purse
const gross={}
for(const r of load(S+'runs/base.jsonl'))if(['advice','enthusiast'].includes(r.plan.player)&&r.plan.seed<=6)for(const m of [30,90,240]){const x=r.samples.find(x=>x.played===m*60);const g=x.allRate
 const arms={nothing:[],'cash, 10 min of takings':[{give:{cash:g*10}}],'3 permits':[{give:{permits:3}}],'3 hands':[{give:{hands:3}}],'all three':[{give:{cash:g*10,permits:3,hands:3}}]}
 for(const [arm,changes] of Object.entries(arms))for(let s=1;s<=2;s++)plans.push({name:`purse ${r.plan.player} ${r.plan.seed} at ${m} min`,arm,seed:s,prior:{player:r.plan.player,seed:r.plan.seed,until:m*60},changes,warm:1,length:7200,every:1800,player:r.plan.player,given:g*10})}
// first purchases
for(const lines of [['feeder'],['feeder','intra']]){const one=id=>[{buy:id}],three=id=>[1,2,3].map(()=>({buy:id}))
 const ids=['crane','craneSpeed','carrier','carrierSpeed','yardBlock','stackHeight','yardCrane','gate','truckSpeed','tug','dredge','dispatch','berth']
 const arms={nothing:[]};for(const id of ids){arms[id+' +1']=one(id);if(!['berth','dredge','dispatch','crane'].includes(id))arms[id+' +3']=three(id)}
 arms['crane + tractor']=[{buy:'crane'},{buy:'carrier'}];arms['both speeds +1']=[{buy:'craneSpeed'},{buy:'carrierSpeed'}];arms['both speeds +3']=[...three('craneSpeed'),...three('carrierSpeed')];arms['crane + tractor, both speeds +3']=[{buy:'crane'},{buy:'carrier'},...three('craneSpeed'),...three('carrierSpeed')]
 for(const [arm,changes] of Object.entries(arms))for(let s=1;s<=8;s++)plans.push({name:`first ${lines.join('+')}`,arm,seed:s,setup:{lines},changes,warm:60,length:3600,every:900})}
fs.writeFileSync(S+'more.json',JSON.stringify(plans));console.log(plans.length,taken,Object.keys(Object.groupBy(plans,p=>p.name)).length,'states')
