from arch import *
import math,pickle
CAP=3200
# first port's own state path: E1 = its cumulative takings (rate+payroll integrated in sight, offline by the game's rule), and its rate
def path(r):
  S=r['samples']; out=[]; E=0; pt=0; pe=0; pr=0; 
  for z in S:
    dp=z['played']-pt; de=z['elapsed']-pe; off=de-dp
    if z['ports']==1: E=z['earned']
    else:
      if off>60: E+=min(off,28800)*.5*min(pr,1e9)/60   # refined below for cap
      E+=dp/60*(z['rate']+z['payroll'])
    out.append((E,z['rate']+z['payroll'],z['played'],z['elapsed'],z['ports'],z['allRate']-z['rate'],z['lines']))
    pt,pe,pr=z['played'],z['elapsed'],z['rate']
  return out
edges=[10**(k/4) for k in range(17,34)]
def curve(R,p,maxports=9):
  b={}
  for r in R:
    if r['plan']['player']!=p: continue
    for E,f,*x in path(r):
      if E<=0 or x[2]>maxports: continue
      k=math.floor(4*math.log10(E)); b.setdefault(k,{}).setdefault(r['plan']['seed'],[]).append(f)
  return {k:sorted(st.mean(v) for v in d.values()) for k,d in b.items() if len(d)>=4}
if __name__=='__main__':
  D={h:load(h) for h in ('always','workday','visits','glances')}
  for p in ['advice','careful','enthusiast','optimizer']:
    print(p,'income $/min by cumulative takings (median [q1 q3] n)')
    cs={h:curve(D[h],p) for h in D}
    for k in range(16,33):
      if any(k in c for c in cs.values()):
        print('  $%9.0fk'%(10**((k+.5)/4)/1e3),' | '.join('%s %s'%(h[:4],('%6.0f [%6.0f %6.0f] %2d'%(q(c[k],.5),q(c[k],.25),q(c[k],.75),len(c[k]))) if k in c else '    --                    ') for h,c in cs.items()))
  # check of integral
  for p in ['advice','enthusiast']:
    for r in D['workday']:
      if r['plan']['player']==p: print(p,r['plan']['seed'],'E1 path %.1fM vs real sound %.1fM'%(path(r)[-1][0]/1e6,r['ports'][0]['stats']['earned']/1e6), 'end-of-play sound rate %.0f second %.0f'%(path(r)[-1][1],path(r)[-1][5]))
  # company at the end of day 2 for visits/glances/workday
  for h in ('visits','workday','glances'):
    for p in ['advice','careful','casual','novice','enthusiast','optimizer']:
      R=[r for r in D[h] if r['plan']['player']==p]
      if not R: continue
      v=[]
      for r in R:
        # takings to the last sample before 48 h (end of 2nd day's play)
        z=[z for z in r['samples'] if z['elapsed']<=48*3600-1][-1]
        v.append(z['earned']*.05/1e3)
      n=sum(x>=75 for x in v); print(h,p,'company cut taken by close of day-2 play, $k:',s(v),'  reach 75k: %d/%d'%(n,len(v)))
