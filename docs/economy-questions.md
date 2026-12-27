# For the economic investigation

What came up while the checks were built (2026-12-26) and was left as it is on purpose. Nothing here has been decided. The laws that hold whatever is
decided (where money moves, that a price is what the button said) are in `docs/invariants.md`; no test holds any number named below.

## Wages

1. **A pay raise is agreed to when nobody answers.** `Events.wages` has the raise as its fallback: a tenth more, at every port, for good, with no most and no way
   back (`Game.wageLevel`). Decisions come up every 30 to 60 minutes of play and one in five is this one, so about one every four hours of running.
   Left alone for a whole day that comes to some 1.8 times the wages. The one long-lived save that was looked at stood at 2.14 times.
2. **It now reaches those who play for a few minutes at a time as well.** Until 2026-12-26 the wait for the first decision began again with each opening, so
   they never met one, and closing the game was a way out of one. Both are mended (law T4). So wages will rise in saves where they never did.
3. **Refusing** risks a strike of 90 seconds, 4 times in 10, and the question comes back just the same. Against a raise for good that is hardly a choice.
4. Wages follow `Port.machines` and `wageLevel` only, takings follow the goods and the town. At which stage of a port's life do wages matter at all?
   For the finished Málaga of that save they were $579 a minute.

## Debt

5. **A decision can put a port in debt.** `Game.spend` takes what is owed whatever is in the purse: the park costs $600 at least, repairs $200, inspectors $150. Buying never
   does. So a permit can be had on credit.
6. **Wages, voyages and fines can too,** at a port that earns less than it costs. Nothing happens to a port in debt beyond its not being able to build. Is
   there a way out for a new player who gets there?

## Progression and stability

7. **God mode** makes prices free but still takes wages, voyages and what decisions cost, while `CLAUDE.md` says real balances are untouched.
8. **Time away** is paid for eight hours at most, at half of what the port steadily makes (71% with all homes). Settled 2026-12-26: the pace is `steady` in `outlook.ts`, with
   bonuses, wages, own ships and a yard that fills up counted in. Until then it was the income of the last minutes, held to the box fees of a full quay without any bonus, so that
   a grown port was paid some 15% and not 50%. Whether eight hours is the right most is still open.
9. **A yard behind too slow a gate fills up, and the port all but stops:** at Jelly Sound with two berths more and no gate upgrades from $1,300 to $130 a minute, after some 45
   minutes in which nothing seems wrong. In sight and out of it alike. Is that a lesson or a trap?
10. **Rush jobs** lose their risk once a port is fast (measured in `CLAUDE.md`).
11. **What a hidden port makes** is nearly right on the whole and far off at some (`docs/performance.md`, "Ports that earn otherwise out of sight"). Any figure for income over
    days rests on it: measure at ports in sight, or bear those in mind.

## To measure with

- `npm run bench:accuracy` for the last point, `test/world.ts` for playing whole companies without a window, `HARBOR_DEEP` for many made-up ones.
- The earlier economy audit describes commit `27e1276`, from before the crews were taken out and before the faults mended on `verification`. Its figures
  for crews no longer apply, and the others have not been measured again.
