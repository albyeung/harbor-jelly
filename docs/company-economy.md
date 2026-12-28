# The company's economy: what it does now, and what could make it scale

Investigation only, 26 December 2026. Nothing in `src/` is changed. The game looked at is `f8ffce3` (`economy-baseline-2`); `main` has the same `src/`.

Every figure carries one of three marks:

- **[run]** measured in the archived simulated runs of the second audit (`docs/economy-audit-2`). These are rules playing, not people.
- **[sum]** worked out with the game's own averages (`outlook`) and prices. No game is played.
- **[beyond]** a formula carried past anything that exists or was run.

One new experiment was run for this, the stall test of section 6. Everything else is archived or worked out.

**Decided since the first version:** goods yard and town count as development. The 100-hour cutoff is not a requirement, and halfway is not defined yet. `n^2` prices look promising, with waits that may go on growing past port 10. No surcharge or discount for how developed the other ports are: if more is needed, look at company-wide benefits from milestones.

## 1. What the game does now

| Thing | Rule | Where |
|---|---|---|
| Company income | 5% of everything a port takes in, before wages, also while away | `Game.earn`, `COMPANY_SHARE` |
| What it buys | New ports, and nothing else. Port cash never reaches it, and it never reaches a port | `Game.expand` |
| Price of the next port | (table below) x the size of that port. Ports 2 to 6 from a list, then $30M x ports owned | `Game.portPrice`, `FOUNDING` |
| Port size | 1 for the five small harbours, up to 2.95 (Shanghai). Fees and building prices both follow it, so a port of any size grows at about the same pace | `Port.size` |
| Time away | Each absence pays up to 8 hours at half the recent pace (up to 71% at Malaga) | `Game.absence` |
| A limit on that | The pace counted is at most 160 boxes a minute at the box fee. On-time bonuses are left out | `FULL_QUAY` |
| Permits, cash | Kept by each port. A new one opens with $600 x size and 2 permits | `FOUNDING_PERMITS` |

Four consequences:

1. **There are only ten ports.** Ports 11 and up cannot be bought today. Everything about ports 11, 12, 25 and 50 is [beyond].
2. **Money never has to be divided between developing and expanding.** They are separate purses. What competes is the player's attention.
3. **The nightly limit bites early.** A port with no goods or town is paid as if it made $3,200 a minute, whatever it makes. In all twelve advice and careful workday runs the first port was held to exactly that on the last night, though it was making $13,600 to $19,700 when the game was closed [run].
4. **Closing twice pays twice.** 3.5 hours in two sittings has two absences of 8 hours, not one: +38% a day for a halfway port, +18% for one grown on advice alone [sum].

### What a small port can become [sum]

| Bought | Cost | Income a minute |
|---|---|---|
| Nothing | 0 | $194 |
| All quay upgrades | $3,118M | $30,000 |
| and the goods yard | + $37.5M | $110,000 |
| and the town | + $12M | $168,000 (about $215,000 with the sailings tuned) |

The goods yard and town are 1.6% of the cost and most of the income. **The advice never names either, by design.** A port grown on advice alone therefore levels off: at $17,200 by the sum, at $17,000 to $17,700 in the runs [run].

The comment beside `FOUNDING` says a finished port brings the company about $1M in a working day and night. In the runs one nearly finished port and two young ones brought $2.2M to $2.7M in day 3 [run]. The list was set for a smaller economy.

## 2. Does it meet the targets?

### Port 2 by the end of day 2: about even odds

Nobody has simulated 3 to 4 hours a day. Day 1 is taken from the runs left open, the night from the rule, and day 2 is bounded: "low" lets the night's money do nothing, "high" lets it buy growth at once. The company needs $75,000.

| Player | Hours a day | Company at end of day 2, middle run | Runs that make it |
|---|---|---|---|
| Follows the advice | 3 | $43k to $54k | 0 to 3 of 12 |
| Follows the advice | 3.5 | $65k to $82k | 4 to 6 of 12 |
| Follows the advice | 4 | $85k to $99k | 8 of 12 |
| Heeds warnings on cards | 3.5 | $61k to $66k | 1 to 4 of 12 |
| Looks every 10 to 30 min | 3.5 | $23k to $28k | 0 of 12 |
| Uses everything | 3.5 | $124k to $146k | 12 of 12 |

