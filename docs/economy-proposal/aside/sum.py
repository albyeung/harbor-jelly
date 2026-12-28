# python3 sum.py <folder with the f-*.json> <candidate> ...
import json,sys,math
for n in sys.argv[2:]:
    r=json.load(open(f'{sys.argv[1]}/f-{n}.json')); L=r['log']; D=r['PERDAY']
    print(n,'levels',{k:v for k,v in r['levels'].items() if k in('dredge','craneSpeed','tug','trailer','spreader','yardSpreader','yardCrane','truckLoad','luxury','electronics')})
    for d in range(1,16):
        x=[b for b in L if d<=b['h']/D<d+1]
        if not x: continue
        hs=[b['h'] for b in x]; pbs=sorted(b['pb'] for b in x if b['cash']>b['before']*30)
        big=[b['what']+str(max(b['to'])) for b in x if b['now']>b['before']*1.05]
        print(f" day {d+1:2}: {len(x):3} bought, income x{x[-1]['now']/x[0]['before']:.2f} to {x[-1]['now']/1e3:.0f}k, payback of the bigger {pbs[0] if pbs else 0:.0f}-{pbs[-1] if pbs else 0:.0f}h, steps over 5%: {len(big)} {' '.join(big)[:110]}")
