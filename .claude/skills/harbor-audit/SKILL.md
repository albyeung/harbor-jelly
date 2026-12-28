---
name: harbor-audit
description: Audit a change to Harbor Jelly, or a part of the game, for broken laws (money, boxes, time, saves, sight and out of sight), wrong layers, silent failures and tests that prove nothing. Use before merging anything that touches src/sim, main.ts or the save, after adding a mechanic, or when asked to audit or review the game.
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

## 3. Ask of each test

- Would it fail if the thing were broken? Break it, run it, put it back. Say that you did.
- Does it work the answer out the way the code does? Then it only says that the code is itself.
- Does the case ever come up? Count it.
- Is it a law, or today's balance? A price does not belong in a test of a law.

## 4. Look harder where it matters

For money, time, saves or averages: `npm run remote -- submit deep --seeds=1-4` (on GitHub's machines; the branch has to be pushed). A change that ought to change nothing in play:
`npm run remote -- submit speed --against=main` and `submit plays --players=advice,casual,optimizer --seeds=1-20 --length=4h --every=1m --against=main`. Every pair has to be alike, on the way and at the end. If one is not, it is no
change for speed: set that part aside and ask the user.

Nothing that takes longer than some two minutes is done on the user's computer unless it is about that computer (`docs/remote-experiments.md`). Look at `npm run remote -- list` first: others may be using the two places.

## 5. Report

For every figure from a run: the whole commit, what was asked for and the seeds (`summary.json` has them).

Worst first: what goes wrong for the player, the steps that show it, the line, and whether you saw it happen or only read it. Then what was checked and held, and what was not
checked. Do not mend the balance to please a test, and do not settle what is under "Not decided": bring it to the user.
