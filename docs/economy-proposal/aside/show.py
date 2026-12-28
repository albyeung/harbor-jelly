import json,sys
r=json.load(open(sys.argv[1]))
for b in r['log']:
    if b['what'].split('+')[0] in('dredge','craneSpeed','tug','trailer','spreader','yardCrane','truckLoad','yardSpreader') or b['cash']>1e6: print(f"day {b['day']+1:5.2f} {b['what']:28} {str(b['to']):10} ${b['cash']/1e6:7.2f}M +{b['more']/1e3:5.1f}k -> {b['now']/1e3:4.0f}k  pb {b['pb']:4.0f}h lines {b['lines']}")
