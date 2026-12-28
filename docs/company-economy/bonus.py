import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
  from rules import G,H,K,KM,START,DT,quad,C
# additive company-wide benefit b for each port that has reached halfway (and again when grown); price n^2, never touched by how developed ports are
def camp(b,mode,P=quad,upto=12,b2=0,comp=False,limit=8000):
  t=2.;ages=[2.,0.];d=[0,2.];purse=0
  while len(ages)<upto and t<limit:
    n=len(ages)
    if mode=='all': ages=[a+DT for a in ages]
    elif mode=='new first':
      i=next((i for i in range(n-1,-1,-1) if ages[i]<H),None)
      if i is None:i=next((i for i in range(n) if ages[i]<2*H),0)
      ages[i]+=DT
    else: ages[0]+=DT
    m=sum(a>=H for a in ages);m2=sum(a>=2*H for a in ages)
    f=(1+b)**m if comp else 1+b*m+b2*m2
    purse+=sum(G(a) for a in ages)*f*DT;t+=DT
    if purse>=P(n):purse-=P(n);ages.append(0.);d.append(t)
  return d
print('all n halfway, days of saving (square law fitted without the benefit), ports 3,5,7,10,12,25,50')
for lab,b,c in (('none',0,0),('+5% each',.05,0),('+10% each',.10,0),('+10% each, compounding',.10,1)):
  print('  %-24s'%lab,' '.join('%6.1f'%(quad(n)/K/n/((1+b)**n if c else 1+b*n)) for n in (2,4,6,9,11,24,49)))
print('  same with prices raised so that port 10 still takes 7 days: +5%% x%.2f, +10%% x%.2f'%(1+.05*9,1+.1*9)); 
for b in (.05,.1):
  k=1+b*9; print('   %d%%'%(b*100),' '.join('%6.1f'%(k*quad(n)/K/n/(1+b*n)) for n in (2,4,6,9,11,24,49)),'| nobody developed further than the start gains nothing')
def wait(n,oth,dev,b,k=1):
  p=quad(n)*k;purse=t=0;dt=.02
  while purse<p:
    m=n-1+(dev and t>=H); purse+=((n-1)*oth+(G(t) if dev else START))*(1+b*m)*dt;t+=dt
  return t
print('newest port left alone -> grown, others halfway')
for b in (0,.05,.1,.2): print('  +%d%%'%(b*100),'  '.join('port %d %.1f->%.1f (%.0f%%)'%(n+1,a,z,100-100*z/a) for n in (2,4,9) for a,z in [(wait(n,K,0,b,1+9*b),wait(n,K,1,b,1+9*b))]))
print('founding days 3..12')
for b in (0,.05,.1):
  P=lambda n,b=b: quad(n)*(1+9*b) if n>1 else 75e3
  for mode in ('all','new first','rush'): print('  +%d%% %-10s'%(b*100,mode),' '.join('%5.0f'%x for x in camp(b,mode,P)[2:]))
for b in (0,.05,.1):
  P=lambda n,b=b: quad(n)*(1+9*b) if n>1 else 75e3
  d=camp(b,'new first',P,50); print('  to 50, +%d%%: 25 at day %.0f, 50 at %.0f, last gap %.1f'%(b*100,d[24],d[49],d[49]-d[48]))