Known on either side [run]: one hour a day in four visits gives $51k (0 of 24 make it); eight hours a day gives $429k (6 of 6).
At about $45,000 eleven of twelve advice followers at 3.5 hours would make it even on the low reading, and about half at 3 hours.

### Port 10 in seven days, nine ports halfway: far too dear

Nine small ports, 3.5 hours a day, purse empty, price $270M:

| What "developed" means | Halfway port makes | Days for port 10 now | Price that gives 7 days |
|---|---|---|---|
| Advice only, steps that pay back within 100 running hours | $4,300 a minute | 359 | $5M |
| Advice only, within 200 hours | $17,200 | 137 | $14M |
| **Everything, within 50 hours** | $41,000 | 43 | $44M |
| **Everything, within 100 hours** | $55,000 | 32 | **$59M** |
| Everything, within 200 hours | $152,000 | 13 | $146M |

No reading gives seven. The spread between readings is thirtyfold, so **the definition matters more than the formula**.

### Rewarding development: only weakly

Growing the newest port, against leaving it untouched, shortens the wait for the next one by 7% (port 3), 25% (port 5) and 22% (port 10) when the others are halfway, and by 2 to 7% when the others are grown [sum]. The oldest port carries the company.

Over the long run neglect does cost: never touching any port but the first puts port 10 at day 344, against day 65 to 90 [sum].

## 3. Measuring a port's development

**Not settled.** What follows was the first proposal; the 100 hours in it are my choice and move the answer a great deal. What ports really do comes after it.

First proposal, one number per kind of port:

1. **Policy:** follows the advice, and spends what is left on whichever goods or town step pays back soonest.
2. **Grown:** the day it has bought every step that pays back within 100 running hours. Beyond that lie the $200M steps, which take the whole ladder to over 1,600 running hours for almost nothing.
3. **Halfway:** half that number of days. Its marker in the game would be the takings of that port so far, divided by its size, because that is saved already, cannot be lost and does not depend on which upgrades were chosen.

By the sum, slowed 1.8 times (see section 6), a small port is halfway after 4.2 days and grown after 8.4. Income at halfway does not depend on the slowing.

| Port (3.5 h a day) | Income at halfway, per unit of size | Grown, per unit of size |
|---|---|---|
| Small harbours | $55k | $153k |
| Amber Bay | $52k | $131k |
| Los Angeles | $55k | $122k |
| Shanghai | $53k | $151k |
| Yokohama | $39k | $138k |
| **Rotterdam** | **$16k** | $150k |

Halfway in time falls on the steepest part of the curve, so a day either way changes it a good deal. Rotterdam is behind there and catches up later; its tide deserves a real run before any number is fixed.

### What development really looks like

First port, eight hours a day, middle run, income in thousands a minute [run]:

| Hours played | 2 | 4 | 6 | 8 | 10 | 12 | 16 | 20 | 24 |
|---|---|---|---|---|---|---|---|---|---|
| Advice only | 0.9 | 2.0 | 3.1 | 4.1 | 7.4 | 12.4 | 17.7 | 15.5 | 16.8 |
| Uses everything | 1.5 | 3.9 | 5.7 | 8.2 | 18.3 | 22.2 | 55.6 | 73.3 | 88.4 |
| Plans ahead | 2.0 | 3.1 | 6.5 | 15.8 | 24.7 | 33.9 | 57.0 | 77.0 | 74.8 |

- Advice only: finished growing after about 14 hours, at $17,000. The purchases left are $2M to $13M each and add next to nothing.
- Uses everything: still growing at 24 hours, with 0 to 8 of the 85 goods and town steps left to buy.
- The path is the same in the sum: cheap quay first, then goods and town, then nothing worth much.

