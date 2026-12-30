# Game design

What the game is meant to be, and why its rules are as they are. Prices, shares and speeds are balance: read them in the code (`src/sim/game.ts`, `city.ts`, `wares.ts`, `terminal.ts`), where each has its own comment.
What must always hold is in `docs/invariants.md`. Economic questions nobody has decided are in `docs/economy-questions.md`; change none of them in passing.

## Principles

- **What is on screen is the real state of the simulation:** every box, ship, crane, tractor and truck. Never fake activity. A model may show state but never invent it.
- **The port is a chain:** berth, quay cranes, yard, gate. The slowest link sets the pace, and the player's job is to find and mend it.
- **Following the advice is enough.** A player who only does what the advice says has to be able to grow the port; a test plays four hours that way. So the advice names the link that is really slow, and never depends on the goods yard, the
  town, other yards, own ships or the levers below.
- **No rule locks the player in.** Late ships earn no stamps, so the advice offers dropping a line, and a line's card says before it is signed what it would add to the port's income or take from it.
- **Routine trouble only costs money and reliability.** Only rare decisions with real stakes interrupt the player (`src/sim/events.ts`), each with a deadline and something that happens if nobody answers. That is meant to be safe;
  for a pay claim it is not (`docs/economy-questions.md`, 1).
- **Nothing is offered before it makes sense.** What must come first is in `Port.needs`; what else stands in the way is in `Port.blocker` (lines), `Port.wareNeeds` (licences) and `Game.canRaise` (sights).
- **Every lever has to be able to pay.** Measure one in a stretched mid-game port before adding it. Keeping yard blocks for imports or exports only ever cost throughput, so it was taken out.
- **Nobody to look after.** Every machine comes with its worker, and only cash and permits are ever asked for. Named crews were taken out on 2026-12-26 because looking after them was a chore. What promotion added to a machine's speed (up to
  22%) went into the speed upgrades (`STEP`), so that a finished port is as fast as it was with foremen on everything.

## Money and permits

- Each port keeps its own cash, permits and income, and pays for what is built there. The company takes `COMPANY_SHARE` of every port's takings, founds new ports with it and buys nothing else. So the fiftieth port is as much work as the first.
- Cash buys everything. Permits come mostly from stamps, for ships that leave on time, and are needed for what enlarges the port: berths, dredging, the outer yard blocks, a naval base, the ground of each goods building, and the
  loads of several boxes.
- Prices follow a port's trade (`Port.size`), so a big harbour earns more, costs more and grows at the pace of a small one. Yards other than container berths, and their gangs, are priced alike everywhere,
  because their customers pay alike everywhere (their power tools are not). Measure a new port's first hours against Jelly Sound's.
- A new port's price rises with the number of ports. The first few are cheap; after that it keeps step with the ports paying for it, so the wait never shrinks to nothing.
- Never work a payment out from what a port has earned so far (`stats.earned`). Time away counts in it and is itself paid by the pace of earning, so the two drive each other up: one save was paid $715 million for 52 minutes. Time
  away is also held to what a full quay could have moved (`FULL_QUAY`).
- Running a port costs `WAGE` a minute for each of `Port.machines`, working or not.

## Growing a port

- **The opening** (`OPENING`): the first five levels of nine upgrades are cut in price, so that a new port has about ten things to buy in its first ten minutes and its second line within twenty-five. Chance moves these times a good deal: measure over several seeds.
- **Two ladders in one** (`ladder`): the first levels build a young port, the later ones start again at a far higher price, for a full quay with good boxes crossing it. The five big lines at every port (`GRAND`) are what the later ones are for. No
  port can take them all early, on purpose.
- **What limits a full quay is the driving, not any one machine.** With one box a trip, two thirds of the tractors stand idle while the cranes wait. So the big steps are more boxes at a time (`Terminal.capacity`). More tractors than 24 only got in
  the way: the quay has no bays for more to rest in, and one that rests in a bay promised to another keeps that one circling for good.
