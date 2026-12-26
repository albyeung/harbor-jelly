# What the game costs, and what was found out about it

`CLAUDE.md` says how to build things; this keeps the measurements behind it, so that nobody has to find them out twice. Newest first. All on
the same 2018 laptop (Intel i9-8950HK, Radeon Pro 560X and UHD 630) unless it says otherwise, usually with other programs running.

## How to measure

- `npm run bench`: the simulation without a window, four fixed ports (`bench/scenarios.ts`), about 20 s. Prints processor time for a step and
  a fingerprint of what came of twenty minutes' play. The same fingerprint means the same game. `BENCH_MINUTES=2` is a quick look.
- `npm run bench:app [scenario…] [switch=value…]`: the game in its window, one at a time, some 20 s each: `young`, `finished`, `whole`, `close`, `ports`,
  `hidden`, `switching`. `core` is the page and the graphics process together, in hundredths of one core. `kept` is the share of the time that the game
  has played, and has to be 1. `BENCH_GPU=low` takes the weaker chip.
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

- 24 trips round four ports leave as many geometries, textures, targets and elements behind as 12 do. Nothing leaks.
- Fifty resting ports take 0.006 ms a step between them, and one `outlook` 1.9 ms, once a minute for each.
- Fewer pictures, finished Málaga: 30 a second 60% of a core, 20 a second 50%, 15 a second 41%. Left at 30 (see below).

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

## Known to be untrue out of sight

A port out of sight should bring in what it would in sight. In these two things it does not yet:

- **Berths kept for a line** (`Port.homes`) and
- **first call on tractors for a berth** (`Port.first`).

`outlook.ts` knows neither, so a port arranged by hand rests at what it would bring in left alone. In sight, in a stretched port, arranging it raised
takings by over half; that much of it may be missing. To put it right the laws have to deal lines out to berths and tractors to cranes, be compared with
ports that are really run, as the other laws were, and the two be taken off the list in `test/rules.test.ts`. It changes what players earn
while they look elsewhere, so it is a change to the game and not only to its insides.

## Leave until the game is grown up

- **Memory: the first thing to go for.** About 700 MB for page and graphics process together with one port, and about 1 GB once four have been visited.
  It levels off there and does not leak, but it is a lot for something that stays open all day. Not yet looked into: how it divides between
  geometry, textures, paints and what the browser takes for itself. Begin with that, then with how much scenery is kept (`DRESSED`, `REMEMBERED`).
- **As many pictures as are worth it** (adaptive rendering). It stays at 30 a second; the user decided so on 2026-12-26. Since the `Ledger`, the game
  comes out the same at any number, so it could be fewer when nobody is at the computer, when it runs on its battery or is busy, or when hardly
  anything moves, and 30 again at the first touch. Worth 10 in 100 of a core at 20 and 20 at 15. `PICTURE` in `main.ts` is the one place to change and
  `pictures=<n>` tries it. How it looks has to be judged by eye first.

- Recording draw calls (`BundleGroup`): perhaps 6 in 100 of a core at the very best, and at odds with leaving out what is not in view, with `steady` and with paints that come late.
- Packed arrays in place of objects for vehicles and boxes, and moving the simulation to a worker: it takes 2% of a core.

## Tried or looked into, and turned down

- **`Terminal.configure()` only when something was bought.** It is 2% of the simulation, which is 2% of a core. Marks that someone has to remember to set would cost more than that in mistakes.
- **Faster searches of the yard and of who is near whom.** 6%, 3% and 3% of the simulation.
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
