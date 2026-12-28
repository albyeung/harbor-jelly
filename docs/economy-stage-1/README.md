# Stage 1: do the big projects do what they are priced for?

**Written and committed on 2026-12-28, before any of these ports was played.** It is stage 1 of `../economy-proposal/README.md`; the marks are that document's, unchanged. No price of the game is changed, and the forecast is today's: the
mended one failed its marks and is not used.

## Marks

**Each project brings at least half of what is foretold, and pays back within 150 hours as played.** A project that misses either has failed. By the proposal's own rule one that brings half is then priced at half.

- *Brings*: what the port keeps a minute (after the company's share and wages) with the project less without it, over the 90 minutes after 20 to settle, mean of two seeds. *Foretold*: the same difference by the averages, in `foretold.json`.
- *Pays back*: the price in `candidate.json` over what it brought.
- **Repeats 1 and 2 are the two seeds and alone give the verdict.** Fourteen more repeats say how far such a verdict can be trusted and how many seeds later stages want. If they disagree with it, both are reported and the verdict stands as it is.

## Ports

Ports of the proposal's own courses `c-J-sound` and `c-J-amber`, put together again purchase by purchase. By the averages they keep to the last $100 what the course says at those moments.

| Case | Port | Foretold, a minute |
|---|---|---|
| sound-A | before the fourth dredging, day 4 | $36.3k |
| sound-B | with it and the grand line | $48.5k |
| sound-C | before the fifth, day 9 | $96.8k |
| sound-D | with it, the titan in place of Skerry | $123.2k |
| sound-E | and three crane drives more | $132.2k |
| sound-F | and the third box on tractor, hook and yard crane, with four lines sailing twice as often | $159.0k |
| amber-C, D, E | as C, D, E at Amber | $125.0k, $159.8k, $170.1k |
| none | Jelly Sound as the course ends | $153.8k |
| licences | the same dealing in church bells and paintings, both ways | $267.1k |

| Project | Price | Foretold | Payback foretold | Has to bring |
|---|---|---|---|---|
| Fourth dredging | $15.0M | +$12.2k | 20 h | $6.1k |
| Fifth dredging | $75.0M | +$26.4k | 47 h | $13.2k |
| Three crane drives | $23.7M | +$9.0k | 44 h | $4.5k |
| Big loads and more sailings | $60.0M | +$26.9k | 37 h | $13.4k |
| Fifth dredging, Amber | $105.0M | +$34.8k | 50 h | $17.4k |
| Three crane drives, Amber | $20.7M | +$10.3k | 34 h | $5.1k |
| Bells and paintings | $200.0M | +$113.3k | 29 h | $56.7k |

The first mark is the stricter one for every project here.

## What the proposal left open, and how it was settled

- "A second harbour: three of them": C, D and E at Amber.
- "Big loads": the three steps priced together at $60M. Which lines sail oftener follows the planner's rule in `ports.ts`. The case comes on top of the three drives.
- "Two dear licences against none": the two dearest together, against a port of their own without. They pass or fail as one.
- Better goods count at their average worth, so that luck with dear boxes does not drown the rest. The risky wares keep their real worth, breakages and weight.
- The averages know nothing of how slowly cranes lift church bells, so that forecast is likely too high.

## Repeats and luck

A repeat has dice and a timetable of its own; within it all ports are called at by the same ships at the same moments. (`play2.ts` threw the timetable by the port's number, so its seeds never changed which ships came.) Rush jobs, ships asking to
call and typhoons hang on the terminal's own luck, which no seed moves. Nobody takes any on here and neither harbour has typhoons, so it should change nothing: one run with other luck checks that. Four games of the advice follower, the same but
for luck, show what it does to a player.

| Batch | Runs | Game hours |
|---|---|---|
| 1: the verdict (repeats 1 and 2), and luck | 27 | 56.2 |
| 2: repeats 3 to 6 | 44 | 80.7 |
| 3: repeats 7 to 14, twice as long as batch 2 | 88 | 161.3 |
| 4: repeats 15 and 16 | 22 | 40.3 |
| All | 181 | 338.5 |

## To do it again

`node bundle.mjs play.ts <folder>/play.mjs`, then `node <folder>/play.mjs <case> <repeat>` for one run, `jobs.mjs` for the list, `verdict.mjs <folder of results>` for the verdict. `foretell.ts` makes `foretold.json`; its first argument is the text of
`../economy-proposal/candidate.json`.
