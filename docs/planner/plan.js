// The planner's sums. A port has one line for each kind of ship: what it carries in, what it carries out (either may be nothing: -1), and how many come an hour.
// No good goes on two kinds of ship, so what a line earns never depends on the other lines: they only share the points.
const M=require('./model.js'),{CARGO,H,K,N,RULES,SHIPS,CUS,TUG}=M,FULL=1.02,FIT=.985,TOP=48
const KIND=SHIPS.map((_,s)=>CARGO.map((_,c)=>c).filter(c=>CARGO[c].ship===s)),PAIRS=KIND.map(L=>{const o=[];for(const a of [-1,...L])for(const b of [-1,...L])if(a!==b)o.push([a,b]);return o})
// port, news, points, slots: kinds of ship at most, others: loads the company's other ports trade, pairs: only these goods for each kind.
function ctx(port,news=M.CALM,o={}){const oth=o.others;return{port,news,points:o.points??28,slots:o.slots??K,full:o.full,top:o.top,pairs:o.pairs,others:oth||{in:Array(N).fill(0),out:Array(N).fill(0)},mult:port.need.map((v,d)=>v*news.need[d])}}
const earn=(x,a,b,n)=>{const s=M.kindOf([a,b]),big=M.bigOf(x.port,x.news,s);return n*((a>=0?big*M.net(x.port,x.news,0,a,n,x.others.in[a]):0)+(b>=0?big*M.net(x.port,x.news,1,b,n,x.others.out[b]):0)-M.gasOf(x.port,x.news,s))}
const rev=(x,l)=>l.reduce((v,y)=>v+(y[2]?earn(x,...y):0),0)
function load(x,l){const w=Array(H).fill(0);for(const y of l)if(y[2]){const s=M.kindOf(y),big=M.bigOf(x.port,x.news,s);for(let d=0;d<H;d++)w[d]+=y[2]*M.takes(s,y[0],y[1],big,d)*x.mult[d]}return w}
// Fewest points that can do so much work, read from a table because it is asked millions of times.
let ASK=null,asked=-1;const G=128,table=()=>{if(asked!==RULES.team){asked=RULES.team;ASK=new Uint8Array(G*400);let v=0;for(let i=0;i<ASK.length;i++){while(M.can(v)*FULL<i/G-1e-9&&v<250)v++;ASK[i]=v}}return ASK}
const cost=(w)=>table()[Math.ceil(w*G-1e-6)],points=(w)=>w.map(cost)
// Every line worth thinking about, for each kind of ship: what it earns and what it takes. Near the best that so many points can do, give or take what rounding to whole points can cost.
function* offers(x,room){const T=x.points,most=M.can(T)*FULL,near=room??2.2,out=[];for(let s=0;s<K;s++){const L=[],big=M.bigOf(x.port,x.news,s),prs=x.pairs?x.pairs.filter(y=>M.kindOf(y)===s):PAIRS[s];for(const [a,b] of prs){if(x.full&&(a<0||b<0))continue;const one=Array.from({length:H},(_,d)=>M.takes(s,a,b,big,d)*x.mult[d]);let was=0,tot=one.reduce((p,q)=>p+q,0);for(let n=1;n<=(x.top||TOP);n++){const v=earn(x,a,b,n);if(v<=was||n*tot>most)break;was=v;L.push({a,b,n,v,t:n*tot,w:one})}}
  L.sort((p,q)=>p.t-q.t);const best=[];let m=0;for(const o of L){m=Math.max(m,o.v);best.push(m)}let j=0;out.push(L.filter((o)=>{while(j<L.length&&L[j].t<o.t-near)j++;return o.v>=(j?best[j-1]:0)}).sort((p,q)=>q.v-p.v));yield}return out}
