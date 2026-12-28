# Third economy audit, 27 December 2026

> **Corrected afterwards** (the games and their figures are as they were):
>
> - **"Finished" says too much.** Where this report calls a port finished on day 4 it means: goods yard and town complete, and nothing on offer that pays for itself within the advice's 100 hours. That is no proof of a port fully developed. By the
>   averages such a port still has 61 steps unbuilt; most add next to nothing because it has all the ships it can take.
> - **The swap pays back more slowly than section 3 says.** `swap.ts` divided by takings, before the company's share and wages. By what the port keeps it is 82 to 83 hours for the enthusiast (not 78 to 79) and 102 to 104 for whoever follows the
>   advice (not 97 to 99). For the second that is past the advice's limit, so the missing swap is not the only thing that hides it.
> - **What starts a jam is known now:** a storm or strike. Lorries waiting while work is stopped are taken for stuck and let through each other at the gate. `docs/economy.md` on the branch `economy-framework` has it in full.

What was measured: tag `economy-baseline-3` (branch `economy-integration`), which is `main` at `f97b967` with the two fixes merged: time away paid at half of what a port
steadily makes, and advice worked out from the averages. No price, cost, bonus or limit was changed. 74 games and 43 minutes of computing, trial run included.

**[run]** was played. **[sum]** was worked out by the averages. **[beyond]** goes past the days that were played.

## In short

1. **Port 2 by the end of day 2: met with room to spare.** 18 of 18 followers at 3, 3.5 and 4 hours a day could pay for it [run].
2. **A port is finished on day 4,** after 11 to 13 hours of play, goods yard and town complete, in 16 games of 16 [run]. Then nothing grows for days. This is the largest finding.
3. **No advantage for the expert was found after day 2.** Attention matters more than strategy, and mostly early. But the expert here takes the advice too, so this does not show that the game has no depth.
4. **The advice is far better than playing by eye** (5 to 8 times the takings), and its promises are kept. It has two blind spots: it never swaps one line for another, and it has nothing to say when a port jams.
5. **The hourly player on a workday is better off but not safe:** 3 of 6 still fell below 60% reliability on the first day. All six were at 100% at the end of the second.
6. **A second port grows like the first,** at equal ages. So do the third and the fourth.
7. **Seven days for port 10 depends on what "halfway" means:** $39M to $171M. With ports growing as fast as they do, nine ports are never all halfway at once.

## What was changed in the plan, and why

The computer ran at two thirds of its speed from heat, and the whole would have taken over an hour. Nothing was added; this was cut while it ran, after five of the long games were seen:

| | Planned | Played |
|---|---|---|
| One port, four ways to play | 6 to 8 seeds, 7 days | Days 1 and 2: 6 seeds. Day 4: 4. Day 7: 3, 2, 3 and 2 |
| Follower at 3 and 4 hours | 12 seeds each | 6 each |
| Once an hour through a workday | 3 days | 2 days, 6 seeds |
| Recovery | 24 trials | 14 |
| Two players who never read the advice | not planned | 4 seeds, 2 days (asked for while the audit ran) |

With so few seeds a gap under a quarter is undecided.

## The players

| | Strategy | How often they look |
|---|---|---|
| `advice` | does what the advice says | every minute |
| `advice seldom` | the same | every 10 to 30 minutes, then all there is to do |
| `enthusiast` | the advice, and signs by the lines' own cards, takes rush jobs and callers, builds goods and town first, gives a line its own berth | every 45 seconds |
| `enthusiast seldom` | the same | every 10 to 30 minutes |
| `by eye`, `cheapest` | never read the advice nor any forecast: they go by ships waiting, reliability and prices | every minute |
| `spectator` | one step of the advice | once an hour |
| `casual` | up to four steps, the rest on goods and town | every 10 to 30 minutes |

None of them stands for the usual player. The follower measures the advice, no more.

A day is two hours, five hours shut, an hour and a half, and a night, unless said otherwise.

## 1. Strategy and attention [run]

