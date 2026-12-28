# Long calculations on GitHub's machines

`npm run remote` sends playtests, trials, deep checks and comparisons of speed to GitHub's standard machines, deals them out, puts the results together and fetches them. Your own
computer only waits, and need not even do that. It needs the [GitHub CLI](https://cli.github.com), signed in (`gh auth login`), as somebody who may write to the repository, and
`experiment.yml` on `main`: GitHub starts nothing by hand that is not there. A cloud session of Claude's needs the repository attached under the name it has now; under an earlier one GitHub's answers about runs are refused.

## What runs where

| Here | There |
|---|---|
| `npm run check` before a commit, one test, a run of a few minutes | anything that keeps the processor busy for more than some two minutes and does not ask what computer it is on |
| Looking for a fault step by step | `check:full`: push the branch, GitHub does that by itself (`gh run watch`) |
| `npm run shot`, `bench:app`, `bench:memory`: the picture, the graphics chip, memory in the window | playtests over many seeds, `run.mjs --experiment`, `check:deep` |
| How many milliseconds something takes on the player's kind of computer | whether one version is faster than another, and by what share; `bench:accuracy` |

Getting ready takes a machine some 25 seconds (10 in the queue, 15 to fetch the code and its packages; from three runs of the checks on 27 December), so less than two minutes' work is sooner done here.

## How to

    npm run remote -- submit plays --players=advice,casual --seeds=1-100 --length=8h      # the commit checked out here; it has to be pushed
    npm run remote -- submit plays … --ref=my-branch --against=main                       # both versions, the same seeds, pair by pair
    npm run remote -- submit trials --experiment=overload [--seeds=1-30]                  # `--runs=<number>`: those that go on from earlier runs
    npm run remote -- submit deep --seeds=1-4                                             # what `check:deep` does, from seeds that are written down
    npm run remote -- submit speed --against=main                                         # which is faster, and do they play alike?
    npm run remote -- submit accuracy
    npm run remote -- get <number>                                                        # waits, fetches, prints the summary
    npm run remote -- list | cancel <number> | cancel --obsolete | retry <number>

`--dry` shows what would be sent. `try` in place of `submit` does the same here on the files as they are, one share after another: for a few short runs, before sending many. `--code=<folder>` tries another version in their place and
`--with=<folder>` a second one beside it, both folders of a Git repository with their packages installed.

**For agents:** `submit` comes back at once with a number. Go on with other work and leave `get` running in the background; do not sit and wait, and do not play the same runs here meanwhile.
Say in the report which commits and seeds were used and whether the summary said *complete*.

## A study that must not move

A study of the economy lasts for days, and `main` does not wait for it. So it names its versions by their commits and never by a branch:

    git checkout -b study-prices <commit> && git push -u origin study-prices                # only what is on some branch on GitHub can be played there
    npm run remote -- submit plays --ref=<commit> --players=… --seeds=… --length=…

- The game, its players, its prices and its experiments all come from that commit. Only `remote/`, which deals out and gathers, comes from `main`, and `summary.json` says from which commit (`tools`). A run named by a commit is never stopped because
  a branch has moved on.
- The study's own trials go into `test/playtest/experiments.ts` on the study's branch: every name there can be sent as `submit trials --experiment=<name>`. Nothing in `remote/` needs changing for it.
- **The repository is public, and so is whatever is pushed to it.** What is not to be seen yet is not pushed. It can be played in a container with the same tools and the same kind of `summary.json`:
  `git worktree add ../frozen <commit>`, `npm ci --ignore-scripts` in there, then `npm run remote -- try plays --code=../frozen …`.
- `summary.json` keeps the whole commit, everything that was asked for and the seeds, and with trials every plan is in its own line of `runs-….jsonl`. On GitHub that is gone after 14 days: keep it with the study.
- Two versions of the game that play alike (`--against`, all pairs *exactly alike*) may stand in for one another. Otherwise never put runs of two commits into one sample.

**Room is shared by everybody.** Two experiments at once for the whole repository, eight machines each. `list` shows who is there; the command refuses a third. Nobody cancels what is not theirs. Whoever has much to do sends it one after
another in pieces of under an hour, so that the others get in between.

## What comes back

In `remote-results/<number>/` (never committed), and for 14 days under the run on GitHub as `results`:

- `summary.json` and `summary.md`: whether it is whole, the comparison, and what machines it ran on.
- `runs-<version>.jsonl` for plays and trials, just as `run.mjs` writes them, so `analyse.mjs` and `compare.mjs` read them. `results.jsonl` for the other kinds.

## What it promises

- **Each run once.** Every machine works the whole list out from the request and takes its own share. Whoever gathers knows what should be there, and says what is missing, there twice or failed; then
  the run is red. What did come back is kept, and `retry` does the failed shares alone.
- **Seeds are written down and never drawn.** The same commit and request give the same results. A seed named twice is refused. The main test in `forecast` draws its ports from a seed of its own whatever it is
  told, so a deep check gives it to one machine, in full.
- **It comes out the same everywhere.** Each machine also plays the first run of its neighbour, and the two have to be alike.
- **Two versions are compared on the same machine:** games from the same seeds, speed in turns (one, two, two, one) within the same few minutes. Each machine counts as one measurement, for they differ from
  one another. Never compare the milliseconds of two machines or two experiments, and give a speed experiment three machines at least, or its range means nothing.
- **Seeds do not change everything.** The terminals' own chance (ships asking to call, rush jobs, typhoons) is the same for every seed, as it is in every real game. `--luck=1` changes it with the seed: use it to ask how much hangs on it.

## What GitHub allows (read 2026-12-28)

- Standard machines cost nothing for a public repository. **Larger ones always cost money**, so the workflow names `ubuntu-26.04` and a test holds it to that. In a repository that is not public the command refuses and the workflow does nothing.
- 20 jobs at a time on the free plan, for everything the *owner* has. Hence 8 for an experiment and 2 experiments at once, which leaves 4 for the checks. The command counts before it sends.
- 6 hours for a job; ours stop after one. 256 jobs in a matrix; ours stop at 40.
- What is kept counts against the owner's 500 MB, and is not free without end. So shares are kept for a day and results for 14. An eight-hour game is some 10 KB packed: mind `--keep`, which adds whole saves.
- Packages are cached by `package-lock.json`, some of the 10 GB a repository has.
- The terms want Actions used for making and testing the project it belongs to, and nothing whose burden is out of proportion to its use; "excessive usage" in public repositories can cost the account its access.
  Trying out this game's economy is testing it. Sweeps nobody will read are not. Ask before anything above some 20 machine hours.
- **No paid machines and nothing else that costs money without the user's word.**

A newer experiment of the same name on the same branches, by the same person, stops the older one. `cancel --obsolete` stops those of yours whose branch has moved on.

## What was measured

- The same fingerprints of `npm run bench` on GitHub's machine (run 52028439095), in a container elsewhere and with another version of Node, to the last digit.
- `check:deep` took 5½ minutes there, on one machine, against some ten on the 2018 laptop.
- **Six machines did in 98 s what took one 243 s: 2.5 times as fast** (28 December, runs 52352614268 and 52353329518: `npm run remote -- pilot`, 48 games of four hours, alike on both to the last digit). By the longest share alone it was 3.7
  times, 204 s to 55: machines differ, games are of unequal length, and each plays one of its neighbour's as well. Some 40 s went by whatever the number: 6 to 15 in the queue, 16 getting ready, 17 putting together. So more machines pay
  only for more work.
- `deep --seeds=1-4` took 1 min 43 s on five machines (run 52354198732). It is some of what `check:deep` does and not all, so not to be set beside its time.
- An experiment that could not be played ended red and said what was missing (run 52353680568, a commit without playtests).
