# Stage 2: the first four days at the proposed prices

**Written and committed on 2026-12-28, before any of these games was played.** It is stage 2 of `../economy-proposal/README.md`; stage 1 passed (`../economy-stage-1/RESULTS.md`). The prices are those of `candidate.json`, changed in memory only.

**Played:** Jelly Sound, four days of two sittings (two hours, then an hour and a half), 14 hours of play a game: `advice` and `by eye` with seeds 1 to 3, `advice seldom` with seeds 1 and 2. Eight games, 112 game hours.

## Marks

The words are the proposal's. It did not say how each is to be told, so that is settled here. **All three have to be met.**

| Mark | Told by |
|---|---|
| All followers can pay for port 2 by the end of day 2 | in all five games of `advice` and `advice seldom` the company has $75,000 at the end of the second day's play. Nobody buys it, so the first port is not left alone |
| No day without anything to buy | in all eight games something is bought with cash on each of the four days. Signing a line does not count |
| Nobody stuck | in none of the eight: reliability under 40% for 20 minutes with two lines or more (the second audit's "trouble") that lasts over two hours of play or to the end; or in debt at the end |

Reported beside them and no marks: what the port takes a minute at the end of each day by the averages, before the company's share and wages, and the longest time without buying.

## What it cannot say

- Stage 1 showed that `advice` does not depend on the terminal's own luck. It is varied all the same.
- The proposed prices of licences and of ports from the fifth on are not in force (`patch.ts` does not know them). Nobody here buys either.
- Three seeds find what is common, not what is rare. The players are rules and not people.
- There are no games at today's prices beside these. The third audit's were played by older advice.

## To do it again

`node jobs.mjs` lists the games, `node bundle.mjs worker.ts <file>` makes the player, `node verdict.mjs <folder of results>` gives the verdict.
