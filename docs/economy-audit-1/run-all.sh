#!/bin/bash
# Plays everything the report rests on again, in a copy with `lean.patch`. Takes some 85 minutes on 12 processors.
#   docs/economy-audit-1/run-all.sh <folder for the results> [runs at a time]
set -e
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../.." && pwd)"; mkdir -p "$1"; out="$(cd "$1" && pwd)"; lean="$(mktemp -d)"
cp -R "$root/src" "$root/test" "$root/package.json" "$root/tsconfig.json" "$lean"; ln -s "$root/node_modules" "$lean/node_modules"
cd "$lean" && patch -s -p1 < "$here/lean.patch"
go() { node test/playtest/run.mjs --jobs="${jobs:-8}" "$@"; }; jobs="$2"
go --players=idle,spectator,casual,rule,advice,careful,novice,enthusiast,expansionist,optimizer,fleet --seeds=1-12 --length=8h --out="$out/v-base2.jsonl"
go --experiment=reopen --out="$out/v-reopen.jsonl"
go --players=casual,advice,careful,novice,enthusiast,fleet,optimizer,spectator --hours=visits --seeds=1-12 --length=5d --out="$out/v-visits.jsonl"
go --players="no goods,no town,no rush,no spot,no crew,no berth,no forecast,no events" --seeds=1-12 --length=8h --out="$out/v-habits.jsonl"
go --experiment=overload --out="$out/v-overload.jsonl"
go --experiment=first --out="$out/v-first.jsonl"
go --players=advice,careful,enthusiast,optimizer --hours=workday --seeds=1-4 --length=3d --out="$out/v-workday.jsonl"
go --experiment=collapse --runs="$out/v-base2.jsonl" --out="$out/v-collapse.jsonl"
go --players=careful --owned=sound,amber,rotterdam,yokohama,losangeles,shanghai,malaga --seeds=1-6 --length=3h --out="$out/v-ports.jsonl"
go --experiment=purse --runs="$out/v-base2.jsonl" --out="$out/v-purse.jsonl"
go --experiment=second --out="$out/v-second.jsonl"
go --experiment=together --out="$out/v-together.jsonl"
go --plans="$here/states.json" --out="$out/v-states.jsonl"
go --experiment=upgrades --runs="$out/v-states.jsonl" --out="$out/v-upgrades.jsonl"
