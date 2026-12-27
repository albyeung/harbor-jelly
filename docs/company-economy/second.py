from arch import *
R=load('workday')
print('sound rate and second-port rate by hour PLAYED since that port was founded (median)')
for p in ['advice','careful','enthusiast','optimizer']:
  rr=[r for r in R if r['plan']['player']==p]
  a=[];b=[]
  for h in (1,2,3,4,6,8,10,12,14,16,18,20,22,24):
    x=[next(z for z in r['samples'] if z['played']>=h*3600-1)['rate'] for r in rr]
    y=[]
    for r in rr:
      t0=[e['at'] for e in r['log'] if e['kind']=='found'][0]; third=[e['at'] for e in r['log'] if e['kind']=='found'][1:]
      z=[z for z in r['samples'] if z['played']>=t0+h*3600-1 and (not third or z['played']<third[0])]
      if z: y.append(z[0]['allRate']-z[0]['rate'])
    a.append('%6.0f'%q(x,.5)); b.append('%6.0f'%q(y,.5) if len(y)>3 else '    --')
  print('%-10s first '%p,*a); print('%-10s second'%'',*b)
for p,s_ in [('advice',1),('enthusiast',1)]:
  r=[r for r in R if r['plan']['player']==p and r['plan']['seed']==s_][0]
  print(p); 
  L=[e for e in r['log'] if e['port']=='portland']
  from collections import Counter
  print(Counter((e['kind'],) for e in L)); 
  for e in L[:12]+[e for e in L if e['kind'] in('sign','drop','sail') or (e['kind']=='buy' and e['what'] in('berth','dredge'))]: print('  ',round(e['at']/3600,2),e['kind'],e['what'],e.get('cash'),'purse',e['money'])
