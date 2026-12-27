# The mended forecast: tried on ports kept back, and not taken

2026-12-27. **It failed one of the ten marks set down for the game's own play (`CRITERIA.md`), so it is not taken and was not touched again.** The game is as it was; the forecast is `forecast.patch`.
44.11 of 45 game hours were used.

## What was mended

All of it is how the machines work, the same at every harbour. The numbers in brackets are measured.

1. **Lifts.** A yard crane loads a lorry nearly always a box at a time. Exports lie in the piles the lorries left, and a lift ends where a pile does. A stack is no higher than it may be. At the quay four boxes on a hook for three are two lifts, not one and a third.
2. **Waiting at the stacks.** No more vehicles can be ahead of one than there are places beside the block (4.1).
3. **Yard cranes hold up quay cranes.** The place under a quay crane is promised to its tractor until that is emptied at the stacks, and two jobs in three (0.65) are at the same place as the last. This was missing altogether.
4. **Each quay crane waits once for a ship's first export,** as nothing is fetched ahead before her last import is off.

Four more measured constants moved a little (`jam`, `dig`, `sharp`, `spill`). It takes hardly longer than today's (0.64 ms against 0.62).

## What came of it

Nine new ports and two purchases at each, 27 runs of 20 + 45 minutes, foretold before they were played (`said/verdict.txt`).

| Mean error | Today's | Mended |
|---|---|---|
| Income, 15 runs at late ports | 25.7% | 7.2% |
| the same without port 219, whose yard today's wrongly expects to fill up | 16.5% | 6.7% |
| the same without 219 and 226 (Yokohama) | 4.6% | 3.8% |
| Income, 12 runs at ordinary ports | 8.0% | 8.2% |
| Income, 28 stored ordinary ports | 11.8% | 11.0% (the middle one 8.1% > 10.8%) |
| Boxes | 13.8% | 3.1% |
| How busy yard cranes are | 9.0 points | 3.0 points |
| Ships in time | 10.6 points | 10.9 points |
| What a purchase does to income | 5.2 points | 1.5 points |
| the same without bigger lorries at 219 | 1.6 points | 1.5 points |
| **Purchases placed right (good, bad, neither)** | **14 of 18** | **12 of 18: failed** |

- **Better:** how busy the machines are, and two late ports of five that today's forecast gets badly wrong, one of them with a purchase it praises at +90% that did nothing.
- **Not shown:** that it judges purchases better in general. All that gain is one purchase.
- **Not tried:** whether it knows a harmful purchase. None of the 18 did clear harm. Two did clear good, both of them new lines, and both forecasts had those right.
- **The mark that failed is a blunt one.** Two standard errors came to 6% at ordinary ports and 11% at late ones, so a purchase that brought 10% more counted as nothing. With a finer edge, chosen afterwards and so no evidence, the two are level or the mended one ahead (`said/after.txt`).

## Where neither can be trusted

- Berths very nearly full (port 203): both have half the ships late, and hardly one was. A little too much work foretold there turns into a queue that never comes.
- Yards on the point of filling up (219): today's falls to half in one step.

## To do it again

`sh docs/forecast-correction/unpack.sh <empty folder>`, then there `node bundle.mjs verdict.ts verdict.mjs && node verdict.mjs held.jsonl`. `tune.ts` is the fitting, `play2.ts` plays a port, `held.ts` names those kept back. They are used up now: whatever comes next needs new ones.
