import math,json,sys,io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
  from company import curve,D
SIZE=dict(all35=1,amber=1.4,rotterdam=1.75,yokohama=2.45,losangeles=2.1,shanghai=2.95)
def half(n,P=100):
  X,cap,ts,ys,pb=curve(n)
  i=next((i for i,x in enumerate(pb) if x>P and i>20 and ts[i]>.5),len(pb)-1); T=ts[i-1]
  return T,X(T/2),cap(T/2),X(T)
if __name__=='__main__':
  print('== every kind of port, 3.5 h a day; per unit of size; calculated days (not slowed)')
  for n,s in SIZE.items():
    T,x,c,m=half(n); print('  %-10s size %.2f  T %.1f d  half income/size %.1fk (cap %.1fk)  mature/size %.1fk  company/day at half per size $%.0fk'%(n,s,T,x/s/1e3,c/s/1e3,m/s/1e3,.05*D(x,c)/s/1e3))
  T,x,c,m=half('all35'); K=.05*D(x,c); KM=.05*D(m,59.7e3*0+curve('all35')[1](T))
  for H in (3,3.5,4): print('  H=%s: company per half port per day $%.0fk, 9 ports 7 days $%.1fM'%(H,.05*D(x,c,H)/1e3,63*.05*D(x,c,H)/1e6))
  P2=75e3; P10=63*K
  k=math.log(P10/P2)/math.log(9); r=(P10/P2)**(1/8)
  print('K %.0fk  P10 %.1fM  power k %.3f  exponential r %.3f'%(K/1e3,P10/1e6,k,r))
  FOUND=[75e3,2e6,8e6,30e6,75e6]
  cur=lambda n: FOUND[n-1] if n<=5 else 30e6*n
  b=.10; g=1.15
  kb=math.log(P10*(1+b)**8/P2)/math.log(9)
  geo=lambda n:(g**n-1)/(g-1)
  Pg10=7*K*geo(9); kg=math.log(Pg10/P2/g**9)/math.log(9)
  laws={
   'now':(cur,lambda n:n),
   'power n^k':(lambda n:P2*n**k,lambda n:n),
   'cube n^3':(lambda n:P2*n**3,lambda n:n),
   'exponential r':(lambda n:P2*r**(n-1),lambda n:n),
   'exp + 10% all ports':(lambda n:P2*(r*1.1)**(n-1),lambda n:n*1.1**(n-1)),
   'exp 1.3, P10 only':(lambda n:P10*1.3**(n-9),lambda n:n),
   'exp 1.3 + 15% all':(lambda n:P10*1.15**8*1.3**(n-9),lambda n:n*1.15**(n-1)),
   'power + 10% all ports':(lambda n:P2*n**kb,lambda n:n*(1+b)**(n-1)),
   'power, each port 15% bigger':(lambda n:P2*n**kg*g**n,geo),
  }
  ns=[1,2,3,4,5,6,7,8,9,10,11,24,49]
  print('== days of saving for the (n+1)th port with all n halfway, purse empty;  port no.:',[n+1 for n in ns]); print('   kb %.2f kg %.2f'%(kb,kg))
  for l,(P,I) in laws.items(): print('  %-28s'%l,' '.join('%8.3g'%(P(n)/(K*I(n))) for n in ns))
  print('  price, power: ',' '.join('%.3g'%(P2*n**k/1e6) for n in ns),'M'); print('  price, cube: ',' '.join('%.3g'%(P2*n**3/1e6) for n in ns),'M'); print('  price, now:   ',' '.join('%.3g'%(cur(n)/1e6) for n in ns))
  print('== now, by what a port is taken to be: days for port 2..12')
  Xq,capq,*_=curve('quay35')
  for lab,kk in (('advice only half',.05*D(4.3e3,3200)),('advice only grown $17k',.05*D(17.2e3,3200)),('full half',K),('full mature',KM)):
    print('  %-24s $%.0fk/day '%(lab,kk/1e3),' '.join('%6.3g'%(cur(n)/(kk*n)) for n in range(1,12)))
  # ---- day by day
  X,cap,*_=curve('all35')
  def grown(age,L): return .05*D(X(age/L),cap(age/L)) if age>0 else .05*D(194,3200)
  START=.05*D(194,3200)
  def campaign(price,L=1.8,mode='all',grow=None,upto=12,limit=4000,bonus=0,g=1,first=2.0):
    # mode: all = every port grows by its own age; one = only one port at a time gains ground (the least grown); stall = later ports stop at $3.2k; rush = later ports never touched
    t=first;ages=[first,0.];dates=[0,first];purse=0;dt=.05
    mature=T*L
    while len(ages)<upto and t<limit:
      n=len(ages)
      if mode=='all': ages=[a+dt for a in ages]
      elif mode=='one':
        i=next((i for i in range(n) if ages[i]<mature),0); 
        ages[i]+=dt
      elif mode=='half':
        i=next((i for i in range(n-1,-1,-1) if ages[i]<mature/2),next((i for i in range(n) if ages[i]<mature),0)); ages[i]+=dt
      else: ages[0]+=dt
      inc=0
      for i,a in enumerate(ages):
        v=grown(a,L) if (mode in('all','one','half') or i==0) else (.05*D(3200,3200) if mode=='stall' else START)
        inc+=v*g**i
      purse+=inc*(1+bonus)**(n-1)*dt; t+=dt
      if purse>=price(n): purse-=price(n); ages.append(0.); dates.append(t)
    return dates
  print('== calendar day each port is founded (ports 2..12), slowed x1.8, port 2 put at day 2')
  for l in ('now','power n^k','exponential r'):
    for mode in ('all','one','half','stall','rush'):
      d=campaign(laws[l][0],mode=mode); print('  %-16s %-6s'%(l,mode),' '.join('%6.1f'%x for x in d[1:]))
  for L in (1.4,1.8,2.5): print('  power, one at a time, slowed x%.1f'%L,' '.join('%6.1f'%x for x in campaign(laws['power n^k'][0],L=L,mode='one')[1:]))
  print('== to ports 25 and 50 (formula only; those ports do not exist)')
  for l,bo,gg in (('now',0,1),('power n^k',0,1),('exponential r',0,1),('power + 10% all ports',.1,1),('power, each port 15% bigger',0,1.15)):
    for mode in ('all','one'):
      d=campaign(laws[l][0],mode=mode,upto=50,bonus=bo,g=gg,limit=20000); f=lambda n:'%.0f (gap %.1f)'%(d[n-1],d[n-1]-d[n-2]) if len(d)>=n else 'not in 20000 days'
      print('  %-28s %-4s port 10 %s | 25 %s | 50 %s'%(l,mode,f(10),f(25),f(50)))
  print('== what growing the newest port saves on the wait for the next (others halfway | others mature), power law and now')
  def wait(P,n,others,dev,L=1.8,bonus=0,g=1):
    purse=0;t=0;dt=.01
    base=others*sum(g**i for i in range(n-1))
    while purse<P and t<5000:
      purse+=(base+(grown(t,L) if dev else START)*g**(n-1))*(1+bonus)**(n-1)*dt;t+=dt
    return t
  for l,gg in (('power n^k',1),('now',1),('power, each port 15% bigger',1.15)):
    for n in (2,3,5,9,24):
      P=laws[l][0](n); o=[]
      for oth in (K,KM):
        a,b_=wait(P,n,oth,False,g=gg),wait(P,n,oth,True,g=gg); o.append('%.1f->%.1f d (%.0f%%)'%(a,b_,100*(1-b_/a)))
      print('  %-28s next is port %d: '%(l,n+1),' | '.join(o))
