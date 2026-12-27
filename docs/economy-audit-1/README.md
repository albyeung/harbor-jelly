# The first economy audit (December 2026), as it was run

Everything behind `docs/economy-audit.html`, kept on a branch of its own that starts at the commit it measured: **`27e1276`**. That is before the crews
were taken out (`86d5628`), before the advice named a line only when one would pay (`6760b8d`), and before the faults mended on `verification`. So these
figures describe that game and no later one. This branch is an archive and is not meant to be merged.

| What | Where |
|---|---|
| The report as it was delivered | `docs/economy-audit.html` |
| Harness, ways to play, recorder, matched trials, runner | `test/harness.ts`, `test/playtest/`, held to the game by `test/playtest.test.ts` |
| The results the report rests on (14 files, one line of JSON a run) | `runs/*.jsonl.gz` |
| What the report is built from | `report/` (page, charts, and the scripts that turn results into figures) |
| Looking further into the results | `analysis/`, run from this folder after unpacking |
| Comparison with the real app in a browser | `validate/` |
| Two side studies: signing a line again, and the cap on pay for a night | `extra/` |
| Results and scripts from before `27e1276`, replaced by those above and in no figure of the report | `runs-older/`, `older/` |

## Doing it again

```
git worktree add ../harbor-audit-1 economy-audit-1 && cd ../harbor-audit-1 && npm ci
npx vitest run test/playtest.test.ts                    # the harness against the game
docs/economy-audit-1/rebuild-report.sh                  # results to report: comes out the same, byte for byte
docs/economy-audit-1/run-all.sh /somewhere/new 8        # plays everything again (some 85 minutes with 8 at a time)
node docs/economy-audit-1/compare-runs.mjs /somewhere/new
```

The runs were made with `lean.patch`, which leaves out ropes, falls and matrices that are only drawn. It was compared with the unpatched game over four runs
of four hours and came out identical. `run-all.sh` works in a copy and never changes this folder.

A run depends on nothing but its plan (way to play, hours, seed). Node 24.

## Against the real app

`validate/app.patch` seeds the game's chance from `?seed=` and lets `?ff=` go from port to port. Build with it, bundle `replay.ts` from the root of the
checkout (`npx rolldown docs/economy-audit-1/validate/replay.ts --platform node`, with its imports made to point at the root), run it, then `chrome.mjs`, then
`diff.mjs`. `mine.json` and `out.json` are what came of it: seven of eight cases agree in every figure compared, the eighth differs by 0.05%.

## Checked before it was put away (26 December 2026)

- The report rebuilt from these results is the delivered one, byte for byte.
- A sample of every kind of run was played again from this branch: 11 runs left open, 8 of short visits, 2 of workdays, 2 with a habit left out, and all of
  `overload` (126), `first` (432) and `collapse` (240). All 821 are the same in every figure (`compare-runs.mjs`).

## Two things found since that the report does not say

- **At `27e1276` nobody could sign or drop a line in the real app.** The market for risky goods had given its buttons the same name, and its handler came first
  (mended in `5a7f32f`). The players here sign by calling the game itself, so from the second line on the report describes the game as it was meant and not as it could be played.
- The eighth case of the comparison with the real app was put down to loading time. In the second audit the same kind of difference came from the browser and
  Node rounding `sin`, `cos`, `exp` and `log` differently in the last place, which a busy port makes grow. The clock was not held still here, so either may be the cause.
