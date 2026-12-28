#!/bin/bash
cd $S/fast
while kill -0 94329 2>/dev/null; do sleep 5; done
r() { nice -n 10 node test/playtest/run.mjs --jobs=4 "$@"; }
r --plans=$S/states.json --out=$S/runs/states.jsonl
npx rolldown roi-plans.ts --platform node --format esm --file roi-plans.mjs >/dev/null 2>&1
node roi-plans.mjs $S/runs/states.jsonl $S/roi.json 4
r --worker=trial.ts --plans=$S/cliff.json --out=$S/runs/cliff.jsonl
r --players=spectator,casual,rule,advice,careful,novice,enthusiast,optimizer,expansionist,fleet --seeds=13-24 --length=2h --out=$S/runs/early.jsonl
r --worker=trial.ts --plans=$S/roi.json --out=$S/runs/roi.jsonl
r --players=casual,advice,careful,novice,enthusiast,fleet --hours=visits --seeds=1-8 --length=5d --out=$S/runs/visits.jsonl
r --players=careful --owned=sound,amber,rotterdam,yokohama,losangeles,shanghai,malaga --seeds=1-6 --length=3h --out=$S/runs/ports.jsonl
r --players=advice,careful,novice --seeds=1-12 --luck=977 --length=2h --out=$S/runs/luck.jsonl
r --players=careful,optimizer --hours=workday --seeds=1-4 --length=3d --out=$S/runs/workday.jsonl
r --plans=$S/trapstates.json --out=$S/runs/trapstates.jsonl
node trap-plans.mjs $S/runs/trapstates.jsonl $S/trap.json 4
r --worker=trial.ts --plans=$S/trap.json --out=$S/runs/trap.jsonl
r --players=fleet --seeds=1-12 --length=8h --out=$S/runs/fleet2.jsonl