**A mark that needs no cutoff: goods yard and town complete.** The sum puts it at $103,000 a minute, $57M spent and 14 hours of play (25 when slowed 1.8 times), which the runs bear out roughly (about 24 hours). Half that time gives $41,000 by the sum, but **$22,000 in the runs at 12 hours** and $56,000 at 16. The middle of the climb is steep and the sum is too early there.

So the price that makes port 10 take seven days is about **$25M to $60M**, depending on that one definition. Step 3 of the plan measures it at 3.5 hours a day. I would not fix it before.

### Is money in the quay worth as much as money in goods and town?

The first version set $3,118M of quay beside $50M of goods and town. The incomes are comparable (same averages, same port, best lines for each), but **the comparison by totals was misleading**: goods and town multiply what the quay moves, so what each is worth depends on the others. In the same terms [sum]:

| Quay bought | Quay alone | + goods ($37.5M) | + town ($12M) | + both |
|---|---|---|---|---|
| nothing | $0.2k | $0.2k | $0.3k | $0.3k |
| $0.26M | $7.9k | $32.7k | $12.1k | $50.1k |
| $7M | $18.9k | $72.1k | $28.9k | $110.3k |
| $65M | $26.3k | $98.6k | $40.3k | $150.9k |
| $3,118M | $39.2k | $141.9k | $60.0k | $217.1k |

(Lines and sailings tuned for each, so higher than the table in section 1.)

- Without a quay goods and town are worth nothing. The first $0.3M of quay pays back within the hour.
- From there the goods yard pays back in 9 to 25 hours, and the town in 4 to 12 once the goods are there.
- The last $3,050M of quay takes some 770 hours beside goods and town, and 3,900 without. **That end of the ladder is what is unattractive.**

**So there is one dominant order:** about $7M of quay, the goods yard and town alongside, and the long quay ladders hardly ever. Same port, 3.5 hours a day [sum]:

| Buys | Takings by day 2 | by day 7 | Pace on day 14 |
|---|---|---|---|
| Quay only | $5M | $31M | $24k |
| Quay and town | $7M | $46M | $37k |
| Quay and goods | $8M | $125M | $138k |
| All three | $12M | $202M | $212k |

The averages stand up at such ports: real first ports made 0.97 to 1.06 of them with goods and town, 1.04 to 1.25 without [run]. The market, the player's own ships and the other yards are not in this table.

The advice names only the quay, on purpose. So the player who follows it is on the weakest of these paths, and nothing tells them. That is a matter for "comfortable recommended progression", more than for prices.

### The 770 hours, step by step [sum]

A small port with goods yard and town complete, $65M of quay bought, making $150,900 a minute. What is left costs $3,053M and brings $66,000 a minute more, which is the 770 hours. `ladder.ts` takes it apart: it buys whichever step pays back soonest, chooses lines and sailings anew after each, and goes on to the end. Wages are not counted.

