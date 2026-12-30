---
paths:
  - "planner.html"
  - "pictures.html"
  - "src/planner/**"
  - "src/sim/{company,port,news,plan,self,stint,saved}.ts"
  - "src/sim/balance/**"
  - "src/models/{traders,cargo,parts}.ts"
  - "docs/planner/**"
  - "test/{company,planner,port,stage}.test.ts"
  - "bench/planner.bench.ts"
---

# The planner: the new game

The user is replacing the economy of today's game with a deeper and slower one: points spread over the twelve parts of a port, and the player's own choice of ships and goods. It is a page of its own (`planner.html`) with a save of its own, so today's
game stays as it is until the user has played this one and decided. Only Málaga, and no other ports yet. The strip shows today's Málaga in full, town, sights and cats, but none of that is bought or does anything yet: the money for it comes later.

Its laws are N1 to N10 in `docs/invariants.md`, its look is under "The planner" in `STYLE.md`.

## What the user decided

- Nothing is lost by staying away. A port left alone for two days runs itself, but worse than a player would. No orders with a deadline, no planning ahead.
- A port's money never leaves it; the company gets a tenth. At 50 points a port is done and money piles up.
- One good each way on a ship. A kind of ship may come in several fleets (`Line` in `port.ts`), each with goods and a number of its own, and a good's price falls with all the ships that carry it, whichever fleet they are of (`trade`).
- News holds for 48 hours at least. Falling short costs money and never punishes.
- **A plan counts only once it is started** (2026-12-30). What the player changes lies on the table (`lines`, `placed`) until they press Start plan, which stands where Done does while anything is changed. Escape leaves it there. Points and vouchers are bought at once.
- **How a plan does can be seen at any time, not only after time away** (2026-12-30): lately and for as long as it ran, against the ten plans before it, with the use of each part in per cent. Every start is a new record (`stint.ts`), and Count from now begins one without a
  change. Only ships sent for under a plan count for it.
- **Never show a best plan, a score of a plan that has not run, or an exact "needed, missing, spare" for it:** finding out is the game. What goods need is said as a lot, some or a little.
- Every bad outcome names its cause in plain words. No invented terms, no legend, no chances in per cent.
- **The user plays the one on the desk.** The page in the browser is kept as it is, for a look at the port away from the computer (their word, 2026-12-30): don't work on it or hold changes back for it unless they ask.
- A small port works quicker with smaller ships, for the same money an hour (`SIZES` in `balance/growth.ts`), so that a new player sees something happen every minute or two and a grown port can be left for days. That is the answer to
  "it starts too slow", so keep it when changing prices. When ships grow exactly as much goes in and out as before, so a fleet may come to 2½ ships an hour: rounded, a new point could cost a port 7% of what it made (measured at `d090862`).

## Running it

- `npm run planner` builds and opens it: the strip, and the planner over the whole screen above it. Its save lies in a folder of its own, so both games can be open at once. In a browser: `npm run dev`, then `/planner.html`.
- Switches, in the address or in `HARBOR_QUERY`: `fresh`, `seed=<n>`, `skip=<hours>`, `points=<n>`, `purse=<thousands>`, `money=<thousands>`, `free`, `speed=<n>`, `open=plan|goods|performance|company`, `light` (the port as a phone draws it), `still` (only the
  picture of it), and today's `hour`, `weather`, `zoom`, `x`, `up`, `wide`, `flat`, `sharp` and `pictures`.
- `npm run bench:planner` plays it by two made-up players and prints when each point came.
- `test/port.test.ts` holds the rules to the mockup they came from (`docs/planner/`, never changed) to the same cent, `test/company.test.ts` the money, the time and the save, `test/planner.test.ts` every page, note and the store, `test/stage.test.ts` the
  port in the strip.
- After changing a model of its own (`traders.ts`, the seven kinds of ship; `cargo.ts`, the 25 goods; `parts.ts`, what each part puts up): `npm run portraits -- planner` retakes the card pictures.

## Where things are

- `src/sim/balance/` has every number, `sim/port.ts` one port step by step, `sim/plan.ts` sums about a plan, `sim/self.ts` what a port does by itself, `sim/stint.ts` how each plan did, `sim/company.ts` the money, the clock and the save. Money is in thousands of dollars. The clock goes in beats of
  5.36 s and may be owed any number of them; a step of the port is one, two or four.
- `src/planner/pages.ts` is all markup, `words.ts` all words, `store.ts` the save, `main.ts` the one loop and what is pressed.
- **The 3D port acts out the numbers and never touches them.** `stage.ts` moves ships (`trader.ts`) and the machines of today's game, `view.ts` is the scene, camera and pointer round it.

## What to watch for

- `sim/port.ts` unloads a ship quicker than cranes can. So she may stay a while after the port has let her go, if nobody waits for her berth (`LINGER`), and what the machines cannot do in time comes or goes a unit at a time.
- After time away everything is put in order at once (`settle`). Whatever the stage remembers about a vehicle has to be forgotten there together: once the tractors kept their rest but lost their places, and the first crane to want one stopped every picture from then on.
- An error in a picture is told in the console and the stage is put in order from the numbers (`again`), so that it can never stop the port for good.
- Hulls are used again (`rename` in `trader.ts`).
- In a browser the page waits for nothing: the port is got ready behind a picture of it (`still.webp`), and `means.ts` says how much of it a machine draws. A phone that is asked too much takes the page away and tells nobody, so a mark is left while the port opens, and one
  that is still there the next time means a step down. WebGPU only in Chrome and its like on a computer; every other browser gets WebGL. None of this holds for the window on the desk.