Takings so far, the same seeds against each other. In brackets the lowest and highest a rough 95% range allows, then in how many games it was more.

| How many times as much | Day 1 | Day 2 | Day 4 | Day 7 |
|---|---|---|---|---|
| **Strategy**, always looking | 0.78 (0.71-0.96) 1/6 | 0.95 (0.87-1.15) 2/6 | 0.96 (0.76-1.23) 2/4 | 0.96, 1/3 |
| **Strategy**, looking seldom | 1.15 (1.07-1.24) 6/6 | 1.14 (1.00-1.22) 5/6 | 0.98 (0.90-1.23) 1/4 | 1.04, 1/2 |
| **Attention**, by the advice | 1.78 (1.45-1.89) 6/6 | 1.55 (1.31-1.68) 6/6 | 1.17 (1.05-1.29) 4/4 | 1.09, 2/2 |
| **Attention**, as the enthusiast | 1.14 (1.06-1.38) 6/6 | 1.35 (1.12-1.54) 6/6 | 1.14 (0.79-1.44) 2/4 | 1.06, 1/2 |

When things were reached, middle game, hours of play and day:

| | `advice` | `advice seldom` | `enthusiast` | `enthusiast seldom` |
|---|---|---|---|---|
| 3 lines | 0.8 h, day 1 | 1.1 h, day 1 | 1.7 h, day 1 | 1.1 h, day 1 |
| 8 lines | 3.7 h, day 1 to 2 | 5.2 h, day 2 | 4.4 h, day 2 | 5.4 h, day 2 |
| $10,000 a minute | 4.6 h, day 2 | 5.2 h, day 2 | 4.4 h, day 2 | 4.6 h, day 2 |
| $30,000 a minute | 6.7 h, day 2 | 7.5 h, day 3 | 7.2 h, day 2 to 3 | 7.2 h, day 3 |
| First goods building | 4.6 h, day 2 | 5.3 h, day 2 | 2.5 h, day 1 | 3.4 h, day 1 |
| $100,000 a minute | 10.6 h, day 4 | 10.6 h, day 4 | 11.6 h, day 4 | 10.6 h, day 4 |
| Goods and town complete | 11.0 h, day 4 | 12.6 h, day 4 | 11.2 h, day 4 | 12.6 h, day 4 |

- What attention buys is sooner, not more: about an hour and a half of play by the time the port is finished. Two thirds of all takings come from time away, which evens things out.
- The enthusiast is ahead with the goods yard and behind with lines, and its ships leave late: 10 to 19% late or turned away against the follower's 1 to 4% (one game apart).
- Whether another strategy would do much better is **not shown**. One hint that it could is in section 3.

## 2. Port 2 [run]

| Hours a day | By the end of day 1 | By the end of day 2 | With the company then, lowest and middle |
|---|---|---|---|
| 3 | 0 of 6 | 6 of 6 | $298k, $353k |
| 3.5 | 0 of 6 | 6 of 6 | $394k, $463k |
| 4 | 2 of 6 | 6 of 6 | $566k, $611k |

It is paid for by the first absence and the first night: most can buy as they open the game on day 2. "6 of 6" leaves room for 61% to 100%; all three together, 18 of 18, for 82% to 100%.
Four short visits a day reach it on day 3 (6 of 6). The hourly player has $23,000 to $46,000 after two workdays. The two who never read the advice: day 2 in 5 games of 8, the other 3 not within the two days.

## 3. Is the advice any good? [run]

| Two days, 4 seeds | Takings | Against the follower | Lines | Late or away |
|---|---|---|---|---|
| `advice` | $9.3M | 1 | 10 | 2% |
| `by eye` | $1.9M | 0.20 | 5 | 6% |
| `cheapest` | $1.1M | 0.13 | 6 | 8% |

These two are simple on purpose, and slow to sign lines. They show what the advice is worth to somebody without a plan, not that it is the best there is.

