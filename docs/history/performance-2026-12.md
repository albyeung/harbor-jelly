# Performance and accuracy measurements, December 2026

A record, not guidance: what was measured, on what, and what it showed. Current conclusions are in `docs/performance.md` (cost) and `docs/invariants.md`,
section 2 (accuracy of ports out of sight). Apart from this introduction the text is as it stood at commit `27ef1d5`; add new measurements as dated sections and leave the old ones alone.

All on the same 2018 laptop (Intel i9-8950HK, Radeon Pro 560X and UHD 630) unless it says otherwise, usually with other programs running.

## How to measure

- `npm run bench`: the simulation without a window, four fixed ports (`bench/scenarios.ts`), about 20 s. Prints processor time for a step and
  a fingerprint of what came of twenty minutes' play. The same fingerprint means the same game. `BENCH_MINUTES=2` is a quick look.
- `npm run bench:app [scenario…] [switch=value…]`: the game in its window, one at a time, some 20 s each: `young`, `finished`, `whole`, `close`, `ports`,
  `hidden`, `switching`. `core` is the page and the graphics process together, in hundredths of one core. `kept` is the share of the time that the game
  has played, and has to be 1. `BENCH_GPU=low` takes the weaker chip.
- `npm run bench:accuracy`: how near hidden ports come to themselves. `npm run bench:memory`: what each port adds to the memory taken.
- `BENCH_DIST=<folder>` measures another build. **Compare two builds only in turns (old, new, new, old) within the same few minutes**: the same build read 52 and
  61 an hour apart, as the machine got warm. A difference under 3 is noise.
- `hidden` only tells the page that it is hidden; the system still wakes it for pictures, so in truth it takes less.

## Where it stands (2026-12-26, commit `6760b8d` against the branch `foundations`)

| | before | after |
|---|---|---|
| A step without a window, young / middling / finished / crowded port | 0.031 / 0.065 / 0.234 / 0.208 ms | 0.016 / 0.031 / 0.115 / 0.126 ms |
| Finished Málaga on screen, share of a core (in turns) | 61.1, 58.4 | 60.7, 58.9 |
| … working out / placing and scenery, a picture | 0.71 / 1.37 ms | 0.50 / 1.69 ms |
| … gap between pictures, middle / 95 / 99 in 100 | 33.3 / 34.4 / 34.7 ms | 33.3 / 34.4 / 34.7 ms |
| Out of sight (one pair of runs) | 15.0 | 11.2 |
| Going to another port, middle / 95 in 100 | 0.80 / 1.48 s | 0.82 / 1.38 s |
| Game time kept at 16 / 10 / 5 / 2.5 pictures a second | 81 / 49 / 25 / 13% | 100% |

In sight nothing was won: the work moved from the one half to the other. The gain is where there is no picture, or fewer.

- 24 trips round four ports leave as many geometries, textures, targets and elements behind as 12 do. (With more than five ports a little is left behind: see Memory.)
- Fifty resting ports take 0.006 ms a step between them, and one `outlook` 1.9 ms, once a minute for each.
- Fewer pictures, finished Málaga: 30 a second 60% of a core, 20 a second 50%, 15 a second 41%. Left at 30 (see below).

## Where the simulation's time went (2026-12-28)

Profiled without a window (`node --cpu-prof`), at the fixed ports and in whole games played by `test/playtest`. In a borrowed container (Xeon at 2.3 GHz) and on
GitHub's machines, so only the ratios count. Nothing was measured in the window: on screen the simulation is a small part of a core, and nobody should expect to see this there.
It is felt where the game races: tests, playtests, the settings' Speed, and catching up.

