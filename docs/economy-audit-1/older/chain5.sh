#!/bin/bash
cd $S/lean3
go() { nice -n 10 node test/playtest/run.mjs --jobs=8 "$@"; }
go --players=idle,spectator,casual,rule,advice,careful,novice,enthusiast,expansionist,optimizer,fleet --seeds=1-12 --length=8h --out=$S/runs/v-base2.jsonl
go --experiment=reopen --out=$S/runs/v-reopen.jsonl
go --players=casual,advice,careful,novice,enthusiast,fleet,optimizer,spectator --hours=visits --seeds=1-12 --length=5d --out=$S/runs/v-visits.jsonl
go --players="no goods,no town,no rush,no spot,no crew,no berth,no forecast,no events" --seeds=1-12 --length=8h --out=$S/runs/v-habits.jsonl
go --experiment=overload --out=$S/runs/v-overload.jsonl
go --experiment=first --out=$S/runs/v-first.jsonl
go --players=advice,careful,enthusiast,optimizer --hours=workday --seeds=1-4 --length=3d --out=$S/runs/v-workday.jsonl
go --experiment=collapse --runs=$S/runs/v-base2.jsonl --out=$S/runs/v-collapse.jsonl
go --players=careful --owned=sound,amber,rotterdam,yokohama,losangeles,shanghai,malaga --seeds=1-6 --length=3h --out=$S/runs/v-ports.jsonl