- **Its promises are kept.** In 295 half hours in which nothing was bought, ports took in 0.93 to 1.01 times what the averages say, by size of port; nine in ten grown ports were within 8%. Young ports are looser (0.51 to 1.17).
- **Its lines are safe.** 164 lines signed by the minute-by-minute follower and 58 by the seldom one: after none was more than a fifth of the ships late in the next hour and a half. For the enthusiast, who signs by the cards, it was 19 of 59 from the sixth line on.
- **It follows the balance by itself.** With one price 20 times higher, or the lines' pay at a fiftieth, changed in the running program and told to nobody, it said something else at once, in 6 states of 6, and the first thing again when put back (`runs/follows.txt`).

**Blind spot 1: no swaps.** The follower fills its berths with 12 lines, is told that nothing is left to buy at $120,000 a minute, and ends the week with $235M to $241M unspent. The one who looks seldom had 11 lines when it
could pay for the last dredging, took the biggest line and makes $161,000. The enthusiast is stuck in the same way at $125,000. By the averages, giving up one small line for the big one adds $33,000 to $41,000 a minute and pays for the dredging in 78 to 99 hours of
running [sum], within the advice's own limit of 100. It is never looked at, because the advice only adds lines, or drops them when ships are late.

**Blind spot 2: a jam.** One follower's port (seed 4, day 4) fell from 95% to 0% reliability within half an hour and stayed there for over an hour: the yard was full and the cranes waited for it. The averages went on promising $119,000 a minute, so the advice
went on saving for a crane upgrade. It took in less than half of that. It cleared as the game was closed and opened again. This was 1 port in 57 with eight lines or more, 1.2 hours of about 560. **Why it began is not known.**

## 4. Players who give it little attention [run]

**Open all workday, looked at once an hour, one step a look:**

| | Old advice, first 8 hours, 12 games | New, first 8 hours, 6 games | New, end of day 2 |
|---|---|---|---|
| Below 60% reliability at some time | (middle game: 31% of the time) | 3 of 6 (25%, 30% and 6% of the time) | none |
| Ends under 40% | 8 of 12 | 2 of 6 | 0 of 6 |
| Takings, middle game | $107,000 | $177,000 | $900,000 |

- All three falls came after the second line, machinery, which the advice called safe while the port had one berth. For the hours after it the port took in half of what was promised.
- It is slow: three lines and $1,100 to $1,350 a minute after 16 hours. Part of that is the player, who does one thing an hour with $140,000 in hand. Somebody who does all there is to do once an hour was not played.

**Four visits of a quarter of an hour a day:** never below 60%, 1.3% late at most, growing every day, $16,000 to $24,000 a minute after a week, 6 of 6.

**Getting over harm:**

| Port | Harm | Nobody comes | Once an hour | Follower |
|---|---|---|---|---|
| An hour old, 2 games | two big lines too many | never well in 5 hours | well after 80 and 92 minutes | after 19 and 19 |
| Four hours old, 2 games | the same | well for a while, then 55% and 72% | after 0 and 35 | after 0 and 31 |
| Four hours old, 1 game | in debt | after 12 minutes | after 12 | not played |

Nothing was lost for good, once somebody came. A young port with too many lines does not mend by itself.

## 5. The second port, at equal ages [run]

Income a minute by hours of play since the port was the player's, middle of four games:

| Port | 1 h | 2 h | 4 h | 6 h | 8 h | 10 h | 12 h | Goods and town complete |
|---|---|---|---|---|---|---|---|---|
| 1 | $2,080 | $5,036 | $8,200 | $27k | $64k | $94k | $120k | 10.7 h, 3.0 days |
| 2 | $2,667 | $5,034 | $21k | $45k | $76k | $97k | $120k | 10.5 h, 3.0 days |
| 3 | $2,922 | $5,034 | $17k | $45k | $64k | $102k | $120k | 10.6 h, 3.0 days |
| 4 | $2,058 | $5,012 | $16k | $41k | $72k | $95k | | not within the week |

