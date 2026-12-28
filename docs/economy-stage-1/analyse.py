import json,itertools,math,statistics as st,hashlib
F=json.load(open('foretold.json')); K=lambda c,n: json.load(open(f'out/{c}-{n}.json'))
k={c:[K(c,n) for n in range(1,17)] for c in F['ports']}
P=F['projects']+[dict(name='Fifth dredging and three drives, Jelly Sound',**{'from':'sound-C','to':'sound-E'}),dict(name='Fifth dredging and three drives, Amber',**{'from':'amber-C','to':'amber-E'})]
for p in P: p.setdefault('gain',F['ports'][p['to']]['keeps']-F['ports'][p['from']]['keeps'])
print('| Project | Mean of 16 | Share of forecast | 95% | Spread of one repeat, paired | the same unpaired | Pairs of seeds that would fail | Seeds for +-10% of forecast |\n|---|---|---|---|---|---|---|---|')
for p in P:
    a=[x['keeps'] for x in k[p['from']]]; b=[x['keeps'] for x in k[p['to']]]; d=[y-x for x,y in zip(a,b)]; m=st.mean(d); s=st.stdev(d); h=2.131*s/4; g=p['gain']
    u=math.sqrt(st.variance(a)+st.variance(b)); bad=sum((x+y)/2<g/2 for x,y in itertools.combinations(d,2)); n=2
    T={1:12.71,2:4.3,3:3.18,4:2.78,5:2.57,6:2.45,7:2.36,8:2.31,9:2.26,10:2.23,12:2.18,15:2.13,20:2.09,30:2.04,60:2.0,120:1.98}
    t=lambda f:T[max(q for q in T if q<=f)]
    while t(n-1)*s/math.sqrt(n)>.1*g: n+=1
    print(f"| {p['name']} | ${m/1e3:.1f}k | {m/g:.0%} | ${(m-h)/1e3:.1f}k to ${(m+h)/1e3:.1f}k | ${s/1e3:.1f}k | ${u/1e3:.1f}k | {bad} of 120 | {n} |")
print('\n| Port | Foretold | Played, mean of 16 | In time |\n|---|---|---|---|')
for c in k: print(f"| {c} | ${F['ports'][c]['keeps']/1e3:.1f}k | ${st.mean(x['keeps'] for x in k[c])/1e3:.1f}k | {st.mean(x['inTime'] for x in k[c]):.0%}, foretold {F['ports'][c]['inTime']:.0%} |")
m=[json.loads(l) for l in open('manifest.jsonl')]
ok=all(hashlib.sha256(open(f"out/{x['id']}.json",'rb').read()).hexdigest()==x['sha256'] for x in m)
print('\nruns',len(m),'unique',len({x['id'] for x in m}),'hours',round(sum(x['hours'] for x in m),1),'cpu s',round(sum(x['cpu'] for x in m)),'hashes ok',ok, {x['node'] for x in m},{x['commit'] for x in m})
