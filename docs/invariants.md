# What must always be true, and what only happens to be

Four kinds of statement about the game, kept apart on purpose. The first kind is law, and a test that breaks one has found a fault. The others can be
changed by whoever has a reason. What the code does today is no proof that it is meant: where nobody has decided, it says so at the end.

## 1. Laws

| | What holds | Held by |
|---|---|---|
| M1 | Money moves only through `Game.earn`, `pay`, `spend` and the few beside them in `game.ts`. Every dollar in a purse can be accounted for | `rules`, `books`, `play` |
| M2 | A decision costs what its button said, once, at the port it was made at. What cannot be had costs nothing and changes nothing. Buying never puts a port in debt | `books` |
| M3 | One port's cash never reaches another. The company has its share of what is taken in, and a cost falls on the port alone | `books` |
| M4 | A box, a stake, a stage of a hull is paid for once, whoever is looking and however often the game is closed | `play`, `save`, `quiet` |
| M5 | Nothing is paid by what has been earned so far, and time away never pays more than a full quay could make | `books`, `sim` |
| C1 | No box is made or lost between ship, yard and gate, beyond what is on a hook or on wheels at that moment | `play`, `sim` |
| T1 | Every second is played once: at any number of pictures, at any speed, in sight and out of it | `ledger`, `play`, `show` |
| T2 | What is due at a port (wages, strikes, storms, typhoons, rush jobs, ships asking) is neither put off nor brought on by looking away, coming back, closing or opening | `play`, `save`, `quiet` |
| T4 | The hour, the tide, the weather and the wait for the next decision go on where they stood when the game is opened again. A decision it was closed on comes up again at its price, with the time it had left. None of them moves on while the game is closed: time away is paid for, not played, as in the computer's sleep | `save` |
| T3 | Nothing that happens hangs on what is drawn | `show`, `play` |
| R1 | The same seed and the same moves come to the same, to the last cent | `play`, `rules` |
| S1 | A company comes out of its save as it went in | `books`, `play` |
| S2 | A save is never thrown away. One that cannot be read, or that holds something impossible, is put aside whole where nothing is ever written over it. The last good one takes its place, and the player is told. With no room to put it aside nothing is saved at all | `save`, `rules` |
| S3 | Nothing impossible is saved over something good: with a number that is none anywhere in the company, the last good save stays and the player is told | `save` |
| P1 | Machines stand where the counts say: cranes, gangs and blocks add up, each in a place that is open and may have it | `sound` in `books` and `play` |
| P2 | Nothing goes past its most or below its least, and nothing saved is `NaN` | `sound` |
| P3 | Every rule of pay and judgement is written once and holds in sight and out of it alike: money, stamps, name, run, fines | `quiet`, `rules`, `forecast` |
| A1 | The simulation knows nothing of the page, the rules nothing of a port at work, a model nothing of the game's state; no file needs itself | `npm run lint` |
| A2 | No failure is passed over in silence: no empty `catch`, no promise dropped | `npm run lint`, `rules` |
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

## 2. Approximations, and how far off they may be

A port out of sight lives by averages, because the user decided so (`CLAUDE.md`, Layout). Measured on 2026-12-26 at ports made up by chance,
the 99 of 160 that six ships or more left in the half hour that was counted, every box at its average worth:

| | Promise | Measured |
|---|---|---|
| Boxes a second, against half an hour of the port itself | nine ports in ten within a fifth, none past 0.6 to 1.6 times | 97 of 99 within a fifth; 0.69 to 1.23 |
| Money a second | seven in ten within a fifth, none past 0.25 to 1.6 times | 84 of 99; 0.29 to 1.44 |
| Chosen ordinary ports | 0.8 to 1.25 times | `quiet.test.ts` |
| Payday out of sight | within a second of the minute | |

- Too much is worse than too little: it would make looking away the better way to play. So the upper end is the stricter one.
- The most undersold are ports with rather too many ships. The averages have the queue full all the time; the real one comes and goes, and some
  ships still leave in time.
- Not in the averages at all: berths kept for a line, first call on tractors (`docs/performance.md`).
- A port opens on a likely picture, not on the ships that were there when the game was closed. So for the
  ships of its lines closing and opening comes out even on average, not to the box. The player's own ships and rush jobs are exact.
- Fruit that was waiting to be paid for as a ship left is lost if the game is closed on her.

## 3. Balance: anybody may change it

Every price, fee, speed, share and chance; `COMPANY_SHARE`, `PAYDAY`, `AWAY_CAP`, the ladders, the wares. No test in `books`, `play` or `sound` names one
of these numbers: they ask the game for the price and check that it is what was paid. Tests in `sim` and `city` that do hold a balance say so in their names.

## 4. Speed: a target, never a pass or a fail

In `docs/performance.md`. A test may hold that something is not worked out again without need; none may hold how many milliseconds it took.

## 5. Not decided

What the game does today where it is not plain that it is meant. No test holds any of these. Ask before relying on one, and move it up when it is settled.

What touches the economy (pay raises without end, ports in debt, god mode and running costs) is in `docs/economy-questions.md`, for the economic
investigation. Nothing there is to be changed before that has come to its conclusions.

- **A strike or a storm goes by while the game is closed, but not while the computer sleeps with the game open,** though both are otherwise treated alike.