- **The advice looks an hour ahead** (`Terminal.diagnosis`). It recommends no step the port could not pay for within the hour while something nearer would help. Without that, long ladders keep a young port saving for one dear step and it stops growing.
- **Room for another line** is said only when one would pay (`Terminal.nextLine`), by what `outlook.ts` works out and not by how busy the berths are: every port came to a point, an hour in, where the berths said there was room and each line on
  offer made it poorer. With two lines at one berth the outlook is too gloomy about ships being late.
- **More lines are on offer than there is room for,** on purpose. Which to sign and how often each sails is the player's choice. Each carries a cargo (`CARGO`) that asks something of the port.
- **Arranging the port** is optional: which lines' ships are kept for a berth (`Port.homes`), whose cranes get idle tractors first (`Port.first`), moving a crane to the berth next door. Left alone, ships take the first free berth and cranes are spread
  evenly, which works but wastes the big lines.
- **On-time bonuses** grow with how early a ship leaves (`PACE`) and with the run of ships on time (`STREAK`).
- **Reliability** (`Port.reliability`; also "name" and "trust" in these guides, "on time" on the panel) moves 15% of the way to 100 with each ship on time and to 0 with each one late or turned away. Lines ask for it before they sign, and rush jobs before they are offered.
- A small ship is still long enough for the cranes a berth has. With feeders a bay shorter a middling port earned an eighth less, because one crane at a time could reach them. Measure before shortening a class.

## What a port grows by once the quay is full

A full quay lifts only so many boxes, so from then on a port grows by what is in them and by what stands beside it. None of this is in the advice, on purpose.

