const TITLE={'2 lines kept':'Second line kept','3 lines kept':'Third line kept','5 lines kept':'Fifth line kept','first permit':'First permit','second berth':'Second berth','dredged 1':'First dredging','goods yard':'Goods yard begun','first yard':'First specialised yard','first own ship':'First ship of its own','port 2':'Second port','$1000 a minute':'$1,000 a minute','$3000 a minute':'$3,000 a minute'}
const by=id=>document.getElementById(id)
for(const k in TITLE)by('mark').append(h('option',{value:k},TITLE[k]));by('mark').value='second berth'
function miles(){const at=by('sched').value,c=by('clock'),rows=D.miles[at][by('mark').value];for(const o of c.options)o.disabled=at==='always'&&o.value==='visits';if(c.selectedOptions[0].disabled)c.value='hours'
 const k=c.value,fmt=k==='visits'?v=>v==null?'not reached':String(Math.round(v)):k==='played'?mins:hour,list=ORDER.filter(p=>rows[p]?.v4&&(rows[p].v1||at!=='always'||true)&&!(at!=='always'&&['idle','rule','expansionist'].includes(p)))
 const all=list.flatMap(p=>['v1','v4'].flatMap(v=>rows[p][v]?.[k]??[])).filter(x=>x!=null),top=Math.max(1,...all)*1.04,step=(k==='hours'?[.25,.5,1,2,4,6,12,24]:k==='played'?[5,10,15,30,60,120]:[1,2,5,10]).find(t=>top/t<=7)??24,max=Math.ceil(top/step)*step,ticks=[];for(let t=0;t<=max+1e-9;t+=step)ticks.push(t)
 const cell=m=>m?{q:m[k],share:m.share}:null,say=m=>m?`${fmt(m[k][1])}`:'not run',mid=m=>m?`${fmt(m[k][0])} to ${fmt(m[k][2])}`:'–'
 pairs('miles',list.map(p=>{const {v1,v4}=rows[p];return{name:NAMES[p],then:cell(v1),now:cell(v4),tip:[[say(v4),'now, middle run','--c1'],[mid(v4),'now, middle half of runs'],[`${v4.reached} of ${v4.n}`,'reached it now'],[say(v1),'first audit, middle run'],[v1?`${v1.reached} of ${v1.n}`:'–','reached it then']],row:[NAMES[p],say(v1),mid(v1),v1?`${v1.reached} of ${v1.n}`:'–',say(v4),mid(v4),`${v4.reached} of ${v4.n}`]}}),{fmt,label:TITLE[by('mark').value],max,ticks,head:['Player','First audit, middle run','Middle half','Reached','Now, middle run','Middle half','Reached']})}
for(const id of ['mark','sched','clock'])by(id).addEventListener('change',miles);miles()
const KINDS=[['New step','--c1'],['Growth','--c3'],['Small step','--c4'],['Nothing','--c0']]
function looks(){const g=D.checks[by('how').value],list=ORDER.filter(p=>g[p]?.v1&&g[p]?.v4)
 split('kinds',list.flatMap(p=>['v1','v4'].map(v=>({player:NAMES[p],version:VNAMES[v],parts:g[p][v].kinds,good:g[p][v].good.mid,range:g[p][v].good.range}))),KINDS)
 daily('days',list.map(p=>({name:NAMES[p],then:g[p].v1.days,now:g[p].v4.days})))}
by('how').addEventListener('change',looks);looks()

const between=(r,f=v=>pct(v))=>`${f(r.mid)} (${r.range.map(f).join(' to ')})`
const WHERE={always:'Left open 8 h',workday:'Workdays',visits:'15-min visits',glances:'3-min visits'}
function permits(){const w=by('place').value,of=v=>Object.fromEntries(D.holds.filter(x=>x.v===v&&x.h===w).map(x=>[x.p,x])),[a,b]=[of('v1'),of('v4')]
 stretches('permitcharts',ORDER.filter(p=>b[p]&&!['idle','rule'].includes(p)).map(p=>({name:NAMES[p],now:b[p].by.map(x=>x?.permits??0),then:a[p]?.by.map(x=>x?.permits??null),all:b[p].all.permits,before:a[p]?.all.permits})),w==='always'?'hour':'day')}
