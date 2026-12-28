# The economy research: what was asked, what came of it, and where it all is

Written on 2026-12-28. Everything here was played or worked out by rules and not by people, so it says how the game behaves and never whether anybody likes it. **None of the proposed prices is in the game.** They are in `economy-proposal/candidate.json` and were put in force in memory only.

## In short

1. **At today's prices a port is done on about day 4.** The goods yard and the town make each box worth many times more and cost only some $47M together, so they are bought within days. After that nothing on offer pays for itself soon.
2. **The proposed prices carry one port to day 10 or 11,** and prices alone carry it no further. By then the last things worth having are bought, and hundreds of millions lie unspent.
3. **New ports carry the game on from there.** With them something was bought on every one of fourteen days, the sixth port came on day 13 or 14, and the company took some $880k a minute at the end, against $208k with one port.
4. **Each port takes 9 to 11 days to build,** so the game hangs on new ones that keep coming. Ten ports were never played through.
5. **The advice is worth more than any trick.** Whoever follows it takes several times as much as whoever plays by eye. It had blind spots; the last one mended (machines together with more sailings, and sailings that cost nothing) brought 24% and 29% more.
6. **The averages are a good guide and no promise.** They foretold the days on which ports are founded to within a day, and take a finished port for about a tenth better than it is. They are least to be trusted at very full berths and at yards about to fill up.
7. **A mended forecast was tried and turned down.** It was much better on boxes and on late ports, and failed one of ten marks set down beforehand. It stays failed and was not fitted again.

## What was tried, in order

| | Question | Outcome | Where |
|---|---|---|---|
| First audit | How does the game play as it is? | Overloaded ports did not recover by themselves, nights paid a grown port far too little, short visits ran out of permits | tag `economy-audit-1-archive`, `docs/economy-audit.html`, `docs/economy-audit-1/` |
| Second audit | Did the changes help? 1,760 runs | All-day players who follow the advice are stable. Whoever looks in once an hour could still ruin a port | tag `record/economy-audit-3`, `docs/economy-audit-2.html`, `docs/economy-audit-2/` |
| Company | Can the company's economy grow with many ports? | Prices by the square of the number of ports look right | tag `record/company-economy`, `docs/company-economy.md`, `docs/late-quay-demand.md` |
| Third audit | How long does a port last? 74 games | Done on day 4, the largest finding of all. Port 2 is easily had by day 2 | tag `record/economy-audit-3`, `docs/economy-audit-3/` |
| Advice and jams | Two gaps closed before the numbers | One line in the place of another is weighed; storms no longer jam the gate | `economy.md` |
| Forecast | Why is it too hopeful, and can it be mended? | Causes found; the mended one failed its marks | `forecast-diagnosis/`, `forecast-correction/` |
| Proposal | Which prices let a port grow for longer? | A step should be paid back in about four fifths of the hours of income the port has behind it | `economy-proposal/` |
| Provenance | Which game made which results? | Commits, seeds and hashes of every archive | `economy-provenance.md` |
| Stage 0 | Can the old results be made again? 88.9 game hours | Yes: 55 of 55 replays the same in every figure | `economy-stage-0/` |
| Stage 1 | Do the big projects bring what they are priced for? 338.5 h | **Passed:** seven of seven | `economy-stage-1/` |
| Stage 2 | Do the first four days hold? 112 h | **Passed:** three marks of three | `economy-stage-2/` |
| Stage 3 | And two weeks, with one port? 98 h | **Failed one mark of three:** nothing left to buy after day 11 | `economy-stage-3/` |
| Mended advice | The same two weeks again. 98 h | A quarter more income, the same mark failed: done on day 10 | `economy-advice-1/` |
| More ports | The same two weeks, founding ports. 98 h | **All three marks met,** told of the whole company | `economy-ports-1/` |

The marks of every stage were committed before it was played.

## Said wrongly, and put right

- "Finished on day 4" meant that nothing more pays soon, not that nothing is left to build.
- The bigger loads of stage 1 were said to pay for themselves in 34 hours. About half of that gain is more sailings, which cost nothing. By the averages the loads alone take some 73 hours there, and some 147 at the end of the two weeks.
- `economy-provenance.md` gives `4f734e7` for all of the third audit. Two of its players, `by eye` and `cheapest`, first exist in `4c80e0c`.

## Not known

- Whether it holds with ten ports or more, or for months.
- How somebody who does not follow the advice fares with the new prices after day 4, and with more ports than one.
- The proposed prices of the market's licences. Only one pair was played, by itself, never in a whole game.
- What luck does to players who take rush jobs, and at Shanghai with its typhoons.
- Whether it is any fun. That takes people.

## Open for the owner to decide

- Whether the proposed prices, the law for new ports and the mended advice go into the game.
- What the money of finished ports is for: after two weeks $1.1 to $1.3 billion lay at the ports with nothing to spend it on, for a port's cash never leaves it.
- The questions of `economy-questions.md`: wages that rise without end, debt, god mode.

## Finding the rest

This branch holds everything from the forecast work on. Older branches are kept as tags, each with its raw results: `economy-audit-1-archive`, `economy-baseline-2`, `economy-baseline-3`, `forecast-frozen-1`, and `record/` with the name of the branch for the others. `git checkout <tag>` shows one as it was.
