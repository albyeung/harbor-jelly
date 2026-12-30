// What money buys, in thousands of dollars. A port's own money never leaves it and buys only its points. The company gets a tenth of what every port makes, and buys ports, vouchers, buildings and styles with it.
const nice=(v)=>{const p=10**Math.max(0,Math.floor(Math.log10(v))-1);return Math.round(v/p)*p}
const T={share:.1, // the company's part of what a port makes. It is the only money that ever leaves a port
 first:8,most:50,point:(have)=>nice(320*1.28**(have-8)), // the next point, for a port that has so many
 // The town: a piece of ground of 10 by 10 squares. Plain buildings are cheap, and every square built on adds a little to all the port makes, so any mix of sizes comes to the same. How a building looks is another matter: styles cost a fortune, and are only for show.
 ground:10,square:.001,permit:1,kinds:[
  {name:'Home',size:2,cost:4e3,per:4,styles:[[1e5,10],[5e5,25],[2e6,50],[7e6,90]],extras:['Flower pots','Bougainvillea','Washing line','Orange tree','Fairy lights','Fair flags','A cat of its own']},
  {name:'Café',size:2,cost:4e3,per:2,styles:[[1e5,10],[7.5e5,30],[5e6,75]],extras:['Flower pots','More tables','Wine barrels','Guitarist','Fairy lights','Fair flags']},
  {name:'Garden',size:3,cost:9e3,per:2,styles:[[1.5e5,10],[1e6,35],[6e6,80]],extras:['Bench','Tiled edge','Garden lights','Butterflies']},
  {name:'Landmark',size:4,cost:1.6e4,per:2,styles:[[1e6,35],[3e6,60],[8e6,95],[1.5e7,120]],extras:['Flower pots','Bougainvillea','Orange tree','Guitarist','Garden lights','Fairy lights','Fair flags']},
  {name:'Lamp',size:1,cost:1e3,per:2,styles:[[5e4,5],[5e5,25]],extras:[]}],extra:.1, // an extra costs a tenth of the style
 again:2,abroad:3, // a second one of a style in its own port costs twice as much, one in another port three times, extras and all
 vouchers:5,up:1.5,voucher:(n)=>nice(1e6*(n+1)**.25),wait:24, // the next voucher, for a company that has bought so many. Five at most in one port, and hours before one can move again
 stamps:100, // reliability earned for one permit
 ports:50,port:(n)=>nice(25000*n**1.7)} // the n-th port
T.styles=T.kinds.flatMap((K,k)=>K.styles.flatMap(([m,p],t)=>Array.from({length:K.per},()=>({k,t,m,p})))) // the 40 styles of any port, one after another
module.exports=T
