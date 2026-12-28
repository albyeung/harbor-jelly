import fs from 'fs'
const plans=[];for(const player of ['advice','enthusiast'])for(let seed=1;seed<=4;seed++)plans.push({player,hours:'always',seed,length:14401,keep:[1800,5400,14400]})
fs.writeFileSync(process.argv[2],JSON.stringify(plans))
