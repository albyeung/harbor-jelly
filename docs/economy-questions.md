# Open questions about the economy

What came up while the checks were built (2026-12-26) and was left as it is on purpose. **Nothing here has been decided: it is the user's to decide, and nothing is changed in passing.** It is about today's game, whose economy the planner is to replace
(`.claude/rules/planner.md`). The laws that hold whatever is decided (where money moves, that a price is what the button said) are in `docs/invariants.md`. Of the numbers named below tests hold only those of time away (eight hours, half pace).

**The research** (26 to 28 December 2026: three audits, a mended forecast, longer-lasting prices, the company over many ports) was made on an older game. It is in the history of `main`, whole, at commit `6610a68`, and none of its files, prices, forecast or advice is in
the game. `git show 6610a68:docs/economy-research.md` says what came of it, `git switch --detach 6610a68` brings up the reports and results. Each stage has its marks, results and failures, with commits and seeds.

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

7. **God mode** makes prices free but still takes wages, voyages, fines and what decisions cost, while a comment at `Game.god` says real balances are untouched.
8. **Time away** is paid by `Port.rate`, for eight hours at most, at half the pace (at Málaga up to 71%, with all homes). It ignores wages raised since and whether the yard would have filled up.
9. **A yard behind too slow a gate fills up, and the port all but stops:** at Jelly Sound with two berths more and no gate upgrades from $1,300 to $130 a minute, after some 45
   minutes in which nothing seems wrong. In sight and out of it alike. Is that a lesson or a trap?
10. **Rush jobs** lose their risk once a port is fast (measured: `docs/game-design.md`).
11. **What a hidden port makes** is nearly right on the whole and far off at some (`docs/invariants.md`, section 2). Any figure for income over
    days rests on it: measure at ports in sight, or bear those in mind.

## To measure with

- `npm run bench:accuracy` for the last point, `test/world.ts` for playing whole companies without a window, `HARBOR_DEEP` for many made-up ones.
- `test/playtest/` for whole days as different people would play them, once its players are up to date (`docs/verification.md`, "Playing whole days").
- **The earlier audit,** `docs/history/economy-audit-27e1276.html`, describes the game at `27e1276`, before the crews were taken out, the speed steps raised and the faults of 26 December mended. Its figures have not been measured again. What the code at
  `27ef1d5` says of its nine findings, read and not measured:

  | Finding | Now |
  |---|---|
  | 1. An overloaded port does not recover by itself | not known; the queue still holds five |
  | 2. The cap on time away cuts nights to under half | the cap still leaves bonuses out (`Game.absence`) |
  | 3. Short visits run out of permits | time away still earns none |
  | 4. "Room for another line" does not check the next line | mended in `6760b8d` |
  | 5. A line's card reads too low after opening | mended for the cards. The "berths busy" share in the advice still starts at nothing |
  | 6. The advice never mentions goods, town, yards or ships | still so, on purpose. The figure for crews no longer applies |
  | 7. Cancelling and signing again brings a ship at once | still possible (`Terminal.arrivals`) |
  | 8. Unanswered pay demands add up without limit | still so (question 1) |
  | 9. The second speed ladder repays slowly at first | prices unchanged, each step now gives more; not known |
