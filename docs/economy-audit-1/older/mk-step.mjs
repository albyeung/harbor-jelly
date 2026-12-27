import fs from 'fs'
const mid={berth:1,dredge:2,tug:2,crane:4,craneSpeed:4,carrier:8,carrierSpeed:4,yardBlock:4,stackHeight:1,yardCrane:3,gate:3}
const young={crane:1,craneSpeed:2,carrier:2,carrierSpeed:2}
const plans=[]
for(let seed=1;seed<=24;seed++)for(const [arm,step] of [['1/20',.05],['1/30',1/30]]){
 plans.push({name:'middling port, five lines',arm,seed,step,setup:{levels:mid,lines:['feeder','intra','skerry','transpac','atlantic'],trust:90},changes:[],warm:600,length:3600,every:1800})
 plans.push({name:'young port, two lines',arm,seed,step,setup:{levels:young,lines:['feeder','intra'],trust:75},changes:[],warm:600,length:3600,every:1800})}
fs.writeFileSync(process.argv[2],JSON.stringify(plans))
