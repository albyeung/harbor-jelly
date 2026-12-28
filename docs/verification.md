# How the game is checked

| Command | When | What | Takes (2018 laptop) |
|---|---|---|---|
| `npm run check` | before every commit | types, lint, the rules, money, saves, time, 50 games by chance | some 25 s, 45 s beside other work |
| `npm run check:full` | before anything goes into `main`; GitHub runs it too | the same, a build, and every test | about 2 minutes |
| `npm run check:deep` | after a change to money, time, saves or the averages; weekly on GitHub | twenty times as many games by chance, from new seeds, and the benchmark's fingerprints | about 10 minutes |
| Mutation testing | now and then, on a few functions | whether the tests would notice | below |
| `npm run bench`, `bench:app` | before and after anything big | speed, never a pass or a fail | `docs/performance.md` |
| `npm run bench:accuracy` | before and after a change to `outlook.ts` or `rates.ts` | how near a hidden port comes to itself, at 71 frozen ports | 80 s |
| `npm run bench:memory` | after anything that is kept, drawn or made per port | what each port adds to memory, and whether it levels off | 2 minutes |

**What takes long is done on GitHub's machines and not here** (`docs/remote-experiments.md`): `check:full` by pushing the branch, `check:deep` by `npm run remote -- submit deep --seeds=1-4`
and `npm run bench` on both sides of a change by `submit speed --against=main`, `bench:accuracy` by `submit accuracy`. The table says what they take when done here. `npm run check` stays here, and so do `bench:app`
and `bench:memory`, which are about the computer they run on.

**A change for speed changes nothing else.** It is shown by playing the old and the new from the same seeds, crowded ports among them: `submit speed` compares the fingerprints of `npm run bench`, and `submit plays --against=main` every
figure that is written down on the way (cash, permits, trust, wages, queues, ships late and turned away, every five minutes or `--every=1m`), all that was bought and what it ended with. All have to be alike. What the harness
does not write down it does not compare, so for anything that lies deep in `Terminal` compare the whole state at every step as well (how that was done once: `docs/performance.md`), and break the new version on purpose to see the comparison notice.

What has to hold is in `docs/invariants.md`. None of this needs Claude. `.claude/skills/harbor-audit` tells Claude how to use it.

## The tests that make things up

- `test/ports.ts` makes up companies (`setups`) and what a player can press (`decisions`, `moves`), as plain data. `quote()` says what each ought to cost.
- `test/world.ts` is the whole game without its window: it does what `main.ts` does with ports. **Change the one and the other has to follow.**
- `test/sound.ts` says what is true of any company at any moment.
- `books.test.ts` presses buttons with no port at work, `play.test.ts` with the clock running, `forecast.test.ts` holds the averages to the port itself.

A failure prints a list of moves, already made as short as it goes, and a seed. `HARBOR_SEED=<seed> npx vitest run play.` runs it again. Once it is
understood, write the short list down as a test of its own, in plain steps, in `save.test.ts`, `quiet.test.ts` or wherever it belongs: the made-up games
move on when a generator changes.

**A property that always holds may hold because nothing happens.** So two tests count what the made-up games had in them. That was no idle fear: at first no game had
a ship of the player's own in it. When you add a kind of move, add it to those counts. And `fc.assert` has to be awaited; without that a failed property
passes. The linter finds it if you forget.

Never make a test pass by taking a move away or widening a tolerance without saying why in `docs/invariants.md`.

## Playing whole days

`test/playtest/` plays the game as different people would (someone who follows the advice, someone who looks in now and then, and so on; `players.ts`), for hours or days, and
writes down what came of it. It is for questions about the economy, not a check, and nothing fails by it: `node test/playtest/run.mjs --players=advice,casual --seeds=1-8 --length=8h --out=<file>`
says at its top what else it takes. More than a few games go to GitHub's machines: `npm run remote -- submit plays`, with the same options. It never touches the player's save. `test/playtest.test.ts` holds the harness it runs on (`Play` in `test/harness.ts`) to the game,
and has to follow `main.ts` as `test/world.ts` does.

