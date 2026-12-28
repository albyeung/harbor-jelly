import gzip,json,sys,statistics as st
A='../economy-audit-2/runs/v4/'
def load(f): return [json.loads(l) for l in gzip.open(A+f+'.jsonl.gz','rt')]
q=lambda x,p: sorted(x)[min(len(x)-1,int(p*(len(x)-1)+.5))]
def s(x,f='%.3g'): return ' '.join(f%q(x,p) for p in (0,.25,.5,.75,1))
if __name__=='__main__':
  for f in ['always','workday','visits','glances']:
    R=load(f); print('\n==',f,'n ports, takings $, company, port2 played h / elapsed h')
    for p in dict.fromkeys(r['plan']['player'] for r in R):
      r=[x for x in R if x['plan']['player']==p]
      e=[x['earned'] for x in r]; m=[x['milestones'].get('port 2') for x in r]; ok=[y for y in m if y]
      print('%-13s n=%2d earned %s | off%% %.2f | port2 %d/%d %s | spent %s'%(p,len(r),s(e),st.mean(x['offline']/max(1,x['earned']) for x in r),len(ok),len(r),' '.join('%.1f/%.1f'%(y['played']/3600,y['elapsed']/3600) for y in sorted(ok,key=lambda y:y['elapsed'])[:12]),{k:round(st.median(x['spent'][k] for x in r)) for k in ('chain','goods','town')}))
  R=load('always')
  print('\nalways: takings cum ($k) and rate $/min at hours')
  for p in ['advice','careful','enthusiast','optimizer','expansionist','casual','rule','fleet']:
    r=[x for x in R if x['plan']['player']==p]
    for h in range(1,9):
      v=[next(z for z in x['samples'] if z['played']>=h*3600-1) for x in r]
      print(p,h,'E',s([z['earned']/1e3 for z in v]),'| rate',s([z['allRate'] for z in v]),'| lines',s([z['lines'] for z in v]))
  R=load('workday')
  for p in ['advice','careful','enthusiast','optimizer']:
    r=[x for x in R if x['plan']['player']==p]
    for h in range(1,25):
      v=[next(z for z in x['samples'] if z['played']>=h*3600-1) for x in r]
      print('WD',p,h,'E',s([z['earned']/1e3 for z in v]),'| rate',s([z['allRate'] for z in v]),'| ports',s([z['ports'] for z in v]))
