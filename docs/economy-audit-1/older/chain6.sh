#!/bin/bash
cd $S/lean3
go() { nice -n 10 node test/playtest/run.mjs --jobs=8 "$@"; }
go --experiment=purse --runs=$S/runs/v-base2.jsonl --out=$S/runs/v-purse.jsonl
go --experiment=second --out=$S/runs/v-second.jsonl
go --experiment=together --out=$S/runs/v-together.jsonl
go --plans=$S/states.json --out=$S/runs/v-states.jsonl
go --experiment=upgrades --runs=$S/runs/v-states.jsonl --out=$S/runs/v-upgrades.jsonl
