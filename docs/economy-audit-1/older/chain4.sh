#!/bin/bash
cd $S/lean
go() { nice -n 10 node test/playtest/run.mjs --jobs=7 "$@"; }
go --players=casual,advice,careful,novice,enthusiast,fleet,optimizer,spectator --hours=visits --seeds=1-12 --length=5d --out=$S/runs/n-visits.jsonl
go --players=advice,careful,enthusiast,optimizer,expansionist --hours=workday --seeds=1-8 --length=3d --out=$S/runs/n-workday.jsonl
go --players=enthusiast,expansionist,optimizer,careful,advice,rule --seeds=1-12 --length=8h --out=$S/runs/n-base.jsonl
go --players="no goods,no town,no rush,no spot,no crew,no berth,no forecast,no events" --seeds=1-12 --length=8h --out=$S/runs/n-habits.jsonl
go --worker=trial.ts --plans=$S/collapse2.json --out=$S/runs/n-collapse.jsonl
go --worker=trial.ts --plans=$S/roi.json --out=$S/runs/n-roi.jsonl
