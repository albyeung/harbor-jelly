#!/bin/bash
cd $S/fast
r() { nice -n 8 node test/playtest/run.mjs --jobs=6 "$@"; }
r --plans=$S/rest.json --out=$S/runs/always-rest.jsonl
r --plans=$S/states.json --out=$S/runs/states.jsonl
r --players=spectator,casual,rule,advice,careful,novice,enthusiast,optimizer,expansionist,fleet --seeds=13-36 --length=2h --out=$S/runs/early.jsonl
r --players=casual,advice,careful,novice,enthusiast,optimizer,fleet --hours=visits --seeds=1-12 --length=5d --out=$S/runs/visits.jsonl
r --players=careful,optimizer --owned=sound,amber,rotterdam,yokohama,losangeles,shanghai,malaga --seeds=1-8 --length=4h --out=$S/runs/ports.jsonl
r --players=casual,careful,enthusiast,optimizer --hours=workday --seeds=1-6 --length=3d --out=$S/runs/workday.jsonl
