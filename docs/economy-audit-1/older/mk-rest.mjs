import fs from 'fs'
const [slow,out]=process.argv.slice(2)
const done=new Set(fs.readFileSync(slow,'utf8').trim().split('\n').map(l=>{const p=JSON.parse(l).plan;return p.player+p.seed}))
const players='rule,advice,careful,novice,enthusiast,optimizer,expansionist,fleet,casual,spectator,idle'.split(',')
const plans=[]
for(let seed=1;seed<=12;seed++)for(const player of players)if(!done.has(player+seed))plans.push({player,hours:'always',seed,length:28800})
fs.writeFileSync(out,JSON.stringify(plans)); console.log(plans.length,'left')
