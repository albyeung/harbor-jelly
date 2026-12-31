---
name: harbor-audit
description: Audit a change to Harbor Jelly, or a part of the game, for broken laws (money, boxes, time, saves, sight and out of sight), wrong layers, silent failures, things said or done twice and tests that prove nothing. Use before merging anything that touches src/sim, main.ts or the save, after adding a mechanic, or when asked to audit, review or simplify the game.
---

# Auditing Harbor Jelly

The checks do the holding; this is for what they cannot see. Read `docs/invariants.md` first, and `docs/verification.md` for the commands.

## 1. See what is being audited

`git diff main...HEAD --stat`, then the diff. With no change given, take the part named, or ask which. Leave files alone that somebody else has uncommitted.
Run `npm run check`. If it fails, that comes first.

## 2. Ask of each change

Answer from the code, with the line. "Probably" is not an answer: write a test that would show it.

- **Money.** Can it be paid twice, or not at all? What if the player closes the game, or goes to another port, halfway? In god mode? With an empty purse?
- **Both halves.** Whatever `Terminal` does for a port in sight, what do `Quiet` and `outlook` do out of it? Money, but also stamps, name, run, record, permits.
- **Time.** What starts afresh in a constructor, though the player only looked away? What is kept in `Terminal`, `Quiet` or `Events` that belongs to the port? Is it in `clocks`?
- **Saves.** A new field: what does an old save give? Does `restore` cope? What if it throws?
- **Drawing.** Does `update` read a pose, or `show` change what happens?
- **Kept answers.** What was it worked out from, and does the key (`Port.makeup`) change with all of that?
- **Left running.** What does it come to after a month? Anything that multiplies, adds up without end, or answers for a player who is not there?
- **Silence.** Where does it carry on after something went wrong, and who is told?
- **Fifty ports.** Does it grow with the ports, the boxes or the pictures? Say how.

- **Twice.** Is there something that does this already, or a word that means something else elsewhere? Is a comment asking for two places to be kept in step? Then make it one.

## 3. Where it is simplicity that is asked about

Look for whole things too many (a second copy, a state that follows from another, an option, a layer), not for long files or lines alike.

- **The same, or alike by chance?** Follow both to their callers: unit, how long it lives, who may change it. If one could be changed on its own for a good reason, they stay two, and a comment says why (`Terminal.release` and `Quiet.leave`, the two wakes in `sim/hull.ts`).
- **Who asks for it?** The compiler and knip find what nobody imports. They do not find a field that is written and never read, an option no caller gives, a branch no value reaches, a style no element wears.
- **Where does it go?** Into what already knows the most about it. A new layer has to take away more than it brings.
- **Show that nothing changed** (`docs/verification.md`, under a change for speed) before the old one goes, one commit for each thing. A fault that turns up is told and mended by itself, not in passing.

## 4. Ask of each test

- Would it fail if the thing were broken? Break it, run it, put it back. Say that you did.
- Does it work the answer out the way the code does? Then it only says that the code is itself.
- Do the game and the test go through the same code? Then neither sees what that code gets wrong, and comparing two versions shows only that nothing moved. Something has to look from outside: what a player would miss, a sum come by another way, the game in its window.
- Does the case ever come up? Count it.
- Is it a law, or today's balance? A price does not belong in a test of a law.

## 5. Look harder where it matters

- Money, time, saves or averages: the deep check, `npm run remote -- submit deep --seeds=1-4`.
- A change that ought to change nothing in play: `submit speed --against=main` and `submit plays --players=advice,casual,optimizer --seeds=1-20 --length=4h --every=1m --against=main`.
  Every pair has to be alike, on the way and at the end. If one is not, it is no change for speed: set that part aside and ask the user.

Both run on GitHub's machines and need the branch pushed. Read `docs/remote-experiments.md` first: others may be using the two places.

## 6. Report

Worst first: what goes wrong for the player, the steps that show it, the line, and whether you saw it happen or only read it. Then what was checked and held, and what was not
checked. For every figure from a run: the whole commit, what was asked for and the seeds. Do not mend the balance to please a test, and do not settle what is under "Not decided"
in `docs/invariants.md`: bring it to the user.
