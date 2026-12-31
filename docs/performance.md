# Performance

The game runs all day beside other work, so judge it by what it takes all day (`core`, memory, the graphics chip) and not by its fastest frame. Speed is a target, never a
pass or a fail: a test may count what is worked out, none may hold how many milliseconds it took.

This page is what holds now. A gain that others could use becomes a rule in `.claude/rules/`, with a test that counts. The measurements behind it, with machines, commits and run numbers, are in `docs/history/performance-2026-12.md`.

## Measuring

| Command | Measures | Notes |
|---|---|---|
| `npm run bench` | a step of the simulation at four fixed ports, and a fingerprint of twenty minutes' play | the same fingerprint means the same game at those four, which have no wares, own ships, other yards or rush jobs. `BENCH_MINUTES=2` for a quick look |
| `npm run bench:app [scenario…] [switch=value…]` | the game in its window: `young`, `finished`, `whole`, `close`, `ports`, `hidden`, `switching` | `core` is page and graphics process together, in hundredths of one core. `kept` is the share of time the game has played and has to be 1. `BENCH_GPU=low` takes the weaker chip, `BENCH_DIST=<folder>` another build |
| `npm run bench:memory` | what each port adds to memory | about this computer, so run it here |
| `npm run remote -- submit speed --against=main` | whether one version is faster, by what share, and whether both play alike | `docs/remote-experiments.md` |

- **Speed is measured the way the game runs, in one file.** The window has one bundle, the playtests' workers on GitHub's machines have another, and `npm run bench` and `submit speed` make one too (`bench/sim.mjs`). Until 2026-12-31 those two went through vitest,
  file by file. A step at the crowded port took 94 µs that way, 56 in a bundle in Node and 38 in the window, and `a58b9c7` came out 1.23 times as slow as `3848bb7`, where bundle and window both say 0.97 (the window 0.93 to 1.01; five rounds in turns).
  So a figure from before that day cannot be held against a new one, and a small gain or loss found then may be vitest's. What vitest still runs (tests, `deep`, `bench:accuracy`, `bench:memory`) says nothing about speed.
- Compare two builds only in turns (old, new, new, old) within the same few minutes. The same build took 52 and 61 hundredths of a core an hour apart as the machine warmed up. A difference under 3 is noise.
- `hidden` only tells the page that it is hidden. The system still wakes it for pictures, so in truth it takes less.
- Profile without a window (`node --cpu-prof`), and a port that is held up as well as one that runs. The largest saving so far was a search that found nothing and was made again at every step (`Yard.soonest`).

## Where the cost lies

Measured at a finished Málaga on a 2018 laptop (i9-8950HK, Radeon Pro 560X), December 2026.

- **Drawing is nearly all of it.** 53 to 54% of a core at 30 pictures a second, 41 to 46% at 20, 38 to 40% at 15. The simulation is some 2% of a core.
- **A step of the simulation** took 0.115 ms at a finished port on 26 December, and since `31d0631` some three tenths less, both through vitest; in the window a step is somewhat over a third of that. This is felt only where the game races: tests, playtests, Speed, catching up.
- **Ports out of sight are nothing.** Fifty take 0.006 ms a step between them, and one `outlook` 1.9 ms, once a minute for each.
- **The weak chip to keep in mind** is the Intel UHD 630 of the same laptop (`BENCH_GPU=low`). Málaga with everything built keeps 30 pictures a second on it, at the sharpness the game picks for it.
- **On weak graphics most of the cost is the number of triangles:** 2.5 million a picture, in 380 draw calls. The next port with a town of its own should not need more.
- **Memory** (page and graphics process) is some 680 MB with one port seen, 990 with all ten, and 1,190 after a third round of visits. It grows with what has been drawn, not with what is owned or played.

## Open

- **A small leak.** From the sixth port seen on, each visit leaves about two very small textures behind. `dismiss` in `main.ts` gives back every `Crowd` of a port but the first, and `show` does not
  give that one back when it lets go of the port. Left alone on 2026-12-26 because no further optimisation was wanted then.
- **Memory is the first thing to go for** when it is taken up. Not yet looked into: how it divides between geometry, textures, paints and the browser. Begin there, then with how much
  scenery is kept (`DRESSED`, `REMEMBERED`).
- **Watch while building:** the number of moving models (371; a standing tree with `matrixAutoUpdate` off is worth it at some five times as many), the files that make paints of their own (listed in
  `test/rules.test.ts`), and the triangles.

## Decided

- **Pictures a second** (`src/pace.ts`), at the user's wish on 2026-12-28: 60 while the view moves, 30 for ten seconds after a touch, otherwise 20, plugged in or not. With nobody at the computer 15, and 10 on a battery.
  The user would rather have the processor back, tried 15 and saw it jerk.
- **Shadows and contact shading take turns** down to 20 pictures a second. Below that a turn would leave them further behind than `STALE` allows, so both are drawn each time.

## Put off until the game is grown up

- Recording draw calls (`BundleGroup`): perhaps 6 in 100 of a core at best, and at odds with leaving out what is not in view, with `steady` and with paints that come late.
- Packed arrays for vehicles and boxes, and the simulation in a worker: the simulation is 2% of a core.

## Turned down

Look here before trying one again.

| Idea | Why not |
|---|---|
| `Terminal.configure()` only when something was bought | It is 2% of the simulation. Marks that someone has to remember to set cost more than that in mistakes |
| Faster searches of who is near whom | 3% and 3% of the simulation |
| Passing over tractors that cannot be the nearest | 8% at a crowded port and nothing in ordinary games, for a margin somebody has to keep right |
| Freezing models that stand still | Under 0.3% of a core |
| Keeping the still part of the picture and drawing only what moves | 194 of 239 things drawn had not moved, but it is a second way of drawing everything, under shadows, light, haze and water that change all day |
| Parts of the picture at paces of their own | What is out of view is not drawn, and placing all that moves takes 0.19 ms |
| Sending most values to the chip less often | Under 3 in 100 where it was tried |
| Waking for 30 pictures a second in place of 60 | Nothing |
