// Small charts in plain SVG. Every one has a hover readout and a table beneath it.
const NS='http://www.w3.org/2000/svg'
const el=(tag,at={},...kids)=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);e.append(...kids.filter(k=>k!=null));return e}
const h=(tag,at={},...kids)=>{const e=document.createElement(tag);for(const k in at)k==='class'?e.className=at[k]:e.setAttribute(k,at[k]);e.append(...kids.filter(k=>k!=null));return e}
const money=x=>{const a=Math.abs(x),s=x<0?'−':'';return s+'$'+(a>=1e9?(a/1e9).toFixed(1)+'B':a>=1e6?(a/1e6).toFixed(a>=1e7||!(a%1e6)?0:1)+'M':a>=1e4?Math.round(a/1e3)+'k':a>=1e3?(a/1e3).toFixed(a%1e3?1:0)+'k':Math.round(a))}
const pct=(x,d=0)=>(x<0?'−':x>0&&d===1?'+':'')+Math.abs(100*x).toFixed(d)+'%'
const mins=m=>m==null?'not reached':m<100?Math.round(m)+' min':(m/60).toFixed(1)+' h'
const tip=h('div',{class:'tip',role:'status'});document.body.append(tip)
function show(ev,title,rows){tip.replaceChildren(h('b',{},title),...rows.map(([v,k,c])=>h('div',{},c?h('i',{style:`background:var(${c})`}):null,h('strong',{},v),h('span',{},k))));tip.style.display='block'
 const r=ev.type==='focus'?ev.target.getBoundingClientRect():null,x=r?r.right:ev.clientX,y=r?r.top:ev.clientY,w=tip.offsetWidth,g=tip.offsetHeight
 tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x+14))+'px';tip.style.top=Math.max(8,Math.min(innerHeight-g-8,y-g-10))+'px'}
const hide=()=>{tip.style.display='none'}
const hot=(e,title,rows)=>{e.setAttribute('tabindex',0);e.setAttribute('role','img');e.setAttribute('aria-label',title+': '+rows.map(r=>r[0]+' '+r[1]).join(', '));e.addEventListener('pointermove',ev=>show(ev,title,rows));e.addEventListener('pointerleave',hide);e.addEventListener('focus',ev=>show(ev,title,rows));e.addEventListener('blur',hide);return e}
const table=(head,rows)=>h('details',{},h('summary',{},'Show the figures as a table'),h('div',{class:'scroll'},h('table',{},h('thead',{},h('tr',{},...head.map(t=>h('th',{},t)))),h('tbody',{},...rows.map(r=>h('tr',{},...r.map((t,i)=>h(i?'td':'th',{},String(t)))))))))
const legend=items=>h('div',{class:'legend'},...items.map(([n,c,line])=>h('span',{},h('i',{class:line?'line':'',style:`background:var(${c})`}),n)))
const put=(id,...kids)=>document.getElementById(id).append(...kids)
const svg=(w,hh,label)=>el('svg',{viewBox:`0 0 ${w} ${hh}`,role:'group','aria-label':label})
const text=(x,y,t,at={})=>{const e=el('text',{x,y,...at});e.textContent=t;return e}
const hour=x=>x==null||x===Infinity?'not reached':x<1?`${Math.round(x*60)} min`:x<48?`${x.toFixed(1)} h`:`${(x/24).toFixed(1)} days`
const NAMES={idle:'Idle control',spectator:'Spectator',casual:'Casual',rule:'Test-suite rule',advice:'Advice follower',careful:'Careful advice follower',novice:'Novice',enthusiast:'Enthusiast',optimizer:'Optimizer',expansionist:'Expansionist',fleet:'Fleet specialist'}
const ORDER=Object.keys(NAMES)
const VNAMES={v1:'First audit',v2:'Crews out',v3:'New advice',v4:'Baseline now'}