| | Step and level | Price of this step | Adds a minute | **This step pays back in** | Spent since the start | All so far pays back in |
|---|---|---|---|---|---|---|
| 1 | Dredging 5 of 5 | $193.6M | $55,028 | 59 h | $193.6M | 59 h |
| 2 | Crane drives 11 of 15 | $11.9M | $1,937 | 103 h | $205.5M | 60 h |
| 3 | Big spreaders 2 of 2 | $80.0M | $4,287 | 311 h | $285.5M | 78 h |
| 4 | Yard crane drives 10 of 14 | $11.9M | $523 | 380 h | $297.5M | 80 h |
| 5 | Tugs 7 of 8 | $13.0M | $699 | 309 h | $310.4M | 83 h |
| 6 | Crane drives 12 of 15 | $28.7M | $596 | 802 h | $339.1M | 90 h |
| 7 | Yard crane drives 11 of 14 | $28.7M | $507 | 943 h | $367.8M | 96 h |
| 8 | Crane drives 13 of 15 | $68.8M | $526 | 2,179 h | $436.6M | 114 h |
| 9 | Yard spreaders 2 of 2 | $50.0M | $480 | 1,735 h | $486.6M | 126 h |
| 10 | Tugs 8 of 8 | $77.8M | $111 | 11,671 h | $564.3M | 145 h |
| 11 | Crane drives 14 of 15 | $165.1M | $62 | 44,705 h | $729.4M | 188 h |
| 12 | Tractor engines 11 of 15 | $11.9M | $2 | 86,871 h | $741.4M | 191 h |
| 13 | Crane drives 15 of 15 | $396.3M | $21 | 309,783 h | $1,138M | 293 h |
| 14 | Tractor engines 12 of 15 | $28.7M | nothing (within $1) | never | $1,166M | 300 h |
| 15 | Stack height 4 of 4 | $21.0M | nothing (within $1) | never | $1,187M | 305 h |
| 16 | Faster trucks 10 of 12 | $23.2M | nothing (within $1) | never | $1,211M | 311 h |
| 17 | Bigger loads 3 of 3 | $150.0M | nothing (within $1) | never | $1,361M | 350 h |
| 18 | Tractor engines 13 of 15 | $68.8M | nothing (within $1) | never | $1,429M | 368 h |
| 19 | Yard crane drives 12 of 14 | $68.8M | nothing (within $1) | never | $1,498M | 385 h |
| 20 | Faster trucks 11 of 12 | $62.8M | nothing (within $1) | never | $1,561M | 402 h |
| 21 | Tractor engines 14 of 15 | $165.1M | nothing (within $1) | never | $1,726M | 444 h |
| 22 | Yard crane drives 13 of 14 | $165.1M | nothing (within $1) | never | $1,891M | 487 h |
| 23 | Faster trucks 12 of 12 | $169.5M | nothing (within $1) | never | $2,061M | 530 h |
| 24 | Stacked loads 3 of 3 | $200.0M | nothing (within $1) | never | $2,261M | 582 h |
| 25 | Tractor engines 15 of 15 | $396.3M | nothing (within $1) | never | $2,657M | 684 h |
| 26 | Yard crane drives 14 of 14 | $396.3M | nothing (within $1) | never | $3,053M | 786 h |

- **770 hours is an average of things that have nothing in common.** One purchase, the last dredging, is 6% of the money and brings 83% of the gain, in 59 hours. The first nine are $487M and bring nearly all of it. The last $2,570M bring some $200 a minute between them.
- **Why** is a question of its own: `docs/late-quay-demand.md`. The best lines are all signed and sail as often as they can, so faster machines find little worth lifting. The berths are not empty, though, and the price is a reason too.
- **What a step adds depends on what is there.** Bought by itself at the start, the first of these yard crane drives adds $9 a minute and the second big spreader $2,100; in their place in the row, $520 and $4,300. Taken away from the finished quay, whole ladders are worth: crane drives 11 to 15 $4,400 a minute, spreader $2,800, tugs $900, yard crane drives $200, and tractor engines, truck speed, loads and heights less than $40 each.
- **How sure.** These are the averages, not play. The finished corner is where they have been checked least, and differences of a few dollars mean nothing. The order of size is safe. Lines chosen a little better or worse move the total by 1% ($215,600 here, $217,100 in the table above).

**Open question, not to be settled here: what are these steps for?** Three kinds could be told apart: *core development* (what a port needs, paid back within hours), *late development* (the last dredging, the next crane drives, the second big spreader: days), and *completion* (the rest: never paid back, bought for having it). If the last is meant, the game could say so. If not, there would have to be more work worth doing for the machines, or other prices. Nothing is changed for now.

### Is the limit on time away meant to be there?

The rule and its test say half. Nothing in the game itself promises the player a share; only the homes card says that a port earns more while away.

The limit was added on 25 December 2026 to stop one great bonus just before closing from being paid for hours. Its test says "an honest pace is paid as it is", and law M5 says time away "never pays more than a full quay could make". **It does not do what those say.** It counts box fees only, $3,200 a minute at a small port without goods or town, while the same quay with its bonuses makes $17,000 and could make $30,000.

