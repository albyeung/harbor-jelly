# Second economy audit

The report is `docs/economy-audit-2.html`. `PROTOCOL.md` says what is measured and what was added to it when. The first audit is on the branch `economy-audit-1` (tag `economy-audit-1-archive`).

- `runs/v1` to `runs/v4`: every run, packed (`SHA256SUMS`). `v1/always` and `v1/workday` are the first audit's own runs and hold no check-ins. The versions are named in `PROTOCOL.md`.
- `measure.mjs`, `table.mjs`, `focus.mjs`, `alternatives.ts`, `blocked.mjs`, `after.mjs`: the measures. `report/`: the page. `validate/`: is the simulator the game?

## To make the report again from the runs

From the top of the checkout:

```sh
A=docs/economy-audit-2
node $A/report/data.mjs $A/runs                       # half a minute
node $A/focus.mjs $A/runs $A/report/focus.json
npx rolldown $A/alternatives.ts --platform node --format esm --file /tmp/alternatives.mjs
node /tmp/alternatives.mjs $A/runs /tmp/alternatives.json      # about a minute
node $A/blocked.mjs /tmp/alternatives.json $A/report/blocked.json
node $A/report/build.mjs
```

## To make the runs again

`test/playtest/run.mjs` plays them, in a checkout of the version wanted with `test/playtest/` of this branch put in it. `v3` and `v4` use it as it is. For `v1` and `v2` the players read an older screen:
`git apply docs/economy-audit-2/harness/v1.patch` (or `v2.patch`) turns the folder into theirs. With nine at a time on a slow laptop `v4` takes about an hour and a half:

```sh
P=spectator,casual,novice,advice,careful,enthusiast,optimizer,fleet
node test/playtest/run.mjs --jobs=9 --players=$P --hours=glances --seeds=1-24 --length=5d --out=v4/glances.jsonl
node test/playtest/run.mjs --jobs=9 --players=$P --hours=visits --seeds=1-24 --length=5d --out=v4/visits.jsonl
node test/playtest/run.mjs --jobs=9 --players=idle,rule,$P,expansionist --hours=always --seeds=1-12 --length=8h --out=v4/always.jsonl
node test/playtest/run.mjs --jobs=9 --players=advice,careful,enthusiast,optimizer --hours=workday --seeds=1-6 --length=3d --out=v4/workday.jsonl
node test/playtest/run.mjs --jobs=9 --worker=recover.ts --plans=docs/economy-audit-2/recoveries.json --out=v4/recover.jsonl
```

`v2` and `v3` were played by the first six players only, with 12 seeds, and without `workday` and `recover`. Only `seconds`, the computer's own time, differs when a run is made again.
