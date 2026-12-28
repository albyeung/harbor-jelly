import gzip,json,collections,random
random.seed(3)
R=[json.loads(l) for l in gzip.open('runs/stall.jsonl.gz','rt')]
med=lambda v:sorted(v)[len(v)//2] if len(v)%2 else sum(sorted(v)[len(v)//2-1:len(v)//2+1])/2
ci=lambda v:(lambda b:(b[50],b[1949]))(sorted(med([random.choice(v) for _ in v]) for _ in range(2000)))
if __name__=='__main__':
  print('wrong rebuilds',sum(bool(r['wrong']) for r in R),'seconds',round(sum(r['seconds'] for r in R)))
  key=lambda r:(r['plan']['from'],r['plan']['seed']); by={s:{key(r):r for r in R if r['plan']['stay']==s} for s in (1,15)}
  for i,n in ((1,'second port'),(0,'first port')):
    for what in('able','rate','lines','permits','money'):
      for s in (1,15): 
        v=[by[s][k]['trace'][-1]['ports'][i][what] for k in sorted(by[s])]; b=[by[s][k]['trace'][0]['ports'][i][what] for k in sorted(by[s])]
        print('%-11s %-7s stay %2d: start %8.0f -> end %8.0f  %s'%(n,what,s,med(b),med(v),sorted(round(x) for x in v)))
    d=[by[15][k]['trace'][-1]['ports'][i]['able']/by[1][k]['trace'][-1]['ports'][i]['able'] for k in by[1] if k in by[15]]
    print('  %s stay/hop ratio of able, median %.2f range %.2f-%.2f; 95%% of the median %s'%(n,med(d),min(d),max(d),ci(d)))
    print('  over time (able) hop ',[round(med([r['trace'][t]['ports'][i]['able'] for r in by[1].values()])) for t in range(0,33,4)]); print('                   stay',[round(med([r['trace'][t]['ports'][i]['able'] for r in by[15].values()])) for t in range(0,33,4)])
  for s in (1,15):
    for port in ('portland','sound'):
      L=[l for r in by[s].values() for l in r['looks'] if l['port']==port]
      print('\nstay',s,port,len(L),'looks; what the advice said:')
      for t,c in collections.Counter((l['kind'],l['short'] or '',''.join(x for x in l['text'] if not x.isdigit())) for l in L).most_common(9): print('  %4.1f%% %s'%(100*c/len(L),t))
      print('  done:',collections.Counter(d.split()[0]+' '+d.split()[1] for l in L for d in l['did']).most_common(14))
  print('\nstay 15, second port: share of looks by minutes since arriving, by kind of advice')
  for lo,hi in ((1,1),(2,3),(4,6),(7,10),(11,15)):
    L=[l for r in by[15].values() for l in r['looks'] if l['port']=='portland' and lo<=round(l['here']/60)<=hi]
    print('  min %d-%d'%(lo,hi),{k:'%.0f%%'%(100*c/len(L)) for k,c in collections.Counter(l['kind']+(' '+l['short'] if l['short'] else '')+': '+l['text'].split('.')[0][:42].translate(str.maketrans('','','0123456789')) for l in L).most_common(5)})