by('place').addEventListener('change',permits);permits()
const LINE=[['always','cash'],['workday','cash'],['visits','permits'],['visits','cash'],['glances','permits']]
grid('reach',['Player and hours','Waiting for','Moments','Middle purse','A safe line worth 5%','Another step worth 5%','Whole purse on the town'],LINE.flatMap(([w,k])=>['advice','careful'].map(p=>{const t=D.blocked[k].find(x=>x.hours===w&&x.player===p);return[`${NAMES[p]}, ${WHERE[w].toLowerCase()}`,k==='cash'?'cash':'permits',t.moments,money(t.cash),between(t.fineLine),between(t.other5),`+${pct(t.allTown)} in ${Math.round(t.townSteps)} steps`]})))
grid('ground2',['Player and hours','Meaningful, first audit','On new ground, first audit','Meaningful, now','On new ground, now'],['visits','glances'].flatMap(w=>['advice','careful','casual','enthusiast','optimizer','novice','spectator'].map(p=>{const {v1,v4}=D.checks[w][p];return[`${NAMES[p]}, ${WHERE[w].toLowerCase()}`,between(v1.good),between(v1.fresh),between(v4.good),between(v4.fresh)]})))
const WHO={nobody:'Nobody',advice:'Advice follower',casual:'Casual',novice:'Novice'}
grid('mend',['Who takes over','Hours','First audit: well again','Middle time','Now: well again','Middle time'],[['nobody','always'],['casual','always'],['novice','always'],['advice','always'],['nobody','visits'],['advice','visits']].map(([who,w])=>{const g=v=>D.recover.find(x=>x.v===v&&x.harm==='lines'&&x.who===who&&x.hours===w),c=x=>[`${x.healed} of ${x.n}`,x.played==null?'most never':`${mins(x.played)} of play`];return[WHO[who],w==='always'?'Left open 6 h':'15-min visits',...c(g('v1')),...c(g('v4'))]}))
by('kindsat').addEventListener('change',skill);
function skill(){const w=by('kindsat').value,x=v=>v>=1e4?`$${Math.round(v/1e3)}k`:money(Math.round(v/10)*10)
 grid('skilltable',['Player','Looks an hour','Presses an hour','New steps','Longest wait','End pace a minute','Ships late'],D.mastery.filter(m=>m.v==='v4'&&m.h===w&&m.p!=='idle').sort((a,b)=>a.looks-b.looks||a.rate[1]-b.rate[1]).map(m=>[NAMES[m.p],m.looks.toFixed(0),m.acts.toFixed(0),`${m.steps.mid.toFixed(1)} (${m.steps.range.map(v=>v.toFixed(1)).join(' to ')})`,mins(m.wait),`${x(m.rate[1])} (${x(m.rate[0])} to ${x(m.rate[2])})`,pct(m.late.mid)]))}
skill()
const STEP={'v1>v2':'Crews out, faster machines','v2>v3':'New advice and cards','v3>v4':'Fixes to time, saves and resting ports'}
function parts(){const w=by('partsat').value,get=(p,what,s)=>D.change.find(c=>c.h===w&&c.p===p&&c.what===what&&c.step===s),sign=(v,d)=>{const t=Math.abs(v).toFixed(d);return(Number(t)?v>0?'+':'−':'')+t},pt=v=>sign(100*v,0),n=v=>sign(v,1),x=v=>`×${(2**v).toFixed(2)}`,clear=c=>c.range[0]>0||c.range[1]<0
 const say=(c,f)=>{const t=`${f(c.mid)} (${c.range.map(f).join(' to ')})`;return clear(c)?t+' •':t}
 grid('parts2',['Player and version','Ships late, points','Time below 40%, points','New steps','End pace'],['spectator','casual','novice','advice','careful','enthusiast'].flatMap(p=>Object.keys(STEP).map(s=>[`${NAMES[p]}: ${STEP[s].toLowerCase()}`,say(get(p,'ships late',s),pt),say(get(p,'time below 40% reliability',s),pt),say(get(p,'new steps',s),n),say(get(p,'log2 pace at the end',s),x)])))}
by('partsat').addEventListener('change',parts);parts()
