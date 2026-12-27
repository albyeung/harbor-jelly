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