What a night really paid, as a share of the pace at closing [run], eight hours a day:

| Player | Night 1 | Night 2 |
|---|---|---|
| Advice only | 41% | 15% |
| Heeds warnings | 47% | 13% |
| Uses everything | 50% | 35% |
| Plans ahead | 37% | 33% |

Ports of people who come by for an hour a day are too small to reach it and get their 50%. So this looks like a side effect of a guard, not a decision. It barely touches port 2 at 3 to 4 hours a day, and it cuts the nights after to 13 to 35% of the pace. It also favours goods and town, because they raise the limit. **Every later date in this memo has the limit in it**, so whether it stays has to be settled before prices.

## 4. The mathematics

With n ports halfway and K the company's daily income from one of them, saving takes `W(n) = P(n+1) / (K n)` days. K is $937k [sum].

Pecorella's first article: costs that grow exponentially overtake income that grows as a power, always. Here income grows as n, so:

| Price law, fitted to 7 days at port 10 | Port 2 | 3 | 5 | 7 | 10 | 12 | 25 | 50 |
|---|---|---|---|---|---|---|---|---|
| Now (not fitted) | 0.1 | 1.1 | 8.0 | 32 | 32 | 32 | 32 | 32 |
| `75,000 x 2.3^(n-1)` exponential | 0.1 | 0.1 | 0.2 | 0.9 | 7 | 30 | 700,000 | never |
| Exponential, 1.3 a port | 7.7 | 5.0 | 4.2 | 4.8 | 7 | 9.7 | 134 | 46,000 |
| `75,000 x n^3` (exactly fitted: n^3.04) | 0.1 | 0.3 | 1.3 | 2.9 | 6.5 | 9.7 | 46 | 192 |
| `728,000 x n^2`, port 2 priced apart | 0.1 | 1.6 | 3.1 | 4.7 | 7 | 8.6 | 19 | 38 |

(Days of saving with all ports halfway. Columns 12, 25 and 50 are [beyond]. Port 2 is really bought by a younger port, about day 2.)

**Exponential prices alone are not enough.** One steep enough to join $75,000 to $59M is unpayable a few ports later. A gentle one misses port 2 by a hundredfold.

**A power law is enough by itself.** `W` then grows as n^(k-1): not at all for k = 1, evenly for k = 2, faster for k = 3. That one exponent is the whole choice about late ports.

**A company bonus for each port acquired adds nothing of its own.** Multiply income by (1+b) for each port and prices by the same, and every date is unchanged. Without raising prices it is only a price cut, and it runs away: with a power law k the wait peaks near port (k-1)/ln(1+b) and then falls for ever. At b = 10%, k = 3.4, port 25 takes 17 days and port 50 takes 9 [beyond]. If it raised the ports' own takings too, port 25 would develop about nine times as fast as port 1, and local play would stop mattering. As a bigger cut of takings it would pass 100% at port 32.

**A bonus or price tied to ports DEVELOPED does do something new.** The surcharge below was my first proposal. It is **set aside**: players are not to feel punished for expanding early. It stays here for comparison.

    price of the next port = c x n^2 x size x (1+b)^(ports not yet halfway)

| Saved on the next wait by growing the newest port, others halfway | Port 3 | Port 5 | Port 10 |
|---|---|---|---|
| n^2 alone | 12% | 9% | 9% |
| the same, +10% income per port owned | 12% | 9% | 9% |
| the same, +15% income per port developed | 15% | 11% | 16% |
| n^2, +25% per undeveloped port | 16% | 19% | 27% |
| n^2, +50% per undeveloped port | 21% | 32% | 40% |

Whoever has every port halfway pays the plain price and waits the seven days. Nobody is locked out, no income is inflated, and nothing can run away. It still weakens to 1 to 12% when the older ports are fully grown.

### Milestones that help the whole company [sum]

The form that is safe is one that **adds**: company income x (1 + b x milestones reached), prices left at plain `n^2`. Days of saving with every port at the milestone:

