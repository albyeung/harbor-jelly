import json,math,bisect,random
from arch import load,q
random.seed(1)
def curve(n):
  c=json.load(open('curves/c-%s.json'%n)); H=float(c['hours'])*60
  ts=[r['t']/H for r in c['rows']]; ys=[r['pays'] for r in c['rows']]; pb=[r['payback'] for r in c['rows']]
  d=c['daily']; cr=[x['cap']/x['close'] for x in d]
  start=194
  def X(day): 
    i=bisect.bisect_right(ts,day)-1; return ys[i] if i>=0 else start
  def cap(day):
    i=max(0,min(len(cr)-1,int(round(day))-1)); return cr[i]*X(day) if day>=1 else max(3200,0)
  return X,cap,ts,ys,pb
def D(x,cap,H=3.5): return H*60*x+240*min(x,cap)      # takings of one port in a calendar day
# --- how fast is the calculation against real play (8 h days)?
R=load('workday')
print('== stretch: day in the calculation at which it reaches what players had at the close of days 1-3 (8 h days)')
for n,ps in (('all8',('enthusiast','optimizer')),('quay8',('advice','careful'))):
  X,cap,ts,ys,_=curve(n)
  for p in ps:
    out=[]
    for d in (1,2,3):
      v=q([next(z for z in r['samples'] if z['played']>=d*8*3600-1)['rate'] for r in R if r['plan']['player']==p],.5)*1.0
      t=next((t for t,y in zip(ts,ys) if y>=v),None); out.append('%.0f at %.2f -> x%.2f'%(v,t or -1,d/t if t else -1))
    print('  ',n,p,out)
# --- port 2 with 3, 3.5, 4 h a day, from the runs left open
A=load('always')
print('== port 2 by the end of day 2: takings needed $1.5M (company 5% = $75k)')
for p in ('advice','careful','casual','enthusiast','optimizer'):
  for H in (3,3.5,4):
    lo=[];hi=[]
    for r in A:
      if r['plan']['player']!=p: continue
      S=r['samples']; t=[z['played']/3600 for z in S]; E=[z['earned'] for z in S]; f=[z['rate'] for z in S]
      at=lambda h:E[min(len(E)-1,max(0,round(h*12)-1))]
      ra=f[round(H*12)-1]; night=240*min(ra,3200)
      e1=at(H); e2=e1+night
      a=at(min(8,2*H))-e1+max(0,2*H-8)*60*f[-1]
      pos=next((x for x,e in zip(t,E) if e>=e2),8); end=pos+H
      b=at(min(8,end))-at(pos)+max(0,end-8)*60*max(f[-1],0)
      lo.append(e2+a);hi.append(e2+max(a,b))
    n2=lambda v:'%2d/%d'%(sum(x>=1.5e6 for x in v),len(v))
    print('  %-10s %sh  company $k low %.0f (%.0f-%.0f) reach %s | high %.0f (%.0f-%.0f) reach %s'%(p,H,q(lo,.5)*.05/1e3,min(lo)*.05/1e3,max(lo)*.05/1e3,n2(lo),q(hi,.5)*.05/1e3,min(hi)*.05/1e3,max(hi)*.05/1e3,n2(hi)))
# --- reference curves, 3.5 h a day
L=1.6
print('== one port of the smallest size, 3.5 h a day, calculated and slowed x%.1f'%L)
refs={}
for n,lab in (('quay35','advice only (quay)'),('all35','quay+goods+town')):
  X,cap,ts,ys,pb=curve(n)
  for d in (.5,1,2,3,4,5,6,8,10,12,16,24,40): print('  ',lab,'day',d,'$%.1fk/min'%(X(d/L)/1e3),'takings/day $%.2fM'%(D(X(d/L),cap(d/L))/1e6),'company/day $%.0fk'%(.05*D(X(d/L),cap(d/L))/1e3))
  # maturity: last step before one that takes over P hours of running to pay back
  for P in (50,100,200,400):
    i=next((i for i,x in enumerate(pb) if x>P and i>20 and ts[i]>0.5),len(pb)-1)
    T=ts[i-1]*L; h=T/2/L
    k=.05*D(X(h),cap(h)); km=.05*D(X(T/L),cap(T/L))
    print('   mature= steps paying back within %dh: T=%.1f days, income there $%.0fk/min; HALF at %.1f days: $%.1fk/min, company/day half $%.0fk mature $%.0fk ; 9 ports x 7 days = $%.1fM ; today port 10 ($270M) takes %.0f days half, %.0f mature'%(P,T,X(T/L)/1e3,T/2,X(h)/1e3,k/1e3,km/1e3,63*k/1e6,270e6/9/k,270e6/9/km))
