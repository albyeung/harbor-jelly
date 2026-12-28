import json,subprocess,sys
# python3 try.py <folder with plan.mjs and base2.json> <candidate> ...
S=sys.argv[1]
B={'base':S+'/base2.json','days':21}
goods=lambda c,m,e,l:{'cars':dict(first=8000,step=c),'medicine':dict(first=m[0],step=m[1]),'electronics':dict(first=e[0],step=e[1]),'luxury':dict(first=l[0],step=l[1])}
Q=lambda **k:{a:({'later':b} if isinstance(b,dict) else b) for a,b in k.items()}
C={
 'today':{},
 'A':{'QUAY_PRICES':Q(dredge=dict(first=2e6,step=10),craneSpeed=dict(first=3e5,step=1.9),tug=dict(first=6e4,step=3.6),yardCrane=dict(first=1.5e5,step=1.9),spreader=dict(first=45e6),trailer=dict(first=15e6,step=10),yardSpreader=dict(first=10e6)),
      'GOODS_PRICES':goods(1.6,(2e5,1.35),(2e6,1.25),(12e6,1.25))},
}
C['B']=json.loads(json.dumps(C['A'])); C['B']['TOWN_PRICES']={'homes':{'step':4.0},'gardens':{'step':6.6},'lamps':{'step':8.5},'market':{'step':7.8},'cafes':{'step':7.8},'promenade':{'step':8.5},'jetty':{'step':7},'landmarks':{'step':4.8}}

T={'homes':{'step':4.0},'gardens':{'step':6.6},'lamps':{'step':8.5},'market':{'step':7.8},'cafes':{'step':7.8},'promenade':{'step':8.5},'jetty':{'step':7},'landmarks':{'step':4.8}}
def cand(dr,cs,tg,yc,sp,tr,ys,m,e,l,town=T,c=1.6): return {'QUAY_PRICES':Q(dredge=dict(first=dr[0],step=dr[1]),craneSpeed=dict(first=cs[0],step=cs[1]),tug=dict(first=tg[0],step=tg[1]),yardCrane=dict(first=yc[0],step=yc[1]),spreader=dict(first=sp),trailer=dict(first=tr,step=8),yardSpreader=dict(first=ys)),'GOODS_PRICES':goods(c,m,e,l),'TOWN_PRICES':town}
C['C']=cand((2e6,9),(4e5,1.75),(1e5,3),(1.5e5,1.7),30e6,8e6,8e6,(2.5e5,1.3),(2e6,1.22),(9e6,1.2))
C['D']=cand((3e6,8),(6e5,1.65),(2e5,2.8),(2e5,1.6),35e6,10e6,10e6,(3e5,1.35),(2.5e6,1.22),(1.1e7,1.17))
C['E']=cand((3e6,7),(8e5,1.6),(3e5,2.6),(2e5,1.6),30e6,8e6,8e6,(4e5,1.35),(3e6,1.2),(1.2e7,1.15))
C['F']=cand((3e6,7),(8e5,1.6),(3e5,2.6),(2e5,1.6),30e6,8e6,8e6,(4e5,1.35),(3e6,1.2),(1.2e7,1.15))
C['G']=cand((3e6,6),(8e5,1.55),(3e5,2.6),(2e5,1.5),40e6,10e6,10e6,(4e5,1.4),(3.5e6,1.2),(1.4e7,1.13))
T2={'homes':{'step':3.7},'gardens':{'step':6},'lamps':{'step':7.5},'market':{'step':7},'cafes':{'step':7},'promenade':{'step':7.5},'jetty':{'step':6.3},'landmarks':{'step':4.4}}
def H(x=1): return cand((3e6*x,6),(7e5*x,1.6),(3e5*x,2.6),(2e5*x,1.5),40e6*x,10e6*x,10e6*x,(2.5e5*x,1.45),(2.5e6*x,1.25),(1e7*x,1.19),T2,1.6)
C['H']=H(); C['H125']=H(1.25); C['H080']=H(0.8)
if __name__=='__main__':
    for x in [json.load(open(a)) if a.endswith('.json') else a for a in sys.argv[2:]] :
        pass
    ps=[(n,subprocess.Popen(['node',S+'/plan.mjs',json.dumps({**B,**C[n]}),S+f'/f-{n}.json'],stdout=subprocess.PIPE,text=True)) for n in sys.argv[2:] if not n.startswith('-')]
    for n,p in ps: print(p.communicate()[0].strip())