| Benefit for each milestone | Port 3 | 5 | 7 | 10 | 12 | 25 | 50 |
|---|---|---|---|---|---|---|---|
| none | 1.6 | 3.1 | 4.7 | 7.0 | 8.6 | 19 | 38 |
| +5%, added | 1.4 | 2.6 | 3.6 | 4.8 | 5.5 | 8.5 | 11 |
| +10%, added | 1.3 | 2.2 | 2.9 | 3.7 | 4.1 | 5.5 | 6.5 |
| +10%, compounding | 1.3 | 2.1 | 2.6 | 3.0 | 3.0 | 1.9 | 0.4 |

- **Nobody is punished:** without milestones the plan is exactly the plain one. Added, it levels off; compounding, it runs away.
- **It clashes with the seven days.** Seven days is the wait with nine developed ports, who would now wait 4.8. Raising prices by 45% puts seven back, but then those without milestones pay for it. That is the surcharge again under another name.
- **As a push to develop the newest port it is weak:** with prices so raised, growing that port shortens the wait for port 10 by 11% at +5% and 12% at +10%, against 9% with nothing. For port 3 it is 19% and 25%, against 12%.

So its worth is a visible prize and calmer late waits, not a strong pull. Milestones could give something other than income (a better start for the next port, better pay for time away), which leaves the seven days nearly alone. I would first see whether later ports develop well once the advice is right, and add milestones only if they do not.

## 5. The whole way [sum; ports 11 and 12 beyond]

Calendar day each port is founded. Small ports, 3.5 hours a day, port 2 put at day 2.

| Law | How the player goes about it | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Now | every port grows at once | 5 | 8 | 13 | 20 | 32 | 43 | 54 | 65 | 76 | 86 |
| Now | one at a time, newest first | 6 | 11 | 20 | 32 | 49 | 63 | 76 | 90 | 103 | 116 |
| Now | later ports never touched | 5 | 9 | 21 | 46 | 106 | 175 | 255 | 344 | 443 | 551 |
| n^3 | one at a time, newest first | 4 | 7 | 11 | 15 | 20 | 26 | 33 | 40 | 48 | 57 |
| n^2 | every port grows at once | 5 | 8 | 10 | 13 | 15 | 18 | 21 | 24 | 28 | 31 |
| n^2 | one at a time, newest first | 7 | 11 | 15 | 20 | 26 | 31 | 37 | 44 | 50 | 57 |
| n^2, +50% per undeveloped | one at a time, newest first | 8 | 13 | 17 | 21 | 26 | 32 | 38 | 44 | 50 | 57 |
| n^2, +50% per undeveloped | later ports never touched | 6 | 13 | 27 | 58 | 124 | 259 | 522 | 1,021 | | |

Real gaps come out shorter than the seven-day figure (6.3 days at port 10, one at a time), because the purse fills while ports are being developed and old ones grow past halfway.

The rows for `n^3` use the exact fit, n^3.04. Carried on [beyond], one at a time: `n^2` puts port 25 at day 170 and port 50 at day 475 (last gap 15 days). `n^3` puts them at about day 240 and 1,540 (gap 88 days). The present rule gives 283 and 608 (gap 13 days). The exponential never gets to 25.

This is for a player who builds goods and town. **For one who only follows the advice, today's prices take 4.6 days for port 3, 12 for port 4, 34 for port 5 and 137 for port 7**, even with every port at its $17,000 ceiling.

**Order matters too.** The price follows the size of the port bought, but income follows the size of those owned. With $59M x size, the tenth port takes 4.9 days if a small one is left for last, and 16.6 if it is Shanghai.

## 6. What this rests on