- **The goods yard** (`GOODS`): each step makes more of the boxes one of the better goods. A box's colour is its contents from the ship to the truck, so `Terminal.paid` pays what is really on the hook.
- **The market** (`src/sim/wares.ts`): goods with a risk, two each way at most. The simulation keeps every one of the four risks, and no accident puts a port in debt.
- **The town** (`TOWN`): a step speeds no box up. It puts something new in the streets and makes ships pay more (`Port.appeal`: box fees, bonuses, yard work and own ships' freight, not retainers or time away, which follows the rate anyway). Every step has
  to show: each look in `models/town.ts` needs at least as many things in a place as the place has steps. Later steps are bought for their looks and take weeks to pay for themselves.
- **Málaga's town** (`src/sim/city.ts`) is of a newer kind, which the other ports are to get in time, each with designs of its own. Levels open styles and do more of that kind's one job. What stands on a plot is the player's to dress, free and as often as
  they like. The eight sights are the last thing a port finishes, and most wait for a rank. Nothing here waits on time. Never write a boost on a card that the simulation does not keep: `test/city.test.ts` holds most of
  them to their words, but not Atarazanas nor the second stages of La Farola and the Roman Theatre.

## Rush jobs

A ship that pays several times the ordinary, all of it if she leaves in time, against a stake the player puts up (`URGENT` in `terminal.ts`). One at a time, at a port with a second berth and a good name, and only the player can take one on.

- The stake is put up beforehand, so that a loss never puts a port in debt.
- Ships waiting behind her are given the time back. Without that, the broken run of ships on time cost a busy port more than the job paid.
- None is offered that a typhoon or the tide would spoil, and no decision comes up while one is under way. Closing the game never loses one: she comes in again with her whole time to run.
- Her pay is kept out of `Port.rate`, or one job would be paid for all over again as time away.
- She is judged like any ship: late, she also costs reliability, stamps and the run. Comments in the code say the stake is all that is at risk (`docs/invariants.md`, section 5).

## Yards, ships and harbours

- **A stretch of quay does one thing at a time** (`Port.yards`): a container berth or one of `WORKS`. The first is always a container berth. A yard can be turned over to another use when it is empty, and what stood on it is sold with it. Other yards
  have gangs in place of cranes and share the channel, the queue, the tugs, the bonus and the stamps with everything else.
- **The player's own ships** (`Vessel`, `Game.fleet`) are ordered at a shipyard, built on its slip and trade to a timetable of their own, for freight on every box and no bonus. The biggest ships stay the lines'. They are balanced against the lines
  by measurement, and a port with no room to spare is worse off for one more: measure again before changing `FREIGHT`, `HOLDS`, `ENGINES` or `FITS`. A test holds that a Feeder repays her price within the hour and not three times over.
- **Famous harbours** (Rotterdam, Yokohama, Los Angeles, Shanghai) can be founded in any order with company money and are never offered to a new player. Each has one rule of its own (`Rules`), taken from the real place, which the simulation keeps and
  something in the world shows. **A rule has to bite and has to leave a way through:** measure both before adding one.

## For the player who tests

- **God mode** makes every price free; what has to be built first still has to be. It must keep working when a resource is added: prices go through `Game.lacks` and `Game.pay`, while founding a port (`Game.canExpand`, `Game.expand`), the stake of a rush job (`Game.wager`) and the advice (`Terminal.diagnosis`) each ask for it themselves. Wages, voyages,
  fines and what decisions cost are still taken (`docs/economy-questions.md`, 7).
- **Speed** (1 to 500 times) repeats the ordinary small step, never a longer one, and is never saved. It plays on the real save unless `fresh=1` is given.

## Measured, and when

Balance was measured as it was built. Everything above the row "Since the crews were taken out" is **older than `86d5628`** (2026-12-26), which took the crews out and raised the speed steps (`STEP`: from 15% to 20% a level, yard cranes from 20% to 25%), and has not been measured again. The figures from `c4c8f51` came in with
the very first commit, so the version they were measured at is not known.

| What | Found | Commit |
|---|---|---|
| Big lines at berths of their own, three cranes and first call for the biggest, in a stretched port | earnings up by over half | `c4c8f51` |
| The deeper dredge at Rotterdam | about a quarter more income | `c4c8f51` |
| Yokohama's seven yard blocks | turn round five big lines, not six | `c4c8f51` |
| Own ships at Jelly Sound with room at the berths | Feeder $9,000 an hour, Panamax $20,000, repaid in 35 to 50 minutes. Four Panamaxes beat the port's first three lines. Reefer and heavy-lift holds earn the same a voyage in fewer boxes | `c4c8f51` |
| Goods yard, Jelly Sound, four berths and eight lines, no town | $3,500 a minute, then $4,400, $6,300, $10,300, $18,500 as each building is finished | `f98f306` |
| Finished Málaga | 45 boxes a minute with the first ladders and four lines; about 160 with everything, all thirteen lines on time and the berths two thirds busy | `0412f80` |
| Wares, Jelly Sound, three berths and four lines | $2,050 a minute; $2,220 with peaches, $2,500 with coffee too, $3,400 with marble and glassware. At a port already behind, marble takes late ships from 25% to 34% | `2dec4e5` |
| Wares, finished port | $17,200 a minute; $25,700 with flowers and perfume, $33,500 with bells and paintings | `2dec4e5` |
| Rush jobs taken blindly at a young port | 11 in 20 in time (×3 8 in 10, ×5 1 in 3), which loses money: three in five is the break-even | `2dec4e5` |
| Rush jobs taken when the estimate (`Terminal.reckon`) leaves a seventh to spare | 74 of 74 in time, at a young and a middling port | `2dec4e5` |
| Rush jobs at a finished port, blindly | 27 of 27 in time, takings up by four fifths | `2dec4e5` |
| *Since the crews were taken out* | | |
| 84 lines tried at growing ports | the outlook said yes to 24, all of which paid, and turned down one that would have | `6760b8d` |

Worked out from measured takings, never played through: all ladders together cost about $3 billion at the smallest ports, some 70 hours of running for a Málaga with its goods yard finished, on top of what the first levels took (`0412f80`). The goods yard costs $37 million there, some 52 hours of a full port's
takings (`f98f306`). The plain town costs $12 million there, five days of eight hours once the quay is built (`0dcfe7e`). The first licence is paid back in some four hours, the last pair in some forty-five (`2dec4e5`).

## Planned, or due a second look

- An emissions cap is planned and not built.
- The other ports are to get towns with designs of their own, as Málaga has. `sky.ts` so far builds only Málaga's art.
- The terms of rush jobs: the risk is gone once a port is fast, and for anyone who reads the estimate. Measure again before changing them.
- The prices of Málaga's sights have not been measured against a full port's takings.
- The desktop app has no icon yet, and `npm run dist` does not sign it.
