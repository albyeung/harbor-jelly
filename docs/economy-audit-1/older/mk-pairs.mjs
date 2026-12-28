import fs from 'fs'
const S=process.env.S + '/',plans=[]
const b=(...a)=>a.map(id=>({buy:id})),sign={sign:'$best'}
for(const player of ['advice','enthusiast'])for(let seed=1;seed<=6;seed++)for(const m of [60,240]){
 const arms={nothing:[],'best line':[sign],berth:b('berth'),'berth + best line':[...b('berth'),sign],'both speeds':b('craneSpeed','carrierSpeed'),'both speeds + best line':[...b('craneSpeed','carrierSpeed'),sign]}
 if(m===240)Object.assign(arms,{'goods +1':b('cars'),'goods +3':b('cars','cars','cars'),'trailer':b('trailer'),'trailer + spreader':b('trailer','spreader'),'crane speed':b('craneSpeed'),'town +1':b('homes'),'berth, crane, 3 tractors + best line':[...b('berth','crane','carrier','carrier','carrier'),sign]})
 for(const [arm,changes] of Object.entries(arms))for(let s=1;s<=3;s++)plans.push({name:`${player} ${seed} at ${m} min`,arm,seed:s,prior:{player,seed,until:m*60},changes,warm:1,length:5400,every:1800})}
fs.writeFileSync(S+'pairs.json',JSON.stringify(plans));console.log(plans.length)
