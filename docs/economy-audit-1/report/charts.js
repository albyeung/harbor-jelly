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

// One small panel for each player: the middle line and the band from the 10th to the 90th centile.
function panels(id,data){
 const box=h('div',{class:'panels'}),W=250,H=170,L=42,R=10,T=26,B=24,lo=2.5,hi=6.7
 const y=v=>T+(H-T-B)*(1-(Math.log10(Math.max(v,10**lo))-lo)/(hi-lo)),X=t=>L+(W-L-R)*t/8
 for(const p of data){const s=svg(W,H,p.name+', takings over eight hours')
  for(const d of [3,4,5,6])s.append(el('line',{x1:L,x2:W-R,y1:y(10**d),y2:y(10**d),class:'grid'}),text(L-6,y(10**d)+4,money(10**d),{class:'tick','text-anchor':'end'}))
  for(const t of [0,2,4,6,8])s.append(text(X(t),H-7,t+(t===8?' h':''),{class:'tick','text-anchor':'middle'}))
  s.append(text(0,14,p.name,{class:'name'}))
  const P=p.points.filter(q=>q.t>0)
  s.append(el('path',{d:'M'+P.map(q=>`${X(q.t)},${y(q.hi)}`).join('L')+'L'+[...P].reverse().map(q=>`${X(q.t)},${y(q.lo)}`).join('L')+'Z',class:'band'}),el('path',{d:'M'+P.map(q=>`${X(q.t)},${y(q.mid)}`).join('L'),class:'mid'}))
  const hair=el('line',{y1:T,y2:H-B,class:'hair'}),dot=el('circle',{r:4,class:'dot'});s.append(hair,dot)
  const pad=el('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'transparent'});s.append(pad)
  pad.addEventListener('pointermove',ev=>{const b=s.getBoundingClientRect(),t=((ev.clientX-b.left)/b.width*W-L)/(W-L-R)*8,q=P.reduce((a,c)=>Math.abs(c.t-t)<Math.abs(a.t-t)?c:a)
   hair.setAttribute('x1',X(q.t));hair.setAttribute('x2',X(q.t));dot.setAttribute('cx',X(q.t));dot.setAttribute('cy',y(q.mid));s.classList.add('on');show(ev,`${p.name}, after ${mins(q.t*60)}`,[[money(q.mid),'middle run'],[money(q.hi),'90th centile'],[money(q.lo),'10th centile']])})
  pad.addEventListener('pointerleave',()=>{s.classList.remove('on');hide()});box.append(s)}
 const at=[.5,1,4,8]
 put(id,box,table(['Player',...at.map(t=>`After ${mins(t*60)}, middle (10th to 90th centile)`)],data.map(p=>[p.name,...at.map(t=>{const q=p.points.find(q=>Math.abs(q.t-t)<.01);return `${money(q.mid)} (${money(q.lo)} to ${money(q.hi)})`})])))
}
// A mark with a range for each row. `zero` draws a line at nothing.
function ranges(id,rows,{fmt,label,min,max,ticks,zero,left=210,W=760,head}){
 const H=rows.length*26+34,X=v=>left+(W-left-70)*(Math.min(max,Math.max(min,v))-min)/(max-min),s=svg(W,H,label)
 for(const t of ticks)s.append(el('line',{x1:X(t),x2:X(t),y1:4,y2:H-28,class:t===0&&zero?'axis':'grid'}),text(X(t),H-10,fmt(t),{class:'tick','text-anchor':'middle'}))
 rows.forEach((r,i)=>{const y=18+i*26,g=el('g',{class:'row'});g.append(el('rect',{x:0,y:y-13,width:W,height:26,class:'hit'}),text(left-12,y+4,r.name,{class:'lab','text-anchor':'end'}))
  if(r.mid!=null){const end=r.hi??max;g.append(el('line',{x1:X(r.lo),x2:X(end),y1:y,y2:y,class:'span'}));if(r.hi==null)g.append(el('path',{d:`M${X(max)-1},${y-5}l7,5l-7,5`,class:'more'}));g.append(el('circle',{cx:X(r.mid),cy:y,r:5,class:'dot2'}))}
  else if(r.lo!=null)g.append(el('line',{x1:X(r.lo),x2:X(max),y1:y,y2:y,class:'span'}),el('path',{d:`M${X(max)-1},${y-5}l7,5l-7,5`,class:'more'}))
  g.append(text(W-4,y+4,r.end??(r.mid==null?'–':fmt(r.mid)),{class:'val','text-anchor':'end'}));hot(g,r.name,r.tip);s.append(g)})
 const old=document.getElementById(id);old.replaceChildren(s,table(head,rows.map(r=>r.row)))
}
// Whole hours split into parts.
function shares(id,groups,keys){
 const box=h('div',{class:'panels two'});const W=370,L=30,T=26,B=24,H=200,bw=Math.min(24,(W-L)/8-8)
 for(const g of groups){const s=svg(W,H,g.name);s.append(text(0,14,g.name,{class:'name'}))
  for(const t of [0,.5,1])s.append(el('line',{x1:L,x2:W,y1:T+(H-T-B)*(1-t),y2:T+(H-T-B)*(1-t),class:'grid'}),text(L-4,T+(H-T-B)*(1-t)+4,pct(t),{class:'tick','text-anchor':'end'}))
  g.hours.forEach((o,i)=>{const x=L+8+i*(W-L)/g.hours.length;let y=H-B;const col=el('g',{class:'row'});for(const [k,,c] of keys){const v=o[k]??0,hh=v*(H-T-B);if(hh<.6)continue;y-=hh;col.append(el('rect',{x,y:y+1,width:bw,height:Math.max(.5,hh-2),style:`fill:var(${c})`,rx:1}))}
   col.append(el('rect',{x:x-6,y:T,width:bw+12,height:H-T-B,fill:'transparent'}));hot(col,`${g.name}, ${g.unit??'hour'} ${i+1}`,keys.map(([k,n,c])=>[pct(o[k]??0),n,c]));s.append(col,text(x+bw/2,H-7,i+1,{class:'tick','text-anchor':'middle'}))});box.append(s)}
 put(id,legend(keys.map(([,n,c])=>[n,c])),box,table(['Player and hour',...keys.map(k=>k[1])],groups.flatMap(g=>g.hours.map((o,i)=>[`${g.name}, ${i+1}`,...keys.map(([k])=>pct(o[k]??0))]))))
}
function scatter(id,rows,{W=760,H=330}={}){
 const L=52,R=14,T=12,B=40,x0=.6,x1=2,y0=-.6,y1=.6,X=v=>L+(W-L-R)*(v-x0)/(x1-x0),Y=v=>T+(H-T-B)*(y1-Math.min(y1,Math.max(y0,v)))/(y1-y0),s=svg(W,H,'Forecast on the card against the change in takings')
 for(const t of [-.5,-.25,0,.25,.5])s.append(el('line',{x1:L,x2:W-R,y1:Y(t),y2:Y(t),class:t?'grid':'axis'}),text(L-6,Y(t)+4,pct(t),{class:'tick','text-anchor':'end'}))
 for(const t of [.6,.8,1,1.2,1.4,1.6,1.8,2])s.append(text(X(t),H-20,pct(t),{class:'tick','text-anchor':'middle'}))
 s.append(text((L+W-R)/2,H-3,'Berths busy with the new line, as its card says before it is signed',{class:'tick','text-anchor':'middle'}))
 s.append(el('line',{x1:X(1),x2:X(1),y1:T,y2:H-B,class:'ref'}),text(X(1)-6,H-B-6,'Berths full',{class:'tick','text-anchor':'end'}))
 for(const r of rows){const g=el('g',{class:'row'});g.append(el('circle',{cx:X(r.then),cy:Y(r.rel),r:12,fill:'transparent'}),el('circle',{cx:X(r.then),cy:Y(r.rel),r:5,class:'dot2'}));if(r.rel>y1)g.append(text(X(r.then)+9,Y(y1)+4,pct(r.rel),{class:'tick'}));hot(g,`${r.line}, ${r.n}`,[[pct(r.rel,1),'change in takings'],[pct(r.then),'berths busy on the card'],[pct(r.late),'of ships late']]);s.append(g)}
 put(id,s,table(['Port','Line','Berths busy on the card','Change in takings','95% range','Ships late'],rows.map(r=>[r.n,r.line,pct(r.then),`${money(r.d)} (${pct(r.rel)})`,`± ${money(r.h)}`,pct(r.late)])))
}
function lines(id,series,{W=760,H=280,xs,xlab,max,step}){
 const L=52,R=150,T=12,B=40,X=i=>L+(W-L-R)*i/(xs.length-1),Y=v=>T+(H-T-B)*(1-v/max),s=svg(W,H,xlab)
 for(let t=0;t<=max;t+=step)s.append(el('line',{x1:L,x2:W-R,y1:Y(t),y2:Y(t),class:t?'grid':'axis'}),text(L-6,Y(t)+4,money(t),{class:'tick','text-anchor':'end'}))
 xs.forEach((x,i)=>s.append(text(X(i),H-20,x,{class:'tick','text-anchor':'middle'})));s.append(text((L+W-R)/2,H-3,xlab,{class:'tick','text-anchor':'middle'}))
 for(const q of series){s.append(el('path',{d:'M'+q.v.map((v,i)=>`${X(i)},${Y(v)}`).join('L'),class:'mid',style:`stroke:var(${q.c})`}));const e=q.v.length-1;s.append(el('circle',{cx:X(e),cy:Y(q.v[e]),r:4,style:`fill:var(${q.c})`,class:'ring'}),text(X(e)+10,Y(q.v[e])+4+(q.dy??0),q.name,{class:'lab'}))}
 xs.forEach((x,i)=>{const w=(W-L-R)/(xs.length-1),g=el('g',{class:'row'});g.append(el('line',{x1:X(i),x2:X(i),y1:T,y2:H-B,class:'hair'}),el('rect',{x:X(i)-w/2,y:T,width:w,height:H-T-B,fill:'transparent'}));hot(g,`Speed level ${x}`,series.map(q=>[money(q.v[i])+' an hour, '+pct(q.late[i])+' late',q.name,q.c]));s.append(g)})
 put(id,legend(series.map(q=>[q.name,q.c,1])),s,table(['Speed level',...series.map(q=>q.name+': takings an hour, ships late')],xs.map((x,i)=>[x,...series.map(q=>`${money(q.v[i])}, ${pct(q.late[i])}`)])))
}
