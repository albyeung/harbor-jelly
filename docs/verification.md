# How the game is checked

What has to hold is in `docs/invariants.md`. This is how it is held, how to add to that, and how to look at the game.

| Command | When | What | Takes (2018 laptop) |
|---|---|---|---|
| `npm run check` | before every commit | types, lint, the rules, money, saves, time, 50 games by chance; the planner's port and company | 25 to 45 s |
| `npm run check:full` | before anything goes into `main`; GitHub runs it for every push | the same, a build, and every test | about 2 minutes |
| `npm run check:deep` | after a change to money, time, saves or the averages; weekly on GitHub | twenty times as many games by chance, from new seeds, and the benchmark's fingerprints | about 10 minutes |
| `npm test` | after any change to `src/sim/` | every test, among them a player who follows the advice for four hours | |
| `npm run bench:accuracy` | before and after a change to `outlook.ts` or `rates.ts` | how near a port out of sight comes to itself, at 71 frozen ports | 80 s |
| `npm run bench:planner` | after a change to the planner's numbers | when each point came for two made-up players | |
| `npm run bench`, `bench:app`, `bench:memory` | before and after anything big; `bench:memory` for whatever is kept, drawn or made for each port | speed and memory, never a pass or a fail | `docs/performance.md` |

Whatever takes more than some two minutes and is not about this computer runs on GitHub's machines (`docs/remote-experiments.md`): `check:full` by pushing the branch, `check:deep` by
`npm run remote -- submit deep --seeds=1-4`, `bench:accuracy` by `submit accuracy`.

**A change for speed changes nothing else.** Show it by playing the old and the new from the same seeds, crowded ports among them: `submit speed --against=main` compares the fingerprints of `npm run bench`, and
`submit plays --against=main` every figure written down on the way (cash, permits, trust, wages, queues, ships late and turned away, every five minutes or `--every=1m`). All have to be alike. What the harness does not write
down it does not compare, so for anything deep in `Terminal` compare the whole state at every step as well (done once: `docs/history/performance-2026-12.md`, 2026-12-28), and break the new version on purpose to see the comparison notice.