| | before | after | |
|---|---|---|---|
| A step at the finished / crowded / middling port, `npm run bench` in turns | 1 | 0.57 / 0.69 / 0.73 | two rounds of two, `npm run remote -- try speed` |
| The same at the finished / crowded / middling / young port, on four of GitHub's machines (run 52353880930) | 1 | 0.70 / 0.61 / 0.83 / 0.91 | 95% ranges 0.66–0.73, 0.59–0.64, 0.73–0.94, 0.84–0.98 |
| 36 games of three hours, six ways of playing | 88 s | 46 s | processor time; all 36 the same to the last cent, and their 36 saves to the last letter |

- Whole games gained less on GitHub's machines than in the container: the 120 of run 52353899273 took 678 s before and 470 after, 31% less, by the clock and with several going at once. Count on that and not on the half.
- **A search that found nothing was made again at every step, through every box in the yard.** When a truck is due and no box may be collected, the gate asks 30 times a second.
  With the counting of exports beside it that was 46% of a growing port's time. `Yard` now knows for each column when its earliest box may be had
  (`soonest`), and counts its boxes as they come and go. The fingerprints are the same, and the same as GitHub's machine had given for the old version.
- **The list of crossings was made afresh for every idle tractor at every step a crane waited.** It never changes, and is now made once: 17% of a crowded port, some 6% of a finished one.
- How it grows, from a quarter built to all of it (107 to 1,680 boxes, 7 to 24 tractors): 0.022 to 0.058 ms a step before, 0.014 to 0.035 after. Nothing left grows faster than the port.
  Two hundred resting ports take no more than ten do, within what can be measured (0.002 ms), a save 0.03 ms.
- **That nothing in play was changed** was seen at every step and not only in the outcome. `f97b967` and the version with both changes, side by side: 36 games of an hour and a half (six ways of playing, open all day or in visits, at the four
  famous harbours, Málaga and Jelly Sound) and 240 ports made up by `setups` (seed 20261228) for ten minutes each, 183 of them with ships late and 164 with ships turned away. After each of 7.7 million steps the dice, cash, permits, trust, pace,
  the counts and the place and state of every ship, crane, tractor and truck, and every ten seconds everything a `Terminal` holds (4,500 to 10,000 values, less `held` and `soonest` themselves): alike in all 276. With one `touch` taken out on
  purpose, 114 of 120 ports came apart, the first within a minute; by their cash at the end only 91 would have been noticed. On GitHub 120 pairs of four-hour games, written down every minute, came out alike as well
  (run 52353899273). Not covered: the window, and any port, player or length of play that was not among these.
- What is left is spread thin. The most is `Vehicle.room`, 11% of a finished port, where every vehicle looks at every other; with some fifty at most that is as it should be.
- **Turned down: passing over tractors that cannot be the nearest.** 8% at a crowded port and nothing in ordinary games, for a margin that somebody would have to keep right.
- `test/yard.test.ts` holds the first of these: it counts what is looked at, not seconds, so it is as good on a busy machine.

## Implement now (done on `foundations`)

- Time kept by a ledger; what a port is due kept with the port; working out apart from drawing; rules of pay written once; `Port.makeup`; the checks
  in `test/rules.test.ts`; the two benchmarks.

## Monitor while building

- **The number of moving models.** 1,146 objects in a finished scene, 371 of which move; placing them all takes 0.19 ms a picture. Worth a tree that
  stands still (`matrixAutoUpdate` off for whole branches) at some five times as many.
- **Kinds of paint.** 17 files make some. Each costs time at opening and a set of draw calls.
- **Triangles.** 2.5 million a picture at a finished Málaga, and the 380 calls that draw them. The next port with a town of its own should not need more.
- **Being there just as ships leave.** Bonuses are paid at the end of a stay in sight and evenly out of sight. Whoever switched to the second could be there for
  every departure and have the average besides. In 30 minutes of switching every 45 or 20 seconds takings went up 7% and down 5%, which is chance;
  nobody has tried to do it on purpose.

## Ports that earn otherwise out of sight (open)

