# The 24 trials of the stall test: six companies as the advice follower left them after three workdays, two seeds, moving on after 1 look or after 15.
#   python3 stall_plans.py > plans.json ; node test/playtest/run.mjs --worker=stall.ts --plans=plans.json --out=stall.jsonl
import json
from arch import load
plans=[]
for r in load('workday'):
  if r['plan']['player']!='advice': continue
  log=[{k:e[k] for k in('port','kind','what')} for e in r['log'] if e['kind'] in('buy','sign','drop','sail')]
  for seed in (1,2):
    for stay in (1,15):
      plans.append({'from':r['plan']['seed'],'seed':seed,'stay':stay,'minutes':480,'wage':r['wage'],'log':log,
        'ports':[{k:p[k] for k in('id','money','permits','stamps','rate','trust','levels','contracts','stats')} for p in r['ports']]})
print(json.dumps(plans))
