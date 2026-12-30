# Long calculations on GitHub's machines

`npm run remote` sends playtests, trials, deep checks and comparisons of speed to GitHub's standard machines, deals them out, puts the results together and fetches them.
The kinds of run and their options are listed at the top of `remote/remote.mjs`.

It needs the [GitHub CLI](https://cli.github.com), signed in as somebody who may write to the repository, and `experiment.yml` on `main`. A cloud session of Claude's needs the repository attached
under the name it has now; under an earlier one GitHub's answers about runs are refused.

## Rules

- **No paid machines, and nothing else that costs money, without the user's word.** Larger machines always cost money, so the workflow names `ubuntu-26.04` and a test holds it to that.
  In a repository that is not public the command refuses and the workflow does nothing.
- **The repository is public, and so is whatever is pushed to it.** What is not to be seen yet is not pushed (see "A study that must not move" for how to run it anyway).
- **Two experiments at once for the whole repository, eight machines each.** The command refuses a third. Look at `list` first. Nobody cancels what is not theirs. Send long work in pieces of under an hour, so that others get in between.
- **Ask before anything above some 20 machine hours.** GitHub's terms want Actions used for making and testing the project; excessive use can cost the account its access. Trying out this game's economy is testing it. Sweeps nobody will read are not.
- **Every finding says from what:** the whole commit, everything that was asked for, the seeds, and whether the summary said *complete*. `summary.json` has them. Keep it with the finding.

## What runs where

| On this computer | On GitHub's |
|---|---|
| `npm run check`, one test, a run of a few minutes | whatever keeps the processor busy for more than some two minutes and does not ask what computer it is on |
| looking for a fault step by step | `check:full`: push the branch and GitHub does it (`gh run watch`) |
| `shot`, `bench:app`, `bench:memory` | playtests over many seeds, trials, `check:deep`, `bench:accuracy` |
| how many milliseconds something takes here | whether one version is faster than another, and by what share |

A machine takes some 25 seconds to get ready and an experiment some 40 whatever its size, so less than two minutes' work is sooner done here. Deal work out to several machines when there is
more than some five minutes for each: six did in 98 s what took one 243. A pushed branch is checked in some five minutes, and `check:deep` took 5½ there on one machine against ten on the 2018 laptop.

If GitHub cannot be reached, say so and ask before doing the long thing here.

## How to

    npm run remote -- submit plays --players=advice,casual --seeds=1-100 --length=8h      # the commit checked out here; it has to be pushed
    npm run remote -- submit plays … --ref=my-branch --against=main                       # both versions, the same seeds, pair by pair
    npm run remote -- submit trials --experiment=overload [--seeds=1-30]                  # `--runs=<number>`: those that go on from earlier runs
    npm run remote -- submit deep --seeds=1-4                                             # the made-up games of `check:deep`, from seeds that are written down
    npm run remote -- submit speed --against=main                                         # which is faster, and do they play alike?
    npm run remote -- submit accuracy
    npm run remote -- get <number>                                                        # waits, fetches, prints the summary
    npm run remote -- list | cancel <number> | cancel --obsolete | retry <number>

- **Before a study of the economy read "Playing whole days" in `docs/verification.md`:** the made-up players are out of date. Who they are, and which of them take rush jobs, is in `test/playtest/players.ts`. Where luck is the question (rush jobs, typhoons, ships asking) add
  `--luck=1`, or it is the same for every seed.
- `submit` comes back at once with a number. Go on with other work and leave `get` running in the background. Do not play the same runs here meanwhile.
- `--dry` shows what would be sent. `try` in place of `submit` does the same here on the files as they are, for a few short runs before sending many.
- A newer experiment of the same name on the same branches, by the same person, stops the older one.

Results come into `remote-results/<number>/` (never committed): `summary.json`, `summary.md`, and `runs-<version>.jsonl` (plays and trials, for `analyse.mjs` and `compare.mjs`) or `results.jsonl`.
GitHub keeps them for 14 days.

## A study that must not move

A study of the economy lasts for days, and `main` does not wait for it. So it names its versions by their commits and never by a branch:

    git checkout -b study-prices <commit> && git push -u origin study-prices                # only what is on some branch on GitHub can be played there
    npm run remote -- submit plays --ref=<commit> --players=… --seeds=… --length=…

- The game, its players, prices and experiments all come from that commit. Only `remote/`, which deals out and gathers, comes from `main`; `summary.json` says from which commit (`tools`).
  `cancel --obsolete` leaves a run named by a commit alone, unless that commit was the head of a branch when it was sent and the branch has moved on since. So do not add commits to the study's branch while its runs are under way.
- The study's own trials go into `test/playtest/experiments.ts` on the study's branch. Every name there can be sent as `submit trials --experiment=<name>`.
- What must stay unpublished is played in a container with the same tools: `git worktree add ../frozen <commit>`, `npm ci --ignore-scripts` in there, then `npm run remote -- try plays --code=../frozen …`.
- Never put runs of two commits into one sample, unless `--against` has shown all their pairs *exactly alike*.
- Commit `summary.json` and the `runs-….jsonl` on the study's branch, also when it came to nothing: `remote-results/` is never committed and GitHub throws its copy away.

## Reading the results

- **Each run once.** Whoever gathers knows what should be there and says what is missing, there twice or failed; then the run is red. What came back is kept, and `retry` does the failed shares alone.
- **Seeds are written down and never drawn.** The same commit and request give the same results on every machine. With plays and trials each machine also plays its neighbour's first run to show it.
- **Seeds do not change everything.** The terminals' own chance (ships asking to call, rush jobs, typhoons) is the same for every seed, as it is in every real game. `--luck=1` changes it with the seed.
- **Two versions are compared on the same machine,** games from the same seeds and speed in turns. Each machine counts as one measurement. Give a speed experiment three machines at least, or its range means nothing,
  and never compare the milliseconds of two machines or two experiments.
- The main test in `forecast` draws its ports from a seed of its own whatever it is told, so `deep` gives it to one machine, in full. `submit deep` leaves out the fingerprints of `npm run bench` that `check:deep` ends with; `submit speed` has them.

## What GitHub allows (read 2026-12-28)

20 jobs at a time on the free plan, for everything the *owner* has: hence two experiments of eight, which leaves four for the checks. 6 hours for a job (ours stop after one), 256 jobs in a matrix (ours stop at 40).
Stored results count against the owner's 500 MB: an eight-hour game is some 10 KB packed, but `--keep` adds whole saves. Packages are cached by `package-lock.json`, some of the 10 GB a repository has.

Shown to work on 27 and 28 December: the same `npm run bench` fingerprints on GitHub's machine (run 52028439095), in a container and with another version of Node; six machines against one, alike to the last digit (52352614268, 52353329518); an
experiment that could not be played ended red and said what was missing (52353680568).