**Unresolved, and left so on purpose on 2026-12-26: no calibration now.** Most ports bring in nearly the same seen or not, and some do not. `npm run bench:accuracy`
measures it at 71 frozen ports (`bench/accuracy.json`), beside what it was when they were chosen. The same code gives the same numbers to the last digit, so
any change in them is the doing of whoever changed something. How many times its real takings a port would have out of sight:

| | money within 5% / within a fifth | money, range | boxes within 5% / within a fifth | boxes, range |
|---|---|---|---|---|
| 60 ports as chance made them up | 18 / 49 | 0.29 to 1.44 | 27 / 58 | 0.69 to 1.18 |
| the 7 hardest | 0 / 1 | 0.29 to 1.44 | 1 / 5 | 0.69 to 1.18 |
| 4 arranged by hand | 2 / 3 | 0.94 to 1.29 | 1 / 4 | 1.04 to 1.11 |

- Boxes are nearly right almost everywhere. **It is the money that is off, and so it is mostly about who leaves in time:** the bonuses hang on it, and near the
  limit a little more or less waiting tips every ship of a line one way.
- **Too little:** ports with somewhat too many ships (Portland, 0.29; Sound with three docks, 0.56). The averages have the queue full all the time. The real one comes and goes.
- **Too much:** 1.44 at Amber and 1.35 at Rotterdam, not looked into.
- **When a yard fills up** behind too slow a gate the averages fall in one step, at the count they take for full (620 in the case looked at); the port itself slides there and holds 670.
  Before and after they agree (18.5 against 18 to 20 boxes a minute, then 4.9 against 5.0).
- It measures `outlook` with every box at its average worth, which is what `Quiet` pays by. Luck with dear boxes is left out.

To improve on it: change `outlook.ts`, run it, and look at `typical` first; `hard` alone is easily bent to fit. `BENCH_KEEP=bench/accuracy.json` writes the new numbers down as the ones to beat.
What may never get worse is held by `test/forecast.test.ts`.

## Known to be untrue out of sight

A port out of sight should bring in what it would in sight. In these two things it does not yet:

- **Berths kept for a line** (`Port.homes`) and
- **first call on tractors for a berth** (`Port.first`).

`outlook.ts` knows neither, so a port arranged by hand rests at what it would bring in left alone. In sight, in a stretched port, arranging it raised
takings by over half; that much of it may be missing. To put it right the laws have to deal lines out to berths and tractors to cranes, be compared with
ports that are really run, as the other laws were, and the two be taken off the list in `test/rules.test.ts`. It changes what players earn
while they look elsewhere, so it is a change to the game and not only to its insides.

## Leave until the game is grown up

- **Memory, measured** (2026-12-26, `npm run bench:memory`; in the window with every port of ten owned and Málaga finished, on the Radeon):

  | | |
  |---|---|
  | A resting port | 6 KB, and 1.2 KB in the save. Fifty are nothing |
  | A finished port at work, without its window | 7 MB; 8.2 after 40 minutes, 9.0 after 160. It slows down but was not seen to stop |
  | One port seen | page 488 MB (objects 159), graphics 189 MB |
  | Each port more that is seen for the first time | 200 MB for the second, then 0 to 35 MB |
  | All ten seen / after a second / a third round | page 792 / 939 / 992 MB, graphics 195 / 199 / 199 MB, objects 159 throughout |

  So it grows with what has been drawn, not with what is owned or played. **It does not quite level off:** from the sixth port on, each visit leaves two or so very
  small textures behind (52 after ten ports, 91 after thirty visits; none with four ports, which is why `switching` never showed it). They are those of a `Crowd`:
  `dismiss` in `main.ts` gives back all of a port's crowds but the first, and nobody gives that back when the port is let go of altogether in `show`. Whether the
  page's own growth comes from that has not been looked into. Not mended here: no further optimisation was wanted.
- **Memory: the first thing to go for.** About 700 MB for page and graphics process together with one port, and about 1 GB once four have been visited.
  It levels off there and does not leak, but it is a lot for something that stays open all day. Not yet looked into: how it divides between
  geometry, textures, paints and what the browser takes for itself. Begin with that, then with how much scenery is kept (`DRESSED`, `REMEMBERED`).
