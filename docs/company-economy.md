# The company's economy: what it does now, and what could make it scale

Investigation only, 26 December 2026. Nothing in `src/` is changed. The game looked at is `f8ffce3` (`economy-baseline-2`); `main` has the same `src/`.

Every figure carries one of three marks:

- **[run]** measured in the archived simulated runs of the second audit (`docs/economy-audit-2`). These are rules playing, not people.
- **[sum]** worked out with the game's own averages (`outlook`) and prices. No game is played.
- **[beyond]** a formula carried past anything that exists or was run.

No new runs were made for this.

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

Proposed definition, one number per kind of port:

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

**A bonus or price tied to ports DEVELOPED does do something new.** The plainest form needs no bonus:

    price of the next port = c x n^2 x size x (1+b)^(ports not yet halfway)

| Saved on the next wait by growing the newest port, others halfway | Port 3 | Port 5 | Port 10 |
|---|---|---|---|
| n^2 alone | 12% | 9% | 9% |
| the same, +10% income per port owned | 12% | 9% | 9% |
| the same, +15% income per port developed | 15% | 11% | 16% |
| n^2, +25% per undeveloped port | 16% | 19% | 27% |
| n^2, +50% per undeveloped port | 21% | 32% | 40% |

Whoever has every port halfway pays the plain price and waits the seven days. Nobody is locked out, no income is inflated, and nothing can run away. It still weakens to 1 to 12% when the older ports are fully grown.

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
| Later ports grow like the first | **not what the runs show** | See below |
| Decisions, storms, rush jobs and rises in wages left out | small in the audit | A little slower or faster |
| Nine small ports | plain sum | There are only five. The famous ones are bigger; see order, above |

### Advice cannot yet be relied on to grow a second port

In 23 of the 24 three-day runs the second port was still making only $1,800 to $7,400 a minute after 10 to 16 hours of play (middle about $3,400). The first port had made about $17,000 (advice) or $22,000 to $34,000 (everything) at that age [run]. **They were not short of money or permits**: $0.7M to $3.9M and 32 to 140 permits lay unspent at the end. All had bought every gate lane and yard block, and signed only 3 to 7 lines. In the one other run the second port reached $16,800, so it can be done.

A likely cause, read in the code but not tested: a port's memory of its delays, and of how busy its berths are, starts empty at each visit and takes 90 seconds to 4 minutes to fill. These players look a minute after arriving and move on. People who stay longer may not meet this.

If later ports really stall there, `n^3` puts port 10 at day 54 and not 20 to 40, and today's prices put it at day 302. The advice also still names lines whose own cards warn of late ships, which ruined the hourly player's port in 8 of 12 runs. **No price formula mends either.** Prices fitted before that is settled would be fitted to a fault.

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
| **`n^2` with undeveloped ports dearer** | Strongest reward for development; no inflation | Can feel like a fine unless shown as a discount for developed ports; needs the halfway mark |
| Each new port bigger than the last | Newest port always matters | Old ports stop mattering (Pecorella warns of it); wages, yards and ships do not scale |

**Where I would start:** `n^2` with port 2 priced apart, shown as a discount for ports that are halfway, once later ports have been shown to grow.

## Literature

Pecorella, *The Math of Idle Games*, [part I](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i) (cost and production growth) and [part III](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii) (resets) were read. Part II, on other ways of growing, could not be reached and is not relied on.

## To do it again

`docs/company-economy/`: `ceiling.ts` (section 1), `growth.ts` (one port over days, kept in `curves/`), `company.py` (sections 2, 3), `laws.py` and `rules.py` (sections 4, 5), `second.py` (second ports), `state.py` (whether schedules can stand in for each other: they cannot). The `.ts` files are bundled as `docs/economy-audit-2/README.md` shows; the `.py` files are run from their own folder.