- **Not yet up to date (2026-12-26):** its players still read the old figure on a line's card and pass over the line that the advice now names. Measure nothing with them before that is mended.
- `docs/economy-audit.html` is what it found at commit `27e1276`, before the crews were taken out and before the faults mended on 26 December. It describes that game and not this one.

## When a save cannot be read

It is in the same place as the save (the program's `localStorage`), under `harbor-jelly-save-spoilt`, `…-spoilt-2` and so on, each whole and never written over. The last good
one, `harbor-jelly-save-good`, is as old as the last opening or an hour at most. The game takes that by itself. To bring back one that was put aside, once
whatever could not read it is mended, open the developer tools (Alt+Cmd+I) and give the console this line, all at once:

    localStorage.setItem('harbor-jelly-save-v2', localStorage.getItem('harbor-jelly-save-spoilt')); location.reload()

`fits` in `game.ts` compares a save with a company that has just begun, so a new field is looked at without anyone adding it. What it refuses must never have been written
by an earlier version: try old saves before making it stricter.

## Adding a mechanic

1. Which laws does it touch? Does it need one of its own? Write that in `docs/invariants.md` first, or under "Not decided" if nobody knows.
2. Something to press: a `Move` in `ports.ts`, its price in `quote()`, and its name in the counts.
3. A new way for money to come or go: through `earn`, `pay` or `spend`, and nothing else is needed. The books follow.
4. Something new that is saved: `books.test.ts` compares whole saves, so it is covered once a move changes it. Something by the clock: `Port.clocks`.
5. Something new that can be out of joint: a line in `sound.ts`.
6. See the test fail once. Break the thing on purpose, look, and put it back.

## The rules of the linter

`.oxlintrc.json` says why each is there. It holds who may import whom, and mistakes: dropped promises, `any`, empty blocks, the same `case` twice. No rule is about style.
Add one only for a fault that has happened or a rule in `CLAUDE.md`. What it cannot say (where money moves, where chance comes from) is in `test/rules.test.ts`.

## Mutation testing

It breaks the code in small ways and sees whether a test notices. It is not installed, for it adds 161 packages for something done now and then. In a copy of the repository:

    npm install --no-save @stryker-mutator/core @stryker-mutator/vitest-runner
    npx stryker run     # with a stryker.config.json such as this
    { "testRunner": "vitest", "vitest": { "configFile": "vitest.few.ts" }, "concurrency": 2, "mutate": ["src/sim/game.ts:<from>-<to>"] }

165 breaks took two minutes with the quick tests alone, two at a time, and would have taken twenty with `play.test.ts`. So give it single functions, and in
`vitest.few.ts` only the tests that are about them. Its first run showed that nothing said how much time away has to pay, nor that a voyage costs money.

## What was looked at, and why it was or was not taken (2026-12-26)

| Tool | | Why |
|---|---|---|
| fast-check 5 | taken | Two packages. Found two faults nobody knew of on its first day: time lost at every visit, and docks paid too much out of sight |
| oxlint with tsgolint | taken, in place of the next two | Layers, circular imports, dropped promises, in 3 s. The type-aware half works with TypeScript 7 |
| typescript-eslint | no | Wants TypeScript below 6.1; this is 7.0 |
| dependency-cruiser | no | Does not know TypeScript 7.0, and then says "no violations" having read 0 files. oxlint does the same work |
| ast-grep | no | Works, but 56 MB for what a line in `rules.test.ts` does |
| knip | no | Its finds were exports used in one file; `tsc` now finds what is never used. Worth `npx knip` before a big clear-out |
| Stryker | on request | See above |
| Trail of Bits skills | read, not copied | Their licence (CC BY-SA) would come along. The audit skill here goes by the same ideas: how tests come to prove nothing, what a change reaches |
| PR Review Toolkit | read, not copied | General, with parts for other projects' logging. Install the plugin yourself if you like it. Its questions about silent failures and test gaps are in the audit skill |

Look at typescript-eslint and dependency-cruiser again only if oxlint lets something through.
