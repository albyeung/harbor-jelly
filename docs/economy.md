# How the economy is put together, and how it is judged

Six things that are easily mixed up are kept apart. Each may lean on those above it and never on those below; the linter holds what it can of that.

| | Where | What it is |
|---|---|---|
| Balance | `src/sim/balance/` | Numbers that somebody chose: prices, pay, ports, ships, what a level does. No logic. |
| Equations | `src/sim/economy.ts` | The sums made of them, as plain functions: a price, a bonus, what is kept, time away. |
| Rules | `Port`, `Game`, `outlook.ts` | What happens. They ask the equations. `FIT` in `outlook.ts` is measured, not chosen, and so is no balance. |
| Advice | `src/sim/advice.ts` | One policy worked out from the rules. It knows no price by name, so it follows a change of balance by itself. Its own limits stand at its top. |
| Players | `test/playtest/` | Ways to play. Those in `alone.ts` never hear the advice and measure it from outside. |
| Aims and measures | `test/economy/targets.ts`, `metrics.ts` | What is hoped for, and what is found. Neither knows of the other's figures. |

The player who follows the advice is a yardstick and not the usual player. Nothing here says how people will play or whether they like it.

## To change a number

1. Change it in `src/sim/balance/`. Nothing else needs to be told.
2. `npx vitest run economy.` now shows every price, payment and piece of advice that moved, against `test/economy/today/`. Look it over, then `npx vitest run economy. -u` takes it down as the new state.
3. `npm run economy:quick` (half a minute), and before anything is settled `npm run economy`.

## The tools

- **`npm run check`, `check:full`**: laws, equations, the record of today's economy, the advice at fixed ports. They pass or fail.
- **`npm run economy:quick`**: days of following the advice by the averages, without chance, held against the aims. It never fails. Checked against the games of the third audit: goods yard and town
  complete after 11 hours on day 4 in both, and $238M against $236M in hand after a week. It is blind to jams, events, rush jobs and ships asking to call, and it plays small harbours only.
- **`npm run economy`**: games really played, several kinds of player, three seeds. By hand or once a week on GitHub. It reports and never fails.
- **`npm run economy:prices`**: writes `economy-prices.md`, proposed prices beside today's. The game uses none of them.

## Prices: which purse, and which time

- **What is built at a port is paid by that port,** out of what it keeps: its takings less the company's share and wages.
- **New ports are paid by the company,** out of its share of what all its ports take in at that stage. The two are never held against each other's income.
- **Time to save** is price over the whole income of the purse that pays, with what is in it already taken off, and time away counted as far as it is paid (half, eight hours at most).
- **Time to pay back** is price over what the step adds. A step can be quick to save for and never pay, as most of the town's are, or the other way round.

The proposals in `candidates.ts` fit only what suits them: the goods yard's ladders (still a first price and a growth) and the prices of ports. The quay's early ladders are left alone, because nothing measured speaks against them.

## Known gaps, to be closed before the numbers are balanced

**No swaps.** The advice adds lines and lets them go but never puts one in the place of another. At a week-old port the biggest line in place of a small one adds $31,000 to $39,000 a minute. With the dredging she needs that is paid back in 82 to 83 hours at the
enthusiast's ports, and in 102 to 104 at those of somebody who only follows the advice, which is just past the limit of 100. So there the limit hides it as well. `test/advice.test.ts` holds it as a known failure.

**The jam at the gate.** A stoppage (a storm, a strike) can leave a busy port jammed for an hour or more. How it comes about, from one jammed game replayed and six short runs made for it:

1. While work is stopped the lorries queueing at the booths stand still. After 15 seconds the rule for knots takes each for stuck and lets it through whoever is in front.
2. So they come to stand on each other at the turn into the gate, where each blocks the ground the others need. From then on they get by only by that same rule, once in 15 seconds.
3. The gate passes some 18 boxes a minute in place of about 70, all lorries are taken, the yard fills with imports, cranes wait, ships leave late. The averages know nothing of it, so the advice goes on saying that all is well.

It happened in 1 of 72 stoppages made for the purpose, at a port with everything but the last ladders, and never in the six hours without one. Not counting the time work is stopped as time stuck took away every knot in the same six runs. That is the mend
to try first; it changes how the game plays, so it is not made here. `test/jam.test.ts` holds it as a known failure.

**Nothing pays soon is not fully developed.** `Advisor.standing` tells them apart: `growth` is empty at a week-old port while `unbuilt` is 61. The screen says only that nothing pays for itself soon.

## Going on past the fourth day

Not decided, and not only a matter of prices. Of the 61 steps left at that port only one plan adds much: the last dredging, thirteen steps with it and the biggest line, 31 hours of saving and 111 of payback. The others add next to nothing, since the port has all the ships it
can take: more machines have nothing to do. **A lower price does not make a step worth building that adds nothing.** Ways to look at, each to be measured first:

- the last dredging in several steps, each opening something, in place of one wall of $194M;
- more for a full quay to carry: better terms or bigger ships from lines already signed, or goods worth more, so that the later machines have work;
- places for what is wanted and not needed (sights, looks), honestly shown as such.