| Assumption | Basis | If it is wrong |
|---|---|---|
| Upgrades are bought the moment they can be paid for | the sum | Real play is slower: 1.6 to 2.1 times for those who use everything, 2.5 to 3.5 on advice alone [run]. 1.8 is used. At 1.4 port 10 comes at day 31 and at 2.5 day 41 (n^3, one at a time) |
| 3.5 hours in one sitting, one absence of 8 paid hours | the target | At 3 hours the port 10 price is $54M, at 4 hours $64M |
| All company money is saved | | A share f spent elsewhere makes every wait 1/(1-f) times as long |
| Later ports grow like the first | shown for visits of 15 minutes, not for quick ones [run] | See below |
| Decisions, storms, rush jobs and rises in wages left out | small in the audit | A little slower or faster |
| Nine small ports | plain sum | There are only five. The famous ones are bigger; see order, above |

### Why later ports stalled [run]

In 23 of the 24 three-day runs the second port was still making only $1,800 to $7,400 a minute after 10 to 16 hours, with money and permits unspent. The first port had made $17,000 or more at that age.

**The test.** The six advice followers' companies were put together again as they stood after three days, and played for eight more hours, twice each. The player and the number of looks were the same. One group went to the other port after every look, a minute apart, as before. The other stayed 15 minutes at a port. 24 runs.

| Second port | Moves on every minute | Stays 15 minutes |
|---|---|---|
| Income at the start | $3,400 | $3,400 |
| Reached $10,000 | 7 of 12 | **12 of 12** |
| When, middle run | 5.25 hours among those that did | **2.75 hours** (1 to 4) |
| After eight hours | $3,400 to $15,100 | $15,100 in all |