- The stall of later ports is gone. The first port loses nothing by the others: it is the same as when played alone.
- Ports 2 to 4 were ready to buy on days 1.0, 2.3 and 4.0 in all four games, port 5 on day 6.3 or 6.4.

## 6. Halfway, and what port 10 would cost

Halfway by time is settled for the 3.5-hour day, for every game reached the end. It is **unresolved** for four short visits a day: after a week they had 8 to 15 of 32 goods steps.

A finished port here is one with goods yard and town complete: $117,000 to $125,000 a minute, $53M to $73M spent. That is a mark on the way and not the end of what a port can become.

| Halfway means | Reached after | Income then | Port 10 for seven days' saving [sum] | Today's $270M would take |
|---|---|---|---|---|
| Half the income | 7.1 h | $64k | **$120M** | 16 days |
| Half the hours of play | 5.5 h | $21k | **$39M** | 48 days |
| Half the money | 9.2 h | $90k | **$171M** | 11 days |

(The minute-by-minute follower. For the others: $116M to $145M, $31M to $35M, $167M to $194M.)

**But nine ports halfway at once does not happen.** A port takes three days to finish and the later ports are further apart than that, so when port 10 is saved for, nearly all are finished. If later ports go on growing like the first four [beyond]:

| Prices of ports 2 to 10 | Days they are founded on | Last wait |
|---|---|---|
| Today's | 1, 2, 4, 7, 11, 20, 29, 37, 46 | 8.7 days |
| By the square, to $120M | 1, 3, 5, 7, 10, 13, 16, 20, 24 | 4.0 days |
| By the cube, to $120M | 1, 2, 3, 5, 6, 8, 11, 14, 18 | 4.0 days |

- Seven real days before port 10 would want about **$210M to $240M**, whatever the ports before it cost. Today's price is not far off. What stands out today is the jump at ports 7 to 10, nine days each.
- The sum gives days 1.0, 2.3 and 4.0 for ports 2 to 4, as played, and 7.0 for port 5, which came at 6.3. Nothing past the first week was played, and all of it rests on small harbours.
- If the advice learns to swap lines, a finished port makes a third more and every figure here moves.

## Proven, likely, unknown

- **Proven here:** port 2 by day 2 for a follower; ports finished on day 4 and flat after; later small ports growing like the first; the missing swap.
- **Likely:** that growth ending on day 4 is felt as too soon; that hourly players need a safer second line. The first is a guess about people. The second rests on six games.
- **Unknown:** what starts a jam; how a really independent strong player would do; famous harbours; ten ports played in full; whether any of it is enjoyed.

## How the code stands to the five layers asked for

The advice is to be a policy that follows from the model, never the truth about players. What there is today:

| Layer | Where it is | What is in the way |
|---|---|---|
| Economic equations | `outlook.ts`, `rates.ts`, methods of `Port` | twelve measured numbers (`FIT`) that do not follow when machines come to behave differently, and have to be measured again |
| Balance numbers | tables and some sixty constants through `game.ts`, `terminal.ts`, `city.ts`, `events.ts` | mixed in with the rules |
| Advice | `advice.ts`; its words in `Terminal.diagnosis` | its own limits (100 hours, 80% on time) stand beside the logic; no measure of its quality is kept |
| Players | `test/playtest/players.ts`, `desk.ts` | the goods and town shares are typed in again (0.025, 0.02, 0.01), so a change of balance would not reach them; every strong player also leans on the advice |
| Aims | nowhere in the code: only in documents and in `read.py` | nothing can fail when an aim is missed |

## To make it again

```sh
python3 docs/economy-audit-3/read.py            # every figure of sections 1 to 5 (or name parts: gaps marks second apart kept signed low recovery every)
python3 docs/economy-audit-3/prices.py          # section 6
node test/playtest/run.mjs --plans=<file> ...   # the games: each line of runs/*.jsonl.gz holds its own plan
```

`follows.ts` and `swap.ts` are bundled with rolldown and run by node; `swap.ts` takes `runs/batch.jsonl.gz`.
