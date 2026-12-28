# How the economy is put together, and how it is judged

Six things that are easily mixed up are kept apart. Each may lean on those above it and never on those below; the linter holds what it can of that.

| | Where | What it is |
|---|---|---|
| Balance | `src/sim/balance/` | Numbers that somebody chose: prices, pay, ports, ships, what a level does. No logic. |
| Equations | `src/sim/economy.ts` | The sums made of them, as plain functions: a price, a bonus, what is kept, time away. |
| Rules | `Port`, `Game`, `outlook.ts` | What happens. They ask the equations. `FIT` in `outlook.ts` is measured, not chosen, and so is no balance. |
| Advice | `src/sim/advice.ts` | One policy worked out from the rules. It knows no price by name, so it follows a change of balance by itself. Its own limits stand at its top. |
| Players | `test/playtest/` | Ways to play. Those in `alone.ts` never hear the advice and measure it from outside. |
| Aims and measures | `test/economy/targets.ts`, `metrics.ts` | What is hoped for, and what is found. Neither knows of the other's figures. |

The player who follows the advice is a yardstick and not the usual player. Nothing here says how people will play or whether they like it.

## To change a number

1. Change it in `src/sim/balance/`. Nothing else needs to be told.
2. `npx vitest run economy.` now shows every price, payment and piece of advice that moved, against `test/economy/today/`. Look it over, then `npx vitest run economy. -u` takes it down as the new state.
3. `npm run economy:quick` (half a minute), and before anything is settled `npm run economy`.

## The tools

- **`npm run check`, `check:full`**: laws, equations, the record of today's economy, the advice at fixed ports. They pass or fail.
- **`npm run economy:quick`**: days of following the advice by the averages, without chance, held against the aims. It never fails. Checked against the games of the third audit: goods yard and town
  complete after 11 hours on day 4 in both, and $238M against $236M in hand after a week. It is blind to jams, events, rush jobs and ships asking to call, and it plays small harbours only.
- **`npm run economy`**: games really played, several kinds of player, three seeds. By hand or once a week on GitHub. It reports and never fails.
- **`npm run economy:prices`**: writes `economy-prices.md`, proposed prices beside today's. The game uses none of them.

## Prices: which purse, and which time

- **What is built at a port is paid by that port,** out of what it keeps: its takings less the company's share and wages.
- **New ports are paid by the company,** out of its share of what all its ports take in at that stage. The two are never held against each other's income.
- **Time to save** is price over the whole income of the purse that pays, with what is in it already taken off, and time away counted as far as it is paid (half, eight hours at most).
- **Time to pay back** is price over what the step adds. A step can be quick to save for and never pay, as most of the town's are, or the other way round.

The proposals in `candidates.ts` fit only what suits them: the goods yard's ladders (still a first price and a growth) and the prices of ports. The quay's early ladders are left alone, because nothing measured speaks against them.

## Two gaps that were closed before the numbers are balanced

**One line in the place of another.** The advice now weighs it, with the dredging the new line needs and nothing more. What it counts:

- *Gain:* what the port keeps with the new line and without the old one, after the company's share and wages, late ships and lost bonuses counted in. The dredging is the whole price: letting a line go costs nothing.
- *Name:* enough ships have to leave in time for either line to be signed anew, and the line let go has to be willing to come back as things stand. So nothing is advised that could not be taken back.
- *Permits:* stamps are given by the ship and not by the box, so big ships in place of small ones bring fewer. No swap is named before the permits for everything still for sale are in hand. **This is what matters most.** With no more asked than that
  a swap bring a larger share of cash than it costs of permits, the averages had a new port make eight swaps in its first eight hours, each of them sound by itself, and after eleven hours it kept $45,000 a minute in place of $112,000, short of permits all the way.
- *The player's own arrangements:* a line with a berth kept for it is never the one to go.
- *A line on top comes first:* where a line does well beside the others, letting one go has to bring another tenth. Without that, whoever had let one line go was told to let a second go before the new one had come.

It counts neither the few minutes until the new line's first ship is worked nor what the player's own ships lose at fuller berths. At growing ports the advice is what it was: `npm run economy:quick` comes out the same to the last figure.