(Incomes are the averages' own.) Staying was sooner in both trials of five of the six companies. The sixth recovered within an hour either way.

**What went wrong.** While a port was stuck, the advice blamed the yard cranes:

| Minutes since arriving | Looks that said so |
|---|---|
| First minute, moving on | 1,687 of 1,750 |
| First minute, staying | 20 of 21 |
| After the fourth minute, staying | 4 of 240 |

That crane step cost $0.9M to $2.1M, more than any of these ports had, and by the averages would have added nothing. Within reach were tugs at $150, dredging at $9,000 and a fourth berth at $61,000. In five of the six ports one of those, with the line it makes room for, would have added 18 to 80%; in the sixth nothing added more than 5%.

**Whose fault each part is:**

| | |
|---|---|
| **The game's** | `Terminal` is made anew at every visit, in the app just as in the test, and forgets the port's delays and how busy its berths were. For the first few minutes the advice judges by the bustle of opening. Anyone who glances at a port and follows it is misled |
| **The game's** | The advice names a step the port cannot pay for, that would not help, over a $150 one that would |
| **My players'** | They look exactly once, after a minute, and leave. They never wait for the picture to settle and never read another card. A person might. That made a delay of minutes last for days |
| **Not the cause** | Money, permits, prices, or anything about second ports as such. With 15-minute visits they reach what first ports reach |

**What it does not show.** Only the advice follower was tested, on six companies, so the twelve trials are not twelve separate cases. That the other players' second ports stalled for the same reason is likely, not shown. Which part of opening a port sets the yard crane alarm off was not taken apart.

**For the economy:** later ports may be taken to grow like the first **if the player stays a while or the advice is mended**. Until then an estimate for quick visits is too hopeful. The advice also still names lines whose own cards warn of late ships, which ruined the hourly player's port in 8 of 12 runs.

### With the advice mended [run]

The branch `advice-protocol` has new advice, not merged yet. The six stalled companies again, a minute at a port, one trial each, four hours:

| Second port, income by the averages | Start | Old advice, 4 hours | New advice, 4 hours |
|---|---|---|---|
| Six companies | $2,500 to $4,100 | $3,400 to $14,900 (four of six under $4,100) | $20,700 to $48,500 |

A first port left open with the advice follower (12 seeds before, 4 after): after 2 hours $900 a minute before and $3,600 after, after 6 hours $3,300 and $14,000. Ships late or turned away: 0 to 4% before (8 hours), 3 to 5% after (6 hours). The company had the $75,000 for a second port after 5.3 to 5.7 hours of play; before, in none of 12 runs of 8 hours.

**So everything above about how fast the advice follower gets on is out of date once that is merged**: port 2, the seven days for port 10, and the price that fits them. That is for the new baseline.

### Which figures for 3 to 4 hours a day were played

| Figure | Basis |
|---|---|
| Anything at 3, 3.5 or 4 hours a day | **None was simulated** |
| Port 2: income and takings on day 1 | Archived runs left open, cut at 3, 3.5 or 4 hours. Played, but not on this schedule |
| Port 2: the night between | The rule for time away, applied to those runs |
| Port 2: day 2 | Bounds worked out from the same runs: the night's money does nothing, or helps at once |
| Halfway, grown, port 3 to 10, every price | The averages, slowed 1.8 times to match runs of 8 hours a day |
| Ports 11 and up | Formula only |
| Simulated on either side | 1 hour a day: 0 of 24 have port 2 by day 2. 8 hours a day: 6 of 6 |

## 7. Other things to spend company money on

- **Things that earn nothing** (looks, new activities): $1 spent delays the next port by $1 of company income. Price them in days of income, `x K n`, and they stay worth the same thought at port 4 and port 40. A fixed price is trivial within weeks.
- **Things that earn:** one that costs C and adds a share d to company income brings the next port sooner if `C < d x (what is still to be saved)`. Priced to pay back in more than one wait and less than three or four, they are a real choice beside a port, neither a must nor a waste.
- A power law leaves room for this, because waits do not explode. If about a quarter of income is meant to go elsewhere, seven days of saving becomes 9.3 days for that player: decide whether seven is meant with or without it.

## 8. Trade-offs

| Approach | For it | Against it |
|---|---|---|
| Keep the list, change the numbers | Smallest change | Eight numbers to tune by hand; port 3 to 6 jumps stay arbitrary; no reward for development |
| Exponential | Familiar | Cannot meet both ends; ends the game soon after port 12 |
| `n^3` | One formula, both ends met | Ports 3 to 6 come within 1 to 2 days each, before the new port can be developed; very slow past 25 |
| **`n^2`, port 2 apart** | Two numbers; every wait long enough to develop something; still sane at 50 | Port 2 is an exception; hardly rewards the newest port |
| Bonus per port acquired | Feels good; big numbers | Changes nothing if prices follow, runs away if not; rewards collecting ports |
| Bonus per port developed | Rewards development, reads as a prize | New money to account for; must be matched by prices or it runs away |
| `n^2` with undeveloped ports dearer | Strongest reward for development; no inflation | Punishes expanding early. **Set aside** |
| `n^2` and milestones that add to company income | Nobody punished; late waits level off | Weak pull; shortens the seven days unless prices rise |
| Each new port bigger than the last | Newest port always matters | Old ports stop mattering (Pecorella warns of it); wages, yards and ships do not scale |

**Where I would start:** plain `n^2` with port 2 priced apart. Before any number is fixed: the advice in the first minutes of a visit, whether the limit on time away stays, and a measured growth curve at 3.5 hours a day. Milestones after that, if they are still wanted.

## Literature

Pecorella, *The Math of Idle Games*, [part I](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i) (cost and production growth) and [part III](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii) (resets) were read. Part II, on other ways of growing, could not be reached and is not relied on.

## To do it again

`docs/company-economy/`: `ceiling.ts` (section 1), `growth.ts` (one port over days, kept in `curves/`), `company.py` (sections 2, 3), `laws.py` and `rules.py` (sections 4, 5), `second.py` (second ports), `state.py` (whether schedules can stand in for each other: they cannot), `value.ts` (quay against goods and town), `bonus.py` (milestones), `stall_plans.py`, `test/playtest/stall.ts`, `stall.py` and `runs/stall.jsonl.gz` (the stall test), `stalled.ts` (what the stalled ports could have bought), `ladder.ts` and `runs/ladder.json` (the last steps of the quay one by one), `demand.ts` (ships or machines: `docs/late-quay-demand.md`), `runs/stall-new-advice.jsonl.gz` (the stall test with the new advice). The `.ts` files are bundled as `docs/economy-audit-2/README.md` shows; the `.py` files are run from their own folder.
