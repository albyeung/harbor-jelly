# A proposal for the balance, 27 December 2026

**Nothing here is in the game.** The numbers are in `candidate.json`; no file of `src/` reads it. Everything below comes from the averages (today's forecast) and has not been played. Money is what a port keeps, a minute, at the smallest harbours; a day is 3.5 hours of play, which with time away is worth 10 hours of income.

## What is wrong today

| | Found |
|---|---|
| A port stops on day 4 | It has bought its two multipliers. The goods yard makes a box worth 12 times as much for $37M, the town 1.5 times for $10M. All that is a quarter of an hour's to a few hours' income a step |
| $2.9B of later quay steps look worthless | They are not all. With the early machines a finished port makes $105k at full depth, with the late ones $201k. But singly most bring little: they pay together with depth and with more sailings |
| Which ones | What income loses without a ladder's later part: crane drives $65k, yard cranes $21k, stacked loads $17k, big spreaders $13k. Tugs count while berths are full. **Tractor engines, faster trucks, stacks past the second step, yard spreaders and the last bigger loads: about $1k or less each** |
| Depth | With good machines: $65k, $113k, $153k, $201k at depth 2, 3, 4, 5. The third costs $400k and is bought in passing, the fifth $194M and is a wall |

## The rule behind the prices

**A step is paid back in about four fifths of the hours of income the port has behind it.** So on day 2 in 10 to 15 hours, on day 7 in 50 to 60, after two weeks in over 100, where the advice stops naming it.

- `price = what the step adds an hour × age / 1.25`, and a port that puts all it makes into such steps grows as `income ~ age^1.25`: fast at first, slower and slower, without an edge.
- It says what a price should be; it is **not** put into the game. Prices stay ladders of a first price and a growth (`Climb`), fitted to it by hand.
- It holds for what brings money. The town, the first day and whatever is bought for its looks keep prices of their own.

## Candidate prices

| Ladder | Today | Proposed |
|---|---|---|
| Quay, first parts; day 1 | | unchanged |
| Dredging 3, 4, 5 | $0.4M, $8.8M, $194M | $3M, $15M, $75M |
| Crane drives, 6th to 15th | $0.15M × 2.4 a step, last $396M | $0.7M × 1.6, last $48M |
| Yard crane drives, 5th to 14th | $0.15M × 2.4, last $396M | $0.2M × 1.5, last $7.7M |
| Tugs, 4th to 8th | $0.06M × 6, last $78M | $0.3M × 2.6, last $14M |
| Second big spreader, stacked load, yard spreader | $80M, $8M, $50M | $40M, $10M, $10M |
| Cars | $8k × 1.35 | $8k × 1.6 |
| Medicine | $50k × 1.35 | $250k × 1.45 |
| Electronics | $250k × 1.35 | $2.5M × 1.25 |
| Luxury | $1M × 1.35, last $8.2M | $10M × 1.19, last $34M |
| Goods yard in all | $37M | $219M |
| Town | $10M | $24M: first steps as today, only the growth is steeper |
| Market licences, cheapest to dearest | $40k to $30M | $0.3M, $1.2M, $4M, $8M, $25M, $45M, $80M, $120M |

The licences have to go with the goods yard. At today's prices they would be paid back in 1 to 18 hours just when all else takes 10 to 90, and everyone would have to take the risky way. As proposed they pay by the rule if a ware is dealt in one way, and twice as fast both ways: the reward for the risk.

## New ports

`founding = size × (first four from the table, then $2.3M × ports²)`. Table: $75k, $2M, $8M, $30M, all as today.

- **Halfway, proposed:** a port that makes half of what it makes after two weeks. With these prices that is day 7, the same day as half of the two weeks. Today half the income, half the time and half the money lie so far apart that port 10 would have to cost anything from $39M to $170M.
- Port 10 is $186M: 8 days of saving with nine such ports like Jelly Sound, 6 with nine like Amber: 7 between them.
- In a course of play the older ports are past halfway by then, so the wait is really 4 to 5 days (port 10 comes on day 26 to 32), and it goes on growing: 7 to 9 days for the 20th. With today's prices it jumps at the seventh and then falls for good.
- Port 2 stays at $75k: the first night pays for it, and some who never heed the advice took longer than two days in the third audit.

## What comes of it

Income at the end of each day in $1,000 a minute, whoever follows the game's own advice:

| Day | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Jelly Sound today | 7 | 38 | 95 | 114 | 114 | 114 | | | | | | |
| Jelly Sound proposed | 7 | 19 | 32 | 36 | 56 | 72 | 84 | 97 | 97 | 144 | 154 | 154 |
| steps bought | 95 | 27 | 20 | 12 | 6 | 6 | 6 | 4 | 0 | 10 | 3 | 0 |
| Amber proposed | 7 | 31 | 44 | 63 | 85 | 104 | 125 | 125 | 184 | 213 | 213 | 213 |

- **Paybacks rise as meant:** 10 to 19 hours on day 2, 23 to 42 on day 4, 48 to 60 on day 7, 73 to 85 on the last day of growth.
- **Milestones:** depth 3 with the plant and mega lines on day 2 to 3, depth 4 with the grand line on day 4 to 5 (income up by half within the day), depth 5 with the titan on day 9 to 10 (up by half again), luxury goods in between.
- **Growth ends on day 10 to 11 and not after two weeks,** and still with an edge. Prices alone do not bring more: what is missing is the late machines the advice cannot see (another quarter of income) and, for whoever dares, the licences (up to some 50%).
- **One day without a purchase** is left at each harbour, before the last dredging (3.6 hours of play). With $108M in place of $75M it was 6 to 7 hours.
- The company has $0.7M to $0.9M by the end of day 2. Port 2 costs $75k.


With all late prices a quarter lower or higher the growth ends after 8 or 12 days in place of 10, for the planner that buys best (tried with the last dredging at $108M). So one factor on the late prices sets the length. A mistake of 25% in what the averages promise does as much.

## What it costs, and what it does not settle

- **Days 2 to 4 are slower.** Income after day 3 is a third of today's at Jelly Sound. Nothing is taken from day 1.
- **The advice sees half of the late machines.** It weighs a machine, or a machine with a line, but never a machine with more sailings, so at Jelly Sound it stops at $154k where a planner who tries both reaches $195k. Until it can, the port still stops short for whoever follows it. This is one general rule to add, and it should come before the prices.
- **Five ladders stay without use** (above). Lower prices do not help them. Either they get a job or they go; that is the separate problem of content.
- **After two weeks a small harbour has nothing to spend on:** some $90M a day. Málaga has its sights. The others need something of the kind.
- **Saves:** whoever has bought keeps it. A port half built meets dearer goods and cheaper machines.
- **Rotterdam's sixth step of dredging** follows the ladder: $375M in place of $4.3B at the smallest size. Not looked at.
- **The player's own ships** cost $5k to $16k at any age and are held back only by room at the berths. Not looked at.

## Later, and only as an idea: what the company buys

The company's purse founds ports and nothing else. For the long run it could also pay for things that bring no income: a harbour's sights, colours for a fleet, a headquarters. Priced in days of what the whole company takes in, each would stand against the next port, which is a choice worth having. It is a new mechanism (law M3 has to be looked at) and would come after the rest.

## How to find out whether it is right

The averages are not to be trusted where most of the late money is: full berths, loads of several boxes. So those are played first, and cheaply.

| Stage | What is played | Game hours | Goes on only if |
|---|---|---|---|
| 1. Do the big projects do what they are priced for? | Matched ports, the same ships, 20 + 90 minutes, two seeds. Jelly Sound: before and after the fourth dredging, before the fifth, after it, with three crane drives more, with the big loads and more sailings (6 cases). A second harbour: three of them. Two dear licences against none (2 cases) | 41 | each brings at least half of what is foretold and pays back within 150 hours as played |
| 2. The first four days | the follower and the player by eye, three seeds each; the one who looks seldom, two | 112 | all followers can pay for port 2 by the end of day 2; no day without anything to buy; nobody stuck |
| 3. Two weeks | the follower, two seeds | 98 | still growing on day 10, nothing longer than a day without a purchase, slowed by day 16 |

- Stage 1 settles prices one by one: a project that brings half is priced at half, by the rule. That is no fitting of the forecast.
- The marks are written down and committed before each stage, and each stage is reported before the next.
- Of what is played, only stage 3 says anything about two weeks, and nothing says whether players will like it.

## To do it again

`node bundle.mjs plan.ts plan.mjs`, then `node plan.mjs '<candidate.json with base, days>' out.json`; `run.ts` is the same for the game's own advice (slow), `worth.ts` what each ladder is worth. `runs/`: `f-` the planner, `c-J-` the advice at the proposed prices, `c-H-` the same with the last dredging at $108M, `base2` the first two days at today's prices. The planner starts from the end of day 1,
spends money the moment it is earned and tries machines together with sailings, so it is a better buyer than anybody. `patch.ts` changes the numbers in memory; it knows neither the new law for ports nor the licences, which were worked out on the side.
