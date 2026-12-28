# What the proposal was worked out with, on the side

These scripts and inputs made some of `../runs/` and were left out of the first commit. Nothing here is part of the game, and nothing here plays it: everything is
worked out by the averages.

**Still missing:** the figures for new ports (port 10, the days of saving) and for the market licences in `../README.md` were worked out in passing, from `c-H-*` and `c-J-*`, and
no script of that was kept as a file. The prices themselves are in `../candidate.json`.

| File | What it is |
|---|---|
| `try.py` | The candidates tried, A to H, and the runner of the planner. H is the proposal with the last dredging at $108M; H125 and H080 have all late prices a quarter higher and a fifth lower |
| `law.py`, `law-1.25.json` | The rule "a step is paid back in so much of the port's age", with an order of building set by hand, and what came of it. It is the rule for a port's steps, not a formula for the price of new ports |
| `H-sound.arg`, `H-amber.arg` | What `c-H-sound` and `c-H-amber` were started with |
| `J-sound.arg`, `J-amber.arg` | The same for `c-J-sound` and `c-J-amber`: the prices of `../candidate.json`. J is H with the dredging growing by 5 a step in place of 6 |
| `go.sh` | How the H courses and planner runs were started |
| `fast.patch` | The one change by hand in the bundle `fast.mjs` that `go.sh` runs |
| `sum.py`, `show.py` | Tables from the results |
| `rejected/` | **Rejected candidates**, A to G. Kept as history. No figure of the proposal may be taken from them |

Only the folder has changed from the scripts as they were run: it was a fixed one and is now the first argument (`show.py` always took its file).

## `fast.patch`

The game's advice is worked out again every five minutes even where nothing has changed. The patch puts that off for good, so that a course of many days takes less
time. **That is a difference from the game,** and whether it changes any purchase was not measured. A bundle built from `run.ts` with the patch is the bundle that was used,
line for line but for the spelling of the number. It is certain for the H courses, which `go.sh` starts with it. Which bundle made the J courses and `c-today-sound` was not written down.

## To do it again

    git apply docs/economy-proposal/aside/fast.patch        # in a copy, never to be committed
    cd docs/economy-proposal && node bundle.mjs run.ts <folder>/fast.mjs && node bundle.mjs plan.ts <folder>/plan.mjs
    gunzip -c runs/base2.json.gz > <folder>/base2.json
    sh aside/go.sh <folder>

`npm install` has to have been run. `gunzip` what is in `rejected/` into a folder to read it with `sum.py` or `show.py`.

## What to know about the rejected ones

- The planner was built afresh after A to E and `law-1.25.json` were made, and before F, G and H. The later build is the `plan.ts` kept here, the earlier one was not kept. So A to E
  and the law may not come out the same again.
- E and F are the same prices. What differs between their results is the planner, not the candidate.
