import json,subprocess,sys,re
# python3 law.py <folder with plan.mjs and base2.json> [law]
S=sys.argv[1]
law=float(sys.argv[2]) if len(sys.argv)>2 else 1.25
# what a port has after day 1: read from the 2-day plan (levels before its first purchase)
o=[]
def goods(n,k): o.extend([n]*k)
o+=['cars']*4+['medicine']*3+['craneSpeed']*2+['trailer+spreader','yardSpreader','truckLoad']
o+=['dredge','craneSpeed','medicine','medicine','tug','electronics','electronics','craneSpeed','electronics','medicine']
o+=['electronics','craneSpeed','tug','electronics','medicine','medicine','yardCrane']
o+=['dredge','craneSpeed','luxury','electronics','tug','electronics','luxury','craneSpeed','electronics','luxury']
o+=['trailer+spreader+yardSpreader','craneSpeed','luxury','tug','yardCrane','luxury','craneSpeed']
o+=['dredge','luxury','craneSpeed','tug','luxury','craneSpeed','luxury','yardCrane','craneSpeed','tug']
town=['homes','gardens','lamps','market','cafes','promenade','jetty','landmarks']
res=[];i=0
for n,x in enumerate(o):
    res.append(x)
    if n%2==0: res.append(town[i%8]); i+=1
for k in range(12): res.append(town[(i+k)%8])
P={'base':S+'/base2.json','days':21,'law':law,'order':res}
print(subprocess.run(['node',S+'/plan.mjs',json.dumps(P),S+f'/law-{law}.json'],capture_output=True,text=True).stdout)
