import io,contextlib,sys
from multiprocessing import Pool
with contextlib.redirect_stdout(io.StringIO()):
  from company import curve,D
from laws import half
T,x,c,m=half('all35'); K=.05*D(x,c); KM=.05*D(m,curve('all35')[1](T)); L=1.8; P10=63*K; C=P10/81
X,cap,*_=curve('all35'); START=.05*D(194,3200)
DT=.05; tab=[.05*D(X(i*DT/L),cap(i*DT/L)) if i else START for i in range(4000)]
G=lambda a: tab[min(3999,int(a/DT+.5))]
Kk=3.035
quad=lambda n:75e3 if n==1 else C*n*n
powr=lambda n:75e3*n**Kk
FOUND=[75e3,2e6,8e6,30e6,75e6]; now=lambda n:FOUND[n-1] if n<=5 else 30e6*n
H=T*L/2
def camp(a):
  name,P,mode,b,kind,upto=a
  t=2.;ages=[2.,0.];dates=[0,2.];purse=0
  while len(ages)<upto and t<6000:
    n=len(ages)
    if mode=='all': ages=[q+DT for q in ages]
    elif mode=='new first': # newest up to halfway, then the oldest unfinished
      i=next((i for i in range(n-1,-1,-1) if ages[i]<H),None)
      if i is None: i=next((i for i in range(n) if ages[i]<2*H),0)
      ages[i]+=DT
    elif mode=='old first':
      i=next((i for i in range(n) if ages[i]<2*H),0); ages[i]+=DT
    else: ages[0]+=DT
    dev=sum(q>=H for q in ages)
    inc=sum(G(q) for q in ages)
    p=P(n)
    if kind=='discount': p*=(1+b)**(n-dev) if n>1 else 1
    if kind=='bonus': inc*=(1+b)**dev; p*=(1+b)**n if n>1 else 1
    if kind=='owned': inc*=(1+b)**n; p*=(1+b)**n if n>1 else 1
    purse+=inc*DT;t+=DT
    if purse>=p: purse-=p;ages.append(0.);dates.append(t)
  return name,mode,dates
def wait(P,n,oth,dev,b=0,kind=None):
  purse=0;t=0;dt=.02
  while t<3000:
    d=n-1+(1 if dev and t>=H else 0); i=(n-1)*oth+(G(t) if dev else START); p=P(n)
    if kind=='discount':p*=(1+b)**(n-d)
    if kind=='bonus':i*=(1+b)**d;p*=(1+b)**n
    if kind=='owned':i*=(1+b)**n;p*=(1+b)**n
    if purse>=p:return t
    purse+=i*dt;t+=dt
if __name__=='__main__':
  print('halfway %.1f days, grown %.1f days (slowed x%.1f); c=$%.0fk'%(H,2*H,L,C/1e3))
  ns=[1,2,3,4,5,6,7,8,9,10,11,24,49]
  print('square law: price M',' '.join('%.3g'%(quad(n)/1e6) for n in ns),'| wait all halfway',' '.join('%.2g'%(quad(n)/K/n) for n in ns))
  J=[(l,P,mode,b,k,u) for l,P,b,k,u in [('now',now,0,None,12),('cube',powr,0,None,12),('square',quad,0,None,12),('square, +10% per port OWNED',quad,.1,'owned',12),('square, +25% per undeveloped',quad,.25,'discount',12),('square, +50% per undeveloped',quad,.5,'discount',12),('square, bonus 15% per DEVELOPED',quad,.15,'bonus',12)] for mode in ('all','new first','old first','rush')]
  J+=[('to 50: '+l,P,mode,b,k,50) for l,P,b,k in [('square',quad,0,None),('square, +50% per undeveloped',quad,.5,'discount')] for mode in ('all','new first')]
  if True:
    for name,mode,d in map(camp,J):
      f=lambda n:'%.0f(gap %.1f)'%(d[n-1],d[n-1]-d[n-2]) if len(d)>=n else 'never'
      print('%-34s %-10s'%(name,mode),' '.join('%6.1f'%v for v in d[1:12]) if not name.startswith('to 50') else '10 %s 25 %s 50 %s'%(f(10),f(25),f(50)))
  print('wait for the next, newest port left alone -> grown; others halfway | others grown')
  for l,P,b,k in [('now',now,0,None),('cube',powr,0,None),('square',quad,0,None),('square +10% per OWNED',quad,.1,'owned'),('square +25% per undeveloped',quad,.25,'discount'),('square +50% per undeveloped',quad,.5,'discount'),('square bonus 15% per DEVELOPED',quad,.15,'bonus')]:
    print('  %-32s'%l,'  '.join('port %d: %s'%(n+1,' | '.join('%.1f->%.1f (%.0f%%)'%(a,z,100-100*z/a) for a,z in [(wait(P,n,o,False,b,k),wait(P,n,o,True,b,k)) for o in (K,KM)])) for n in (2,4,9)))
  import json
  # takings of a port by its halfway and grown points
  r=json.load(open('curves/c-all35.json')); dd=r['daily']; print('cumulative takings by calculated day',[round(sum(z['gross']+z['night'] for z in dd[:i])/1e6,1) for i in range(1,8)],'half at',T/2,'grown',T)