**Nor does a change for simplicity.** Put the old version beside the new one (`git worktree add ../was main`), give both the same test that writes the state every few seconds, and compare the files. Models: every point, colour and place of what is built, as one
figure for each. Pictures: with the clock and all chance held still (Playwright's `page.clock`, a `Math.random` that goes by the moment), and twice from the old version first, to know what differs by itself. Where chance is meant to be drawn differently, put that one
draw back for the comparison. Done so on 2026-12-30 it showed three changes that the compiler and the quick tests had let through, one of them a wake a tenth too strong.

## The tests that make things up

- `test/ports.ts` makes up companies (`setups`) and what a player can press (`decisions`, `moves`), as plain data. `quote()` says what each ought to cost.
- `test/world.ts` is the whole game without its window, and `Play` in `test/harness.ts` the same for playtests. Both have their ports worked by `Operations`, as `main.ts` has; three tests in `test/playtest.test.ts` look from outside at what it could get wrong unnoticed. What `main.ts` does beyond that (racing, catching up, the clock) no test reaches.
- `test/sound.ts` says what is true of any company at any moment.
- `books.test.ts` presses buttons with no port at work, `play.test.ts` with the clock running, `forecast.test.ts` holds the averages to the port itself.

A failure prints a list of moves, already as short as it goes, and a seed. `HARBOR_SEED=<seed> npx vitest run play.` runs it again. Once it is understood, write the short list down as a
test of its own, in plain steps: the made-up games move on when a generator changes.

**A property that always holds may hold because nothing happens.** At first no made-up game had a ship of the player's own in it. So two tests count what the games had in them; add each new kind of move to those counts.

Never make a test pass by taking a move away or widening a tolerance without saying why in `docs/invariants.md`.

**Adding a mechanic to them:** something to press is a `Move` in `ports.ts`, its price in `quote()` and its name in the counts. Something that can be out of joint is a line in `sound.ts`. New ways for money to move and new
saved fields are covered once a move causes them. Then break the thing on purpose and see the test fail.

What the linter holds (who may import whom, dropped promises, `any`, empty blocks) and why is in `.oxlintrc.json`. What it cannot say is in `test/rules.test.ts`. Add a rule only for a fault that has happened or a rule in `CLAUDE.md`.

## Playing whole days

`test/playtest/` plays the game as different people would (`players.ts`) for hours or days and writes down what came of it. It answers questions about the economy; nothing fails by it. Options are at the top of `run.mjs`
(and further down in it `--every`, `--luck`, `--step`, `--full`, `--noevents`). More than a few games go to GitHub's machines: `npm run remote -- submit plays`. It never touches the player's save. `test/playtest.test.ts` holds its harness to the game.

**Its players are out of date (since `6760b8d`, still so on 2026-12-30).** They judge a line by the old "berths busy" figure (`Desk.then`), which the card no longer shows, and pass over the line that the advice now names. Measure nothing about the economy with them
before that is mended. Comparing two versions that ought to play alike is not affected.

With two ports or more a seed plays differently since `0076cbd`, before which ships paid by the box lost part of their pay each time the player went from port to port, and again since `0a05908`, before which such ships left behind had all their work done and paid at once some minutes later. Older results stand for the commit they name; with one port they are the same to the cent.

## Looking at the game

This is today's game. The planner has switches of its own: `.claude/rules/planner.md`.

`npm run shot` builds and saves `shot.png` after 7 seconds. Switches go in the URL query, or in `HARBOR_QUERY` for Electron. **Always pass `fresh=1`, or the player's real save is played on;** `shot` does so by itself only while `HARBOR_QUERY` is not set.

    HARBOR_QUERY="fresh=1&port=malaga&levels=max&town=6" npm run shot

| Switch | Does |
|---|---|
| `fresh` | ignores the save and never writes one. `start` with it shows the choice of a first harbour |
| `port=malaga` or `port=<n>`, `ports=2` | (ids and order, counted from 0, in `PORTS`) owns that port and starts there; owns every port |
| `money=<n>`, `permits=<n>`, `company=<n>`, `god` | fills the purse of the port on screen, its permits, the company's purse; god mode |
| `levels=max`, `town=<n>`, `goods=<n>` | builds the port out; takes everything in the town, or in the goods yard, up n steps. At Málaga `town` is levels, and from 8 every sight and cat too |
| `cranes=3,2,1`, `yards=shipyard,repair,navy`, `gangs=<n>` | cranes at each berth; the next stretches of quay as those yards (not with `levels=max`), with so many gangs each |
| `homes=asiaeu@1,transpac@2`, `first=1` | keeps those lines' ships for those berths; gives a berth first call on tractors |
| `wares=peaches,coffee`, `fleet=<n>` | deals in those goods both ways (`WareId` in `sim/wares.ts`); so many ships of the player's own, due in one after another |
| `rush`, `rush=1`, `events`, `typhoon=<seconds>` | a rush job on offer, or taken on (needs a second berth); a decision every 40 s; the next typhoon that near |
| `ff=<seconds>`, `speed=<n>` | plays so long first and logs a `STATS` line; Speed as in the settings |
| `panel=build` or `panel=build/yard` | opens a tab (`build`, `goods`, `town`, `ships`, `port`) or one of its folders |
| `hover=<upgrade>` or `hover=crane@0`, `pick=<kind>:<n>` | pins a card and its blueprint; as if that thing were clicked: `berth:0`, `site:1`, `block:9`, `plot:3`, `tractors`, `gate`, `channel` |
| `press=<css>;<css>` | clicks those, from 5 s on and half a second apart |
| `wide`, `x=<n>`, `up=<n>`, `zoom=<n>` | the whole port; the close view at that point along the quay, that much higher, that many times nearer (with `HARBOR_HEIGHT=800`) |
| `hour=<0 to 24>`, `weather=clear\|fair\|overcast\|rain\|mist\|storm`, `flat` | holds the sky still; draws without contact shading |
| `demo` | replays the money effects on a loop |
| `pictures=<n>`, `power=battery`, `away` or `battery,away` | so many pictures a second at rest; as if the computer were so |
| `perf=<seconds>`, `perfs=<seconds>`, `fps=<seconds>` | after so long logs one `PERF` line, measured over `perfs`, and puts `window.harbor` there to poke at; logs the work per frame |
| `gpu=low\|high`, `sharp=<share>` | which graphics chip; holds the sharpness, which a slow chip otherwise lowers and so spoils a comparison |

For Electron: `HARBOR_SHOT_AT=<ms>` moves the screenshot, `HARBOR_WIDTH` and `HARBOR_HEIGHT` size the window, and `HARBOR_POINT="x,y"`, `HARBOR_CLICK="x,y"` and `HARBOR_DRAG="x1,y1,x2,y2"` use a real pointer after 5 s.
All times count from when the loading screen has gone.

**Without a screen,** as in a cloud session: `npm run dev`, then a screenshot with Playwright's Chromium, started with `--use-angle=swiftshader --enable-unsafe-swiftshader`. Both games come up in some 12 s, drawn by WebGL on the processor (tried on 2026-12-30). It shows how things look and says
nothing about speed. Playwright is not among the packages here.

## When a save cannot be read

It is in the program's `localStorage` under `harbor-jelly-save-spoilt`, `…-spoilt-2` and so on, each whole and never written over; the highest number is the latest. The console says which save could not be read and why. The game goes on by itself from the last
good one, `harbor-jelly-save-good`, which is as old as the last opening, or an hour at most.

Bringing one back takes the place of whatever has been played since, so ask the player first. Once whatever could not read it is mended, open the developer tools (Alt+Cmd+I, off a Mac Ctrl+Shift+I) and give the console this, all at once. It keeps the present game
beside it, under `harbor-jelly-save-before-` and the time, and does nothing if there is no such save:

    { const now = 'harbor-jelly-save-v2', spoilt = localStorage.getItem('harbor-jelly-save-spoilt'); if (spoilt) { localStorage.setItem(`harbor-jelly-save-before-${Date.now()}`, localStorage.getItem(now)); localStorage.setItem(now, spoilt); location.reload() } }

**A gap (seen in a trial on 2026-12-30, not mended):** where a save of the first kind, `harbor-jelly-save-v1`, is still there, `Game.load` tries it before the last good one, and the next save writes that old game over the good one. The spoilt one is still put aside.
At such a player copy `harbor-jelly-save-good` before opening the game.

The planner does the same with keys of its own (`src/planner/store.ts`).

`fits` in `game.ts` compares a save with a company that has just begun, so a new field is looked at without anyone adding it. What it refuses must never have been written by an earlier version: try old saves before making it stricter.

## Making GitHub insist on the checks

**Not switched on** (looked up on 2026-12-30: `main` has no protection and no rulesets). GitHub checks every push, but `main` takes a commit that failed, and a commit with `[skip ci]` in its message is not checked at all: run `npm run check:full` for those by hand. Whoever has admin rights can change that:

1. Settings, Rules, Rulesets, New branch ruleset. Name it `main is checked`, make it Active, target the default branch.
2. Tick **Require status checks to pass** and add `check` from GitHub Actions. It is on offer only if it has run in the last week. Leave "Require branches to be up to date" (a second run whenever `main` has moved on) and "Require a pull request" off.
3. Do not add `deep` (the weekly deep check): a commit would wait for it for ever.

`main` then takes only a commit that has passed: push the branch, wait for `gh run watch`, then `git merge --ff-only` and push. A merge that makes a new commit needs that commit pushed to a branch first. Pull requests merged on the website work as ever.

GitHub switches the weekly `deep check` off after 60 days with no commits; Actions, deep check switches it on again. Who last touched the schedule gets the mail when one fails.

## Mutation testing

It breaks the code in small ways and sees whether a test notices. It is not installed, for it adds 161 packages for something done now and then. In a copy of the repository:

    npm install --no-save @stryker-mutator/core @stryker-mutator/vitest-runner
    npx stryker run     # with a stryker.config.json such as this
    { "testRunner": "vitest", "vitest": { "configFile": "vitest.few.ts" }, "concurrency": 2, "mutate": ["src/sim/game.ts:<from>-<to>"] }

Give it single functions, and in that config only the tests that are about them: 165 breaks took two minutes with the quick tests and would have taken twenty with `play.test.ts`. Its first run showed that nothing said how much
time away has to pay, nor that a voyage costs money.

## Tools looked at (2026-12-26 and 2026-12-30)

Taken: fast-check (found two unknown faults on its first day: time lost at every visit, and docks paid too much out of sight) and oxlint with tsgolint, whose type-aware half works with TypeScript 7.

Turned down: typescript-eslint (wants TypeScript below 6.1), dependency-cruiser (does not know TypeScript 7.0 and says "no violations" having read 0 files), ast-grep (56 MB for what a line in `rules.test.ts` does), knip as a
dependency (its finds were exports used in one file; worth `npx knip` before a big clear-out), the Trail of Bits skills (CC BY-SA would come along) and the PR Review Toolkit (parts for other projects); the audit skill asks the same questions. Look at the first two again only if
oxlint lets something through.

Tried on the whole code on 2026-12-30, with `npx`, and not kept: jscpd (what it finds is lines alike: 19 places, 0.4% of `src`, none of them a rule written twice), knip again (nothing: every export is used) and ast-grep (good for a
question asked once). None of them found what was worth finding, which was one thing under two names: that took reading. Of Cursor's pstack only its questions were of use, and `harbor-audit` asks them.
