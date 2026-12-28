import json
for where in('../../stage3/out','out'):
  for n in(1,2):
    x=json.load(open(f'{where}/advice-{n}.json')); S=x['samples']; r=[]
    for d in range(1,15):
        s=[s for s in S if (d-1)*12600<s['played']<=d*12600]; g=lambda q:q['by']['boxes']+q['by']['bonus']
        r.append(round((g(s[-1])-g(s[0]))/(s[-1]['played']-s[0]['played'])*60/1e3,1))
    s=[s for s in S if s['played']>11*12600]
    a=lambda k:s[-1][k]-s[0][k]
    end=(s[-1]['by']['boxes']+s[-1]['by']['bonus']-s[0]['by']['boxes']-s[0]['by']['bonus'])/(s[-1]['played']-s[0]['played'])*.06
    print(where,n,'boxes+bonus a minute by day',r,'| days 12-14',round(end,1),'foretold',s[-1]['each'][0]['able'],'| in time',round(100*a('onTime')/(a('onTime')+a('late')+a('diverted')),1),'% late',a('late'),'away',a('diverted'),'| earned total M',round(s[-1]['earned']/1e6))
    print('   sailings',{k:v for k,v in x['ports'][0].get('sailings',{}).items() if v!=1},[(round(l['at']/3600,1),l['kind'],l['what']) for l in x['log'] if l['kind'] not in('buy','sign')][:20])