- **As many pictures as are worth it** (done 2026-12-28, at the user's wish; until 2026-12-26 it stayed at 30 on purpose). `src/pace.ts` says how many: 60 while the view moves, 30 for ten seconds after any touch of the strip,
  and otherwise 20, plugged in or not and from however near by. With nobody at the computer for five minutes or the screen locked 15, and 10 on a battery. For one day it was 30 whenever it was plugged in with somebody at it. The user
  would rather have the processor back, tried 15 and saw it jerk a little. **Measured in the window** (finished Málaga, Radeon, the settings in turns of five seconds within one window, there and back, the game open beside it or not): 53 and
  54% of a core at 30, 41 to 46 at 20, 38 and 40 at 15. Runs one after another could not be used: the machine was hot, its processor held to 52%, and the old build came to 18 pictures a second.
- **Shadows and contact shading with fewer pictures:** at 20 they take turns as at 30, so that neither is ever more than one picture, 50 ms, behind. Both for every picture took 46 to 50% of a core, against 41 to 46 in turns. At 15 and
  below a turn would leave them further behind than `STALE` allows, and both are drawn each time; there that cost no more than could be measured.
- **What stands still is not sent again, but it is drawn again** (counted 2026-12-28 at a finished Málaga, everything written to the chip compared with what it held): 242 KB in 110 goes for each picture, of which 2.4 KB in 9 goes were there already. 172 KB
  are the swell of the water. Of 239 things drawn, shadows and shading counted in, 194 had not moved. To leave those out, the still part would have to be kept as a picture with its depths and laid under the rest. Not built: it is a second way of drawing
  everything, the shadows of what moves fall on what does not, and light, haze and water change under it all day.
- **Parts of the picture at paces of their own:** not worth it. What is out of view is not drawn at all, and placing everything that moves takes 0.19 ms. Shadows and contact shading already take turns. Nor is there anything to get ready beyond the edge
  before the view gets there, as a map has to: each picture is made whole from what stands in the port, however fast it goes by.
- Recording draw calls (`BundleGroup`): perhaps 6 in 100 of a core at the very best, and at odds with leaving out what is not in view, with `steady` and with paints that come late.
- Packed arrays in place of objects for vehicles and boxes, and moving the simulation to a worker: it takes 2% of a core.

## Tried or looked into, and turned down

- **`Terminal.configure()` only when something was bought.** It is 2% of the simulation, which is 2% of a core. Marks that someone has to remember to set would cost more than that in mistakes.
- **Faster searches of who is near whom.** 3% and 3% of the simulation. (Searching the yard stood here too, at 6%. That was measured where there was mostly something to find.
  Where there was not it took a quarter to a half: see "Where the simulation's time went".)
- **Freezing models that stand still:** under 0.3% of a core today (see above).
- **Sending most values to the chip less often:** saved under 3 in 100 where it was tried. **Waking for 30 pictures a second in place of 60:** nothing.

## From earlier

- Where a finished port's share of a core went (57, in turns on a quiet machine): 20 drawing the port, 9 passes with nothing in them (contact
  shading 6, shadows 3), 5 handing the picture over, 16 the game, the scenery and the interface, 9 with the loop standing still.
- Ten finished ports, Málaga on screen: 64% of a core and 660 MB with every port simulated, 55% and 410 MB with the others at rest.
- Coins, amounts and counters painted once and only moved: 68% to 57%, where none at all takes 56%.
- Everything drawn once behind the loading screen: some 90 paints used to come after the opening, now one or none; the next port takes 0.8 s and not 8.
- `rounded()`, `post()`, `round()` and `joined()` in `kit.ts` made fast: Málaga opens in three seconds and not ten.
- Sharpness once went down to a half and stayed there, which looked hazy close up. Hence the floor of 0.65 and the second try.