*Played, not only worked out* (`Terminal`, three seeds, 90 minutes each after 20 to settle, a week-old Jelly Sound; money kept a minute):

| | Before | After, averages | After, played | In time, played | Paid back, averages | Paid back, played |
|---|---|---|---|---|---|---|
| Polar in place of the feeder, eleven lines, free | $97,000 | +$13,500 | +$14,400 | 100% | at once | at once |
| Titan in place of Skerry, advice follower, dredging $194M | $112,000 | +$30,900 | +$26,100 | 93% | 104 h | 124 h |
| Titan in place of the feeder, enthusiast, dredging $194M | $111,000 | +$39,000 | +$16,500 | 86% | 83 h | 195 h |

So a swap pays in all three, and in both of the last two it did better than the same line on top of the others. But **the averages think too well of the enthusiast's port**: they expect hardly a ship late there, and one in seven was. By what was played that swap is past the limit of
100 hours, and the advice names it all the same. Why is known since (`docs/forecast-diagnosis`): they
make too little of the yard cranes' work with bigger lorries. A mended forecast was tried and not taken (`docs/forecast-correction`), so paybacks at full ports with bigger lorries are still not to be relied on.

*What the limit of 100 hours keeps back* (`Advisor.standing.beyond`; 61 different ports as the third audit's players left them, by the averages): at 13 of them, all with twelve lines, the titan in place of a small line for the last dredging, $30,700 to $31,700 a minute more, paid back in 102 to 105 hours.
At 4 more the same swap is within it, at 82 to 85 hours. The other way to the titan, with eleven to nineteen steps so that nobody has to go, takes 109 hours at best. Nothing else beyond the limit adds as much as $2,000 a minute. The limit stays as it is, and provisional.

**The jam at the gate.** While work is stopped (a storm, a strike, a typhoon) the lorries queueing at the booths stand still, as they should. The rule for knots took each for stuck after 15 seconds and let it through whoever was in front, so they came to stand on each other at the turn into the gate, where
they got by only by that same rule from then on. One stoppage in 72 left a busy port jammed for an hour or more. Now time while work is stopped is not counted as time stuck (`Vehicle.halted`). What had been counted before the stoppage still stands, so a real knot is undone after the same 15 seconds of
work as ever. In the same six runs with twelve stoppages each there were 43 to 1,086 such knots, and now none. `test/jam.test.ts` holds both halves.

**Machines with more sailings.** The advice weighs a set of machines also together with more sailings of the lines there are, as it does with a new line, and leaves out of both whatever is not needed. More sailings by themselves cost nothing and can be taken back, so they need bring no more
than any step has to (`FELT`), but only where nine ships in ten still leave in time (`EASY`); below that they have to bring a tenth, as before. They come after every line worth having, one in the place of another among them: more ships would take her room. By the averages at today's prices a follower's
port ends at $135k a minute in place of $114k at Jelly Sound and at $202k in place of $158k at Amber, and the opening is what it was. What it does not see: once the sailings are taken, a line or a swap is weighed with them in place and never with fewer. Played: `docs/economy-advice-1`.

## What the advice does not say

**Nothing pays soon is not fully developed.** `Advisor.standing` tells them apart: `growth` is empty at a week-old port while `unbuilt` is 61. The screen says only that nothing pays for itself soon.

## Going on past the fourth day: a problem of content and progression

**Kept apart from the prices, by decision of 27 December 2026.** Most of what is left to build at a grown port brings next to nothing, and lower prices alone are not to be the answer. It is for the design of what there is to do and of how a port goes on growing, not for the calibration.

By the averages, at a week-old small harbour: of the 61 steps left only the biggest line adds much: with the last dredging and thirteen steps, 31 hours of saving and 111 of payback, or with the dredging alone in place of a small line, 102 to 105. The others add next to nothing, since the port has all the ships it
can take: more machines have nothing to do. **A lower price does not make a step worth building that adds nothing.** Ways to look at, each to be measured first:

- the last dredging in several steps, each opening something, in place of one wall of $194M;
- more for a full quay to carry: better terms or bigger ships from lines already signed, or goods worth more, so that the later machines have work;
- places for what is wanted and not needed (sights, looks), honestly shown as such.
