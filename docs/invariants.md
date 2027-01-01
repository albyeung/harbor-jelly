# What must always be true, and what only happens to be

Laws come first, and a test that breaks one has found a fault. Approximations and balance can be changed by whoever has a reason. What the code does today is no
proof that it is meant: where nobody has decided, section 5 says so. Read this before changing a rule of the game.

## 1. Laws

| | What holds | Held by |
|---|---|---|
| M1 | Money moves only through `Game.earn`, `pay`, `spend` and the few beside them in `game.ts`. Every dollar in a purse can be accounted for | `rules`, `books`, `play` |
| M2 | A decision costs what its button said, once, at the port it was made at. What cannot be had costs nothing and changes nothing. Buying never puts a port in debt | `books` |
| M3 | One port's cash never reaches another. The company has its share of what is taken in, and a cost falls on the port alone. One way round it is open (section 5) | `books` |
| M4 | A box, a stake, a stage of a hull is paid for once, whoever is looking and however often the game is closed | `play`, `save`, `quiet` |
| M5 | Work that is not done and money that is owed stand on the port and in the save. Work is finished by time under cranes that are not stopped, and by nothing else: no list, picture or `Terminal` that is thrown away finishes work, pays anybody or sends a ship to sea | `quiet`, `save`, `play` |
| M5 | Nothing is paid by what has been earned so far (no test holds this half), and time away never pays more than a full quay could make | `books`, `sim` |
| C1 | No box is made or lost between ship, yard and gate, beyond what is on a hook or on wheels at that moment | `play`, `sim` |
| C2 | A ship of the player's own is in one place: at sea, or with the one port that has her on its lists, from the moment it hails her until she puts to sea. In sight or out of it, a ship in port cannot be sold and finishes there before she changes her trade | `play`, `quiet` |
| T1 | Every second is played once: at any number of pictures, at any speed, in sight and out of it. Time behind the loading screen does not count, and a machine too slow to keep up loses what it is more than two minutes behind, and whatever it is behind with Speed above 1 | `ledger`, `play`, `show` |
| T2 | What is due at a port (wages, strikes, storms, typhoons, rush jobs, ships asking) is neither put off nor brought on by looking away, coming back, closing or opening. While the game is closed it goes by | `play`, `save`, `quiet` |
| T3 | Nothing that happens hangs on what is drawn | `show`, `play` |
| T4 | The hour, the tide, the weather and the wait for the next decision go on where they stood when the game is opened again. A decision it was closed on comes up again at its price, with the time it had left. None of them moves on while the game is closed: time away is paid for, not played, as in the computer's sleep | `save` |
| R1 | The same seed and the same moves come to the same, to the last cent | `play`, `rules` |
| S1 | A company comes out of its save as it went in | `books`, `play` |
| S2 | A save is never thrown away. One that cannot be read, or that holds something impossible, is put aside whole where nothing is ever written over it. The last good one takes its place, and the player is told (one gap: `docs/verification.md`, "When a save cannot be read"). With no room to put it aside nothing is saved at all | `save`, `rules` |
| S3 | Nothing impossible is saved over something good: with a number that is none anywhere in the company, the last good save stays and the player is told | `save` |
| P1 | Machines stand where the counts say: cranes, gangs and blocks add up, each in a place that is open and may have it | `sound` in `books` and `play` |
| P2 | Nothing goes past its most or below its least, and nothing saved is `NaN` | `sound` |
| P3 | Every rule of pay and judgement is written once and holds in sight and out of it alike: money, stamps, name, run, fines | `quiet`, `rules`, `forecast` |
| A1 | The simulation knows nothing of the page, the rules nothing of a port at work, a model nothing of the game's state; no file needs itself | `npm run lint` |
| A2 | No failure is passed over in silence: no empty `catch`, no promise dropped | `npm run lint`, `rules` |
| A3 | Neither game's economy knows of the other's: not by a type, nor through a file they share | `rules` |
| U1 | Every button is heard, by one handler | `rules` |

The new game (`npm run planner`, `src/sim/company.ts`) has laws of its own:

| | What holds | Held by |
|---|---|---|
| N1 | The rules are the mockup's: the same plan, news and seed come to the same money, to the last cent | `port` |
| N2 | A port's money buys its points and nothing else, and never leaves it. The company gets its tenth of what is made and no more. No purse goes below nothing | `company` |
| N3 | Points placed and points to place always add up to the points bought, 50 at most | `company`, `planner` |
| N4 | An hour is worth the same however it is played: looked at, away, all at once or in pieces, saved and read again in between | `company` |
| N5 | No load is made or lost, also when a plan changes or the ships grow with ships at the quay | `port` |
| N6 | Staying away loses nothing. A port left alone only ever adds points, and pays for them out of its own purse | `company` |
| N7 | The old game's saves are never read, written or cleared. One of its own that cannot be read is put aside, and nothing is ever written over it | `planner` |
| N8 | Every button is heard, and every page and note can be read whatever the player has done | `rules`, `planner` |
| N9 | A good pays by all the ships an hour that carry it: two fleets with the same goods make what one of both would | `company` |
| N10 | The port in the strip acts out the numbers and never touches them. Every ship in it is one the port sent for, and no two vehicles stand on the same ground | `stage` |
| N11 | What lies on the table reaches the port only when the plan is started. A plan is judged by the ships sent for under it and by no others | `company` |

## 2. Approximations, and how far off they may be

A port out of sight lives by averages (`src/sim/outlook.ts`), because the user decided so, and they are to be laws worked out from speeds and distances, not a curve through measurements. Measured on 2026-12-26 at ports made up by chance: the 99 of
160 that six ships or more left in the half hour that was counted, every box at its average worth. A fifth means 0.8 to 1.25 times.