// Whole ships, exact two kinds at a time: start somewhere, then try every pair of lines for two kinds together until nothing helps.
function* most_(x,o={}){const A=table(),O=yield* offers(x,o.room),T=x.points,MOST=M.can(T)*FULL,r=M.rng(o.seed??5),found=new Map(),base=new Float64Array(H),mid=new Float64Array(H),pay=new Int32Array(H);let work=0
 for(const L of O)for(const y of L)if(!y.d){y.d=[...y.w.keys()].filter(d=>y.w[d]>0).sort((a,b)=>y.w[b]-y.w[a]);y.g=Float64Array.from(y.d,d=>y.w[d]*y.n)}
 const fit=(cur)=>{let p=0;for(let d=0;d<H;d++){let v=0;for(const y of cur)if(y)v+=y.n*y.w[d];p+=A[Math.ceil(v*G-1e-6)]}return p},val=(cur)=>cur.reduce((v,y)=>v+(y?y.v:0),0),count=(cur)=>cur.reduce((v,y)=>v+(y?1:0),0)
 const mix=()=>{const a=[...Array(K).keys()];for(let i=K-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};let tip=null,tv=-1 // the best so far: every other run starts from it, with two or three kinds of ship thrown out
 for(let run=0;run<(o.runs??10);run++){const kick=tip&&run%2,ord=mix();let cur=kick?tip.slice():Array(K).fill(null);if(kick){let left=2+Math.floor(r()*2);for(const s of ord)if(cur[s]&&left-->0)cur[s]=null}for(const s of ord){if(cur[s])continue;const L=O[s];for(let k=0;k<12&&L.length;k++){const y=L[Math.floor(r()*L.length)],q=cur.slice();q[s]=y;if((run%4>1?y.t<T/3:true)&&fit(q)<=T&&count(q)<=x.slots){cur=q;break}}}
  let v=val(cur);for(let go=true;go;){go=false;for(let i=0;i<K;i++)for(let j=i+1;j<K;j++){let rest=0,cnt=0,rt=0;base.fill(0);cur.forEach((y,s)=>{if(y&&s!==i&&s!==j){rest+=y.v;rt+=y.t;cnt++;for(let d=0;d<H;d++)base[d]+=y.n*y.w[d]}});let bv=v+1e-6,bp=null;const cap=MOST-rt,sl=x.slots-cnt
    const best=O[j].length?O[j][0].v:0;for(const p of [null,...O[i]]){if(p){if(rest+p.v+best<=bv)break;if(sl<1||p.t>cap)continue}else if(rest+best<=bv)continue;let floor=0;for(let d=0;d<H;d++){mid[d]=base[d]+(p?p.n*p.w[d]:0);floor+=pay[d]=A[Math.ceil(mid[d]*G-1e-6)]}if(floor>T)continue;const pv=rest+(p?p.v:0),pt=p?p.t:0;if(pv>bv){bv=pv;bp=[p,null]}if(sl<(p?2:1))continue
     for(const q of O[j]){if(pv+q.v<=bv)break;if(q.t+pt>cap)continue;work++;let z=floor;const e=q.d,g=q.g;for(let k=0;k<e.length&&z<=T;k++){const d=e[k];z+=A[Math.ceil((mid[d]+g[k])*G-1e-6)]-pay[d]}if(z<=T){bv=pv+q.v;bp=[p,q]}}if(work>40000){work=0;yield}}
    if(bp){cur=cur.slice();cur[i]=bp[0];cur[j]=bp[1];v=val(cur);go=true}}}
  if(v>tv){tv=v;tip=cur}const key=cur.map(y=>y?`${y.a},${y.b},${y.n}`:'').join('|');if(!found.has(key))found.set(key,{l:cur.filter(Boolean).map(y=>[y.a,y.b,y.n]),v})}
 const all=[...found.values()].sort((a,b)=>b.v-a.v);for(const p of all){p.l.sort((a,b)=>b[2]-a[2]);p.lv=points(load(x,p.l))}return{l:all[0].l,lv:all[0].lv,profit:all[0].v,all}}
const run=(it)=>{for(;;){const z=it.next();if(z.done)return z.value}},most=(x,o)=>run(most_(x,o))
// Points left over go to the part that is fullest.
function deal(x,l,total=x.points){const w=load(x,l),lv=points(w);let left=total-lv.reduce((a,b)=>a+b,0);for(;left>0;left--){let d=0;for(let z=0;z<H;z++)if(w[z]/M.can(lv[z])>w[d]/M.can(lv[d])||!lv[d]&&lv[z])d=z;lv[d]++}return lv}
// The best plan that also holds up when it is played: the best on paper is now and then so tight that ships arriving close together keep breaking its run.
function* solid_(x,o={}){const m=yield* most_(x,o),top=RULES.most,Q=o.hours??10,tried=new Set();let b=null
 function* test(l){const key=l.map(y=>y.join()).sort().join('|');if(!l.length||tried.has(key))return;tried.add(key);const paper=rev(x,l),lv=deal(x,l);if(b&&b.made>=paper*FIT)return;let v=0;for(const s of [11,12]){const st=M.newPort(s*77),plan={lv,l};st.run=RULES.full;let c=0;for(let h=0;h<336+Q*168;h++){if(h===336)c=st.cash;M.step(st,x.port,plan,x.news,x.others);if(h%150===149)yield}v+=(st.cash-c)/Q/top/2/(x.port.city||1)}if(!b||v>b.made)b={l,lv,paper,made:v}}
 const fine=()=>b&&b.made>b.paper*.965;for(const p of m.all.slice(0,5)){yield* test(p.l);if(fine())break;for(let k=0;k<p.l.length&&!fine();k++)yield* test(p.l.map((y,j)=>[y[0],y[1],y[2]-(j===k?1:0)]).filter(y=>y[2]>0));if(fine())break}
 return{l:b.l.slice().sort((a,c)=>c[2]-a[2]),lv:b.lv,paper:b.paper,made:b.made,tests:tried.size}}
const solid=(x,o)=>run(solid_(x,o))
// How many ships of each line the points hold, goods as they are.
function fill(x,lv,goods){let l=goods.map(([a,b])=>[a,b,0]),v=0;const fits=(q)=>load(x,q).every((w,d)=>w<=M.can(lv[d])*FULL+1e-9);for(let go=true;go;){go=false;let top=v+1e-6,tq=null;const tryq=(q)=>{if(q.some(y=>y[2]<0)||!fits(q))return;const w=rev(x,q);if(w>top){top=w;tq=q}};for(let a=0;a<l.length;a++){for(const m of [1,2,-1])tryq(l.map((y,k)=>[y[0],y[1],y[2]+(k===a?m:0)]));for(let b=0;b<l.length;b++)if(a!==b)for(const m of [1,2])tryq(l.map((y,k)=>[y[0],y[1],y[2]+(k===a?1:k===b?-m:0)]))}if(tq){l=tq;v=top;go=true}}return{l,lv:lv.slice(),profit:v}}
const id=(c)=>c<0?'nothing':CARGO[c].id,show=(p)=>p.l.map(([a,b,n])=>`${n} ${id(a)}>${id(b)}`).join(', ')+` | ${p.lv.join(' ')} (${p.lv.reduce((a,b)=>a+b,0)})`
module.exports={ctx,earn,rev,load,points,deal,fill,most,most_,solid,solid_,run,show,KIND,PAIRS}
