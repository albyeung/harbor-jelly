# Second economy audit: what is measured, and how, written before the runs

**Baseline:** commit `f8ffce3` ("Check every branch on GitHub, and say how to make it insist"), tagged `economy-baseline-2`. Written on 2026-12-26 before any of the
runs below, after a trial of three two-day runs a version that only checked that the tools work. No number of the game's economy is changed for it.

## Questions

1. Progression: when are milestones reached, on three clocks and by the number of check-ins?
2. Intermittent play: what does one check-in lead to?
3. Recoverability: how often do ports get into trouble, for how long, and what gets them out?
4. Which change since the first audit does each difference come from?

Money earned is reported, but is not what anything is ranked by.

## Versions

| Name | Commit | Game | Players |
|---|---|---|---|
| First | `27e1276` | as first audited | as first audited |
| Crews out | `76b315b` | no crews; machines faster by level | as first audited, less hiring and promoting |
| New advice | `6760b8d` | advice names a line only when one would pay; cards say what a line would add | read the new advice and cards |
| **Baseline** | `f8ffce3` | faults with time, saves and resting ports mended; hour and decisions kept over closing | the same |

A step from one version to the next changes the game and, for the first two, the players with it, because the screen they read changed. The two cannot be told apart.
The seeds are the same but the versions draw on chance differently, so versions are compared as independent groups.

## Players and hours

As in `players.ts`. Changed since the first audit: a line is judged by what its card says today (brings more; brings more but ships may leave late; the port would
be poorer), and the advice follower signs the line the advice names. `careful` leaves alone a line whose card warns of late ships. The fleet player orders ships while
the berths are said to be under 60% busy, since no card gives the pace per box any longer.

- `always`: eight hours left open. 12 seeds.
- `visits`: a quarter of an hour, four times a day, five days: 20 check-ins. 24 seeds.
- `glances`: three minutes, six times a day, five days: 30 check-ins. New. The first decision used to come up 8 to 12 minutes into every session, so shorter ones never met any. 24 seeds.
- `workday`: eight hours open, sixteen shut, three days. 6 seeds.

## Measures

**Milestones**, as in the first audit, with the number of check-ins. A share of runs that never got there is reported as such, and a quantile beyond the end of the runs is "not reached".

**A check-in** is put in the highest class it reaches, by the first port (a new port counts as well):

- *new step*: something the company never had: a berth or other yard, a dredging, a first step of any kind of upgrade, goods building or town place, more lines than ever before, a first ship of its own, another port;
- *growth*: none of these, but what the port is good for in the long run (`outlook`, dollars a minute) is at least 5% higher at the end than at the start;
- *small step*: something was bought or signed, without either;
- *nothing*: nothing was bought or signed.

"Meaningful" is the first two together. The 5% is a judgement: 2% and 10% are reported beside it. A *setback* is a check-in that ends with that figure 5% lower than it began.
The longest run of check-ins in a row without a meaningful one is reported too.

What holds the port at the end of a check-in is what stands between it and the next thing its advice asks for.

**Trouble**: at least two lines and a reliability below 40% for 20 minutes of play on end, seen every five minutes. Over again when reliability is back at 60% or more.

**Recovery** (`recover.ts`): ports built by the advice follower, spoilt in one way (the two biggest lines on offer signed at once; or a purse ten minutes' takings below nothing), left alone, and
then visited by somebody or nobody. *Well again*: reliability at 80% or more and no debt for a quarter of an hour on end. *Outgrown*: well again and good for 10% more than before the harm.

## Uncertainty

Intervals are 95%. Shares: Wilson. Differences between versions and medians: bootstrap over runs (10,000 draws), a run being the unit, never a check-in.
With 12 to 24 runs a group only large differences can be told from chance, and many are looked at: a single interval that just clears nothing is a hint and not a finding.

## What this cannot say

How people really play, whether they enjoy it, come back or pay. The players are rules, and the shares of players of each kind are unknown, so no figure is averaged over them.

## Added on 26 December 2026, after the first results

Written when the short visits (`glances`, both ends) and the baseline's `visits` were in, and **before any run of the baseline left open or by the workday had been made**. Everything above
stands as it was. No run was added: these are further readings of the runs already planned, asked for by the owner of the game, who also said that **the player who leaves the port open all day is
the one the game is meant for**. `always` and `workday` therefore come first in the report, and the others beside them.

- **What holds the port, minute by minute** (`focus.mjs`): of the minutes the first port is in sight, the share in which the next thing its advice asks for wants cash, wants permits (alone or with cash), or could be had.
- **New steps in a run, and the longest wait between two of them**, in minutes of play. For whoever never closes the game there are no check-ins to count. A new step is what it is above, so a thing bought again or a line signed again is none.
- **Genuine growth**: a check-in's growth counts only if it takes the port at least 2% above the best it had been good for before. The rest is ground won back.
- **Strategy and frequency**: players who look equally often but play differently (advice follower, careful, optimizer, expansionist: once a minute) against players who do the same less often
  (spectator, once an hour, against advice follower) and players who look seldom but use more of the game (casual). They were not made for this: the spectator does one thing a look and the advice follower up to three.
- **What a port that is held up could have done** (`alternatives.ts`): each port put together again from its record, and every step it could pay for weighed by the game's own averages. A calculation and
  not a run: it says what a step is worth in the long run, not what a player would make of it. "Worthwhile" is the 5% used above.
- **Each version against the one before** for time in trouble, ships late, new steps, permits earned and pace. A version is a bundle of changes, and the first two steps change the players' reading of the screen as well, so nothing smaller than a bundle can be credited.

## Added after every result was in

Looked at only to explain what had been seen, so these are leads and not tests: whether a paying line's card would have warned of late ships (`alternatives.ts`), and how late ships follow a signing, go with time
held by permits, and undo the hourly player (`after.mjs`). New steps and waits hour by hour are the measure above, cut finer. No run was added.