| | Promise (`forecast.test.ts`, `quiet.test.ts`) | Measured |
|---|---|---|
| Boxes a second, against half an hour of the port itself | nine ports in ten within a fifth, none past 0.6 to 1.6 times | 97 of 99 within a fifth; 0.69 to 1.23 |
| Money a second | seven in ten within a fifth, none past 0.25 to 1.6 times | 84 of 99; 0.29 to 1.44 |
| Chosen ordinary ports | 0.8 to 1.25 times | |
| Payday out of sight | within a second of the minute | |

- **Too much is worse than too little:** it would make looking away the better way to play. So the upper end is the stricter one.
- **Boxes are nearly right almost everywhere. It is the money that is off,** and so mostly who leaves in time: near the limit a little more or less waiting tips every ship of a line one way.
- The most undersold are ports with rather too many ships (down to 0.29). The averages have the queue full all the time; the real one comes and goes. What makes 1.44 at Amber and 1.35 at Rotterdam has not been looked into.
- **Not in the averages at all: berths kept for a line (`Port.homes`) and first call on tractors (`Port.first`).** A port arranged by hand rests at what it would bring in left alone. Arranging one raised takings in sight by over half, so that much may be missing.
  To mend it, `outlook.ts` has to deal lines out to berths and tractors to cranes, be compared with ports really run, and the two come off the list in `test/rules.test.ts`. That changes what players earn, so it is a change to the game.
- **Nor is the extra time that heavy wares take** (marble, bells: `HEFTY`, in `terminal.ts` alone). Out of sight they pay in full and slow no crane, so there looking away pays. Nobody has measured how much. This breaks law P3, and no test notices: the ports made up for `forecast` have no wares.
- A port opens on a likely picture, not on the ships that were there when the game was closed. So for the ships of its lines closing and opening comes out even on average, not to the box. The player's own ships and rush jobs are exact.
- The other yards' ships wait offshore and find it full like the rest. Until 2026-12-26 the averages left that out, and a crowded port with docks made up to 2.6 times too much out of sight.
- Bonuses are paid as ships leave in sight, and evenly out of sight. Whoever switched to a port for every departure could have the average besides. Switching every 45 seconds for half an hour gave 7% more and every 20 seconds 5% less, which is chance; nobody has tried it on purpose. At companies of four developed ports with ships of their own, going on to the next every 60 seconds earned 1.6% less than staying where there was room and 0.6% more where it was crowded (`trials --experiment=looking`, `0fef54e66a`, seeds 1-12).
- **A strike or a storm costs a port out of sight only the time it lasts,** and in sight the queue it leaves as well. With one of 90 seconds every ten minutes, far more than the game has, a port out of sight earned 30% more than one in sight where there was room and 17% more where it was crowded; without any 1% more and 3.5% less (the same trials). Nothing is known of how much it comes to at the rate at which they really happen.

**Left as it is on purpose (2026-12-26): no calibration for now.** To work on it, change `outlook.ts`, run `npm run bench:accuracy` before and after, and look at its `typical` ports first (as chance made them up); `hard` alone (those furthest off) is easily bent to fit. The same code gives the same numbers to
the last digit. `BENCH_KEEP=bench/accuracy.json` writes the new ones down as those to beat. Results at the 71 frozen ports: `docs/history/performance-2026-12.md`.

How long each job takes is worked out (`rates.ts`) from what the machines run by (`motion.ts`). Only how things get in each other's way is measured: the twelve numbers of `FIT`, fitted on 2026-12-26 (`27e1276`) to 142 ordinary ports, of which half come within 5% and
134 within 20%. Of 59 lopsided ports not used for the fitting, 55 come within 20% and the worst is 28% off.

## 3. Balance: no law

It may be changed for a reason, as a change of its own and never in passing. What section 5 and `docs/economy-questions.md` name waits for the user.

Every price, fee, speed, share and chance; `COMPANY_SHARE`, `PAYDAY`, `AWAY_CAP`, the ladders, the wares. Tests in `books`, `play` and `sound` ask the game for a price and check that it is what was paid. The one exception is time
away: `books`, `sim` and `playtest` name its eight hours, its half pace and the 160 boxes of a full quay. Other tests that hold a balance (`sim`, `city`) say so in their names.

## 4. Speed: a target, never a pass or a fail

In `docs/performance.md`. A test may hold that something is not worked out again without need; none may hold how many milliseconds it took.

## 5. Not decided

What the game does today where it is not plain that it is meant. No test holds any of these, unless it says so. Ask before relying on one, and move it up when it is settled.

What touches the economy (pay raises without end, ports in debt, god mode and running costs) is in `docs/economy-questions.md`. Nothing there is to be changed before the user has decided.

- **What is due at a port goes by while the game is closed, but not while the computer sleeps with the game open,** though both are otherwise treated alike: strikes, storms, typhoons, a slowed gate, the wait for rush jobs and for ships asking (`Port.resume`). `save` holds the first half.
- **A ship can carry cash from one port to another, against M3.** She is paid for at the port that builds her, and selling her pays `RESALE` of her price to her home port, which the player can change (`Game.setTrade`, `Game.sell`). The made-up games never change a home, so `books` does not see it.
- **What a late rush job costs.** The code takes the stake, and also reliability, stamps and the run of ships on time (`Terminal.release`, `Port.judge`). A comment in `terminal.ts` and a test's name say the stake is all that is at risk.
- **Shanghai "is deep enough for any ship from the first day",** the game tells the player. That was true until three bigger ships came (`0412f80`): they need dredging there as elsewhere.
