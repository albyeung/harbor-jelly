#!/bin/bash
cd $S/fast
node ../mk-more.mjs
nice -n 10 node test/playtest/run.mjs --jobs=7 --worker=trial.ts --plans=$S/more.json --out=$S/runs/more.jsonl
nice -n 10 node test/playtest/run.mjs --jobs=7 --players="no goods,no town,no rush,no spot,no crew,no berth,no forecast,no events" --seeds=1-12 --length=8h --out=$S/runs/habits.jsonl
nice -n 10 node test/playtest/run.mjs --jobs=7 --worker=trial.ts --plans=$S/pairs.json --out=$S/runs/pairs.jsonl