// Two marks a row: how it was at the first audit and how it is now, each with the middle half of its runs.
function pairs(id,rows,{fmt,label,max,ticks,head,left=185,W=760}){
 const R=150,H=rows.length*36+36,X=v=>left+(W-left-R)*Math.min(max,v)/max,s=svg(W,H,label)
 for(const t of ticks)s.append(el('line',{x1:X(t),x2:X(t),y1:4,y2:H-28,class:'grid'}),text(X(t),H-10,fmt(t),{class:'tick','text-anchor':'middle'}))
 rows.forEach((r,i)=>{const y=22+i*36,g=el('g',{class:'row'});g.append(el('rect',{x:0,y:y-18,width:W,height:36,class:'hit'}),text(left-12,y+4,r.name,{class:'lab','text-anchor':'end'}))
  for(const [m,dy,c,k] of [[r.then,-6,'was','wasline'],[r.now,6,'now','span']]){if(!m)continue;const [a,b,z]=m.q;if(a!=null){g.append(el('line',{x1:X(a),x2:X(z??max),y1:y+dy,y2:y+dy,class:k}));if(z==null)g.append(el('path',{d:`M${X(max)-1},${y+dy-4}l6,4l-6,4`,class:'more'}))}if(b!=null)g.append(el('circle',{cx:X(b),cy:y+dy,r:5,class:c}))}
  g.append(text(W-R+16,y-2,r.then?`${r.then.q[1]==null?'–':fmt(r.then.q[1])} (${pct(r.then.share)})`:'',{class:'tick'}),text(W-R+16,y+12,r.now?`${r.now.q[1]==null?'–':fmt(r.now.q[1])} (${pct(r.now.share)})`:'',{class:'val'}))
  hot(g,r.name,r.tip);s.append(g)})
 document.getElementById(id).replaceChildren(s,table(head,rows.map(r=>r.row)))
}
// Each row is a whole, split into parts, for the first audit and for now.
function split(id,rows,keys){
 const W=760,left=250,R=70,H=rows.length*24+Math.ceil(rows.length/2)*8+30,s=svg(W,H,'What check-ins led to'),X=v=>left+(W-left-R)*v
 for(const t of [0,.25,.5,.75,1])s.append(el('line',{x1:X(t),x2:X(t),y1:4,y2:H-26,class:'grid'}),text(X(t),H-8,pct(t),{class:'tick','text-anchor':'middle'}))
 rows.forEach((r,i)=>{const y=8+i*24+Math.floor(i/2)*8,g=el('g',{class:'row'});let x=0;g.append(el('rect',{x:0,y:y-2,width:W,height:24,class:'hit'}))
  if(!(i%2))g.append(text(0,y+14,r.player,{class:'name'}));g.append(text(left-10,y+14,r.version,{class:'tick','text-anchor':'end'}))
  keys.forEach(([,c],k)=>{const v=r.parts[k];if(v>.003)g.append(el('rect',{x:X(x)+1,y:y+1,width:Math.max(1,X(x+v)-X(x)-2),height:17,rx:2,style:`fill:var(${c})`}));x+=v})
  g.append(text(W-R+10,y+14,pct(r.good),{class:'val'}));hot(g,`${r.player}, ${r.version.toLowerCase()}`,[...keys.map(([n,c],k)=>[pct(r.parts[k]),n,c]),[pct(r.good),'meaningful']]);s.append(g)})
 document.getElementById(id).replaceChildren(legend(keys),s,table(['Player','Version',...keys.map(k=>k[0]),'Meaningful','95% range'],rows.map(r=>[r.player,r.version,...r.parts.map(v=>pct(v)),pct(r.good),`${pct(r.range[0])} to ${pct(r.range[1])}`])))
}
// Share of check-ins that led somewhere, day by day, then and now.
function daily(id,data){
 const box=h('div',{class:'panels'}),W=250,H=150,L=36,R=10,T=26,B=24,X=i=>L+(W-L-R)*i/4,Y=v=>T+(H-T-B)*(1-v)
 for(const p of data){const s=svg(W,H,p.name);s.append(text(0,14,p.name,{class:'name'}))
  for(const t of [0,.5,1])s.append(el('line',{x1:L,x2:W-R,y1:Y(t),y2:Y(t),class:'grid'}),text(L-6,Y(t)+4,pct(t),{class:'tick','text-anchor':'end'}))
  s.append(el('path',{d:'M'+p.then.map((v,i)=>`${X(i)},${Y(v)}`).join('L'),class:'old'}),el('path',{d:'M'+p.now.map((v,i)=>`${X(i)},${Y(v)}`).join('L'),class:'mid'}))
  for(let i=0;i<5;i++){const g=el('g',{class:'row'});g.append(el('line',{x1:X(i),x2:X(i),y1:T,y2:H-B,class:'hair'}),el('circle',{cx:X(i),cy:Y(p.now[i]),r:3.5,class:'now'}),el('rect',{x:X(i)-(W-L-R)/8,y:T,width:(W-L-R)/4,height:H-T-B,fill:'transparent'}));hot(g,`${p.name}, day ${i+1}`,[[pct(p.now[i]),'now','--c1'],[pct(p.then[i]),'first audit']]);s.append(g,text(X(i),H-7,i?i+1:'Day 1',{class:'tick','text-anchor':'middle'}))}
  box.append(s)}
 document.getElementById(id).replaceChildren(box,table(['Player','Version','Day 1','2','3','4','5'],data.flatMap(p=>[[p.name,'First audit',...p.then.map(v=>pct(v))],[p.name,'Baseline now',...p.now.map(v=>pct(v))]])))
}
// One small chart a player: the share of the time something held, stretch by stretch, now and at the first audit.
function stretches(id,data,unit){
 const box=h('div',{class:'panels'}),W=250,H=150,L=36,R=10,T=26,B=24,n=data[0].now.length,X=i=>L+(W-L-R)*(i+.5)/n,Y=v=>T+(H-T-B)*(1-v)
 const path=(v,c)=>el('path',{d:v.map((y,i)=>y==null?'':`${i&&v[i-1]!=null?'L':'M'}${X(i)},${Y(y)}`).join(''),class:c})
 for(const p of data){const s=svg(W,H,p.name);s.append(text(0,14,p.name,{class:'name'}))
  for(const t of [0,.5,1])s.append(el('line',{x1:L,x2:W-R,y1:Y(t),y2:Y(t),class:'grid'}),text(L-6,Y(t)+4,pct(t),{class:'tick','text-anchor':'end'}))
  if(p.then)s.append(path(p.then,'old'));s.append(path(p.now,'mid'))
  for(let i=0;i<n;i++){const g=el('g',{class:'row'});g.append(el('line',{x1:X(i),x2:X(i),y1:T,y2:H-B,class:'hair'}),el('circle',{cx:X(i),cy:Y(p.now[i]),r:3.5,class:'now'}),el('rect',{x:X(i)-(W-L-R)/n/2,y:T,width:(W-L-R)/n,height:H-T-B,fill:'transparent'}));hot(g,`${p.name}, ${unit} ${i+1}`,[[pct(p.now[i]),'now','--c1'],...(p.then?[[p.then[i]==null?'–':pct(p.then[i]),'first audit']]:[])]);s.append(g,text(X(i),H-7,i?i+1:unit==='hour'?'Hour 1':'Day 1',{class:'tick','text-anchor':'middle'}))}
  box.append(s)}
 document.getElementById(id).replaceChildren(box,table(['Player','Version',...data[0].now.map((_,i)=>`${unit} ${i+1}`),'Whole run','95% range'],data.flatMap(p=>[p.then?[p.name,'First audit',...p.then.map(v=>v==null?'–':pct(v)),pct(p.before.mid),p.before.range.map(v=>pct(v)).join(' to ')]:null,[p.name,'Baseline now',...p.now.map(v=>pct(v)),pct(p.all.mid),p.all.range.map(v=>pct(v)).join(' to ')]].filter(Boolean))))
}
const grid=(id,head,rows)=>document.getElementById(id).replaceChildren(h('div',{class:'scroll'},h('table',{class:'plain'},h('thead',{},h('tr',{},...head.map(t=>h('th',{},t)))),h('tbody',{},...rows.map(r=>h('tr',{},...r.map((t,i)=>h(i?'td':'th',i?{class:'num'}:{},String(t)))))))))
