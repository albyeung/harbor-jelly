# Harbor Jelly

Desktop idle game about running a container port, in a strip along the bottom of the screen that shows the live port. TypeScript, Three.js (WebGPU), Vite, Electron. It runs all day beside other work and is meant to grow for years, to
fifty ports each with a look of its own.

**There are two games here.** Today's (`npm start`) and the planner (`npm run planner`, `src/planner/`), whose deeper and slower economy is to replace it. Today's stays as it is until the user has played the planner and decided. Each has a save, a loop and laws of its
own, and they share the port that is drawn. Whatever is said about the game without naming one is about today's; the planner's guide is `.claude/rules/planner.md`.

## Commands

- `npm start` opens today's game, `npm run planner` the new one; `npm run dev` runs both in a browser (`/` and `/planner.html`).
- `npm run check` before every commit (half a minute). `npm test` after any change to `src/sim/`. `npm run check:full` before anything goes into `main`: push the branch and GitHub runs it, unless a commit says `[skip ci]`.
- `npm run shot` saves `shot.png`. **Always put `fresh=1` in `HARBOR_QUERY` or the URL when testing, or the player's real save is played on.** All switches: `docs/verification.md`.
- `npm run portraits` after changing, adding or reordering a design in Málaga's town, or a ship, good or part of the planner's.

## Rules without exception

1. **Money moves only in `src/sim/game.ts`:** `Game.earn` (income), `pay` (a price), `spend` (a cost that buys nothing) and the few beside them; in the planner only in `src/sim/company.ts`. One port's cash never reaches another.
2. **A save is never lost, never written over unread, never saved broken** (`Game.load`, `Game.save`; the planner's `store.ts`). Neither game touches the other's. Try old saves before making `fits` stricter.
3. **What happens does not hang on what is drawn.** `Terminal.update` works the port out and reads no pose, wave or camera; `Terminal.show` places things and changes nothing.
4. **What is true in sight is true out of sight.** Only the port on screen is run (`Terminal`); every other is averages (`Quiet`, by `outlook.ts`). The user decided this. A rule is written once, on `Port` or `Game`, and asked by both.
5. **Chance in the simulation comes only from `src/sim/random.ts`** (and `Terminal.roll`, a port's own), never `Math.random`; time only from the seconds it is given and `game.time`, which does not begin at 0.
6. **One loop** for each game, in its `main.ts`. Nothing else may run over and over by itself: be moved on by `update`, `show`, `scenery` or the panel's `refresh`, which rest when they should. The few exceptions are listed in `test/rules.test.ts`.
7. **Neither faster nor simpler is ever different.** A change for speed or for tidiness leaves every game as it was, step by step (`docs/verification.md`). What does not come out alike is taken out and brought to the user: whether the game may change is theirs to say.
8. **What nobody has decided is asked, not settled in passing:** `docs/invariants.md`, section 5, and `docs/economy-questions.md`, which is open for the user.
9. **No paid machine, and nothing else that costs money, without the user's word.**
10. **The repository is public.** What is not to be seen yet is not pushed.

`npm run check` holds much of this. The laws in full, and which test holds each, are in `docs/invariants.md`.

## Long calculations and findings

- Whatever keeps the processor busy for more than some two minutes and is not about this computer (playtests, trials, `check:deep`, `bench:accuracy`, comparing speed) goes to GitHub's machines with `npm run remote`, not here: `docs/remote-experiments.md`.
- Every finding about the economy or the running of a port says from what: the whole commit, everything that was asked for, and the seeds. Say whether it was measured, worked out or guessed.
- `main` is the one lasting branch, and where anything else disagrees with it, `main` is right (the user, 2026-12-30). A branch for a piece of work is merged and deleted when it is done.
- Others may be at work on studies and features. Leave their uncommitted files, branches, runs and frozen commits alone.

## How it hangs together

- `src/sim/` is the game. `game.ts`: `Game` (the company, the save) and a `Port` for each terminal (everything decided and owed there). `terminal.ts` runs the port in sight, `quiet.ts` the others, `outlook.ts` and `rates.ts` work out averages, `events.ts` the rare decisions.
- `operations.ts` has the ports at work and the coming and going between them. The game, the tests and the playtests all go through it.
- `src/main.ts` has the loop, the scenery of each port and what the pointer does; `src/ui.ts` the panel; `src/city.ts` Málaga's own town and its panel.
- `src/models/` and `src/malaga/` are what things look like, built with `src/kit.ts` and coloured from `src/style.ts`. They ask nothing of the game at work.
- **What both games show or do alike has one owner, and a change there is seen in both:** the camera (`lens.ts`), the first picture (`rehearsal.ts`), what moves by itself round the port (`Harbor.update`, `Water.stir`, `Folk`), the roads (`sim/traffic.ts`), and a ship on the water (`sim/hull.ts`).
- **One thing has one home and one name.** Look for what already does it before writing anything, by what it does and not by what you would call it. What takes the place of something takes it out in the same change. What can be worked out is not
  remembered beside it. A word means one thing in both games. But two rules that only come to the same today stay two.
- Nearly every file opens with a comment on what it is and why, and constants say what they are for. Read that before looking for a document.

## Where to look

| For | Read |
|---|---|
| Changing a rule of the game, or how near averages have to be | `docs/invariants.md` |
| What the game is meant to be, why its rules are as they are, what was measured | `docs/game-design.md` |
| Adding a mechanic, upgrade, machine, model or port | the `harbor-feature` skill |
| Reviewing a change | the `harbor-audit` skill |
| Tests, switches, saves that cannot be read, checks on GitHub | `docs/verification.md` |
| Cost, what was tried for speed and turned down | `docs/performance.md` |
| Anything visible | `STYLE.md` |
| Past measurements and the economy audit at `27e1276` | `docs/history/`, only when the evidence itself is wanted |
| The economic research and what it left open | `docs/economy-questions.md` |

`.claude/rules/` holds what to know about the simulation, the drawing, the interface and the planner. Each file comes up by itself when a file it is about is opened.

## Keeping the documents

- Every fact, rule and decision has one home. Change it there and point to it from elsewhere. If the code or its comment says it, do not say it again.
- Make a new document only for something lasting that has no home. Progress reports go in the commit or the pull request.
- When something is replaced, take the old words out. Give a measurement its date and commit.
- Keep what was tried and failed: one line where the next person would try it again, the evidence in `docs/history/`.
- This file is read in every session. A line belongs here only if leaving it out would cause a mistake anywhere in the repository.
- With each larger change, look for contradictions and stale claims in what it touches. `test/rules.test.ts` looks whether the files, functions and members of classes that a guide names in backticks are there, and at nothing else in it.
