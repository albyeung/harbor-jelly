# Adding to the game without the economy coming loose

**A requirement for work to come, set by the user on 27 December 2026. Nothing here is built because of it, and it asks for no redesign.** What does not exist yet is marked *to come*.
The game will go on getting machines, lines, cargoes, ports and new ways of working. The aim is no forecast that is right about everything. It is one that can be added to a piece at a time, checked each time, and that says where it does not know.
How a mechanic is made and tested otherwise is in `CLAUDE.md` and `docs/verification.md` ("Adding a mechanic"); this is what comes on top for the forecast and the advice.

## The chain, and who works out each link

Each link takes what the one before it gives and knows nothing of those further on. A new thing belongs to one of them; if it seems to belong to two, it is two things.

| Link | Asks | In the forecast (`outlook.ts` unless said) |
|---|---|---|
| Demand | which ships come, how often, with what | lines, `Port.every`, `Port.sailings` |
| Handling | how long a lift and a load take | `rates.ts`, from the speeds in `motion.ts` |
| Transport | how long tractors and lorries are under way | `hauls`, `lorryTime` in `rates.ts` |
| Storage | how much lies in the yard, how high, for how long | `space`, `high`, `idle` |
| Congestion | who waits for whom, and how long | `links`, `queue`, `settle`, and what is measured: `FIT` |
| Reliability | who leaves in time | `within`, `onTime` |
| Money | what that pays and costs | `economy.ts`, from `balance/` |

## First: is it a number or a mechanism?

- **A number** changes how much: a price, a fee, a speed, a further level of what there is, a line or a port made of known parts. It goes in `balance/` (or `motion.ts` for a speed), and the forecast, the advice and the players of `test/playtest/` follow by themselves. Follow "To change a number" in `docs/economy.md`.
  It can still take a port to where nobody has measured: see the last section.
- **A mechanism** changes who waits for whom, or what one machine can do at a time: a new vehicle, a second crane at a block, boxes that may not be stacked, a rule of a harbour. The forecast knows nothing of it until it is told. Everything below is for these.

Ask: *could the forecast as it is be right about this, given only new numbers?* If not, it is a mechanism.

## One place for each number and each rule

- A number somebody chose stands once, in `src/sim/balance/`; a speed or a distance once, in `motion.ts` or `layout.ts`; a sum once, in `economy.ts`. The forecast, the advice and the players ask for it and never write it down again.
- `FIT` is measured, not chosen. Each number in it says what was counted to get it.
- **A rule of handling is as easily written twice as a price, and harder to see.** The port decides in `terminal.ts` how many boxes go in one lift and how long a place is kept; the forecast had its own idea of both, and that was the error found in December 2026 (`docs/forecast-diagnosis`).
  So whoever changes how a job is done looks for the same job in `rates.ts` and `outlook.ts`, and where both can ask one function, they do.
- What a player of `test/playtest/` believes about the game is theirs and may be wrong. What the game *is* they ask for.

## The steps for a new mechanism

1. **Say which link it is in, and what it might get in the way of,** in a line each, before writing it.
2. **Count it in the real port first:** how often, how long, how many at once. Put it in the forecast from the rule itself. Only what cannot be worked out becomes a number in `FIT`.
3. **Check the parts before the money.** Lifts, waits and places taken each against what was counted. Two errors can cancel out in the income, and here they did.
4. **Play it in pairs:** the same port with and without it, the same ships due at the same moments (`play2.ts` in `docs/forecast-correction` does this). What it adds is what is judged, not only what the port makes.
5. **Play it together with what it touches,** at least with the machine before it and the one after it in the chain, each at its least and its most. The same bigger lorries cost one full port some 8% and made no difference to speak of at eight others.
6. **Fit on some ports, judge on others.** Write the marks down and commit them with the forecast before the others are played. A port once looked at is a port for fitting from then on.
7. **Ask everything that was asked before** (next section). Whatever got worse is said, even if the average got better.
8. **Say where it is not known,** in the last section.

Choose the marks so that they can be met or missed. In December two standard errors came to 11% of income at late ports, so hardly any purchase could count as good or bad. Reckon the luck first, from ports for fitting, then settle how long to play. And choose purchases that are expected to do harm as well as good.

## Ports to check against (*to come* as one set)

There are 71 stored ports in `bench/accuracy.json`, nine with bigger lorries and none of those with bigger yard lifts as well, and the recordings of `docs/forecast-diagnosis` and `docs/forecast-correction`. They are to become one set that covers, with a few ports for each rather than every combination:

| | From | To |
|---|---|---|
| Size and stage | two berths, three lines | four berths, thirteen lines |
| Crowding | berths half empty | more ships than berths, and the edge between |
| Yard | seven blocks | twelve; nearly empty and nearly full |
| Loads | one box on everything | lorry, tractor, yard crane and quay crane each bigger than the others in turn |
| Harbour | the common look | tide, typhoons, rush hours, little ground |

Each entry keeps the port, the seeds, the commit, how long it was played and what came of it. **Results are added and never written over:** a new forecast is asked about the old ports as they were played then. Only a change to how the port itself works makes a recording out of date; it is then marked so and played again. This belongs in the
economy evaluations and not in `npm test`; the everyday tests keep a handful at most.

## Where the forecast is not to be trusted

A purchase that is poorly understood is not to be recommended with confidence. *To come:* the forecast says for each answer whether the port is like those it was checked at, and the advice then says so, prefers what is known, or keeps quiet. It takes no freedom from the player. Until then this list is kept by hand, for today's forecast:

| Where | What was seen |
|---|---|
| Lorries for several boxes at a full port | too hopeful by up to a fifth, and the purchase itself can have the wrong sign (Jelly Sound) |
| Berths very nearly full | half the ships said to be late where hardly one was (port 203) |
| A yard on the point of filling up | said to fall to half in one step where nothing happened (219) |
| Few yard blocks and busy yard cranes | a third too little (226, Yokohama) |
| A new line that fills the berths | hangs on which ships happen to come; a sum of averages says little (201) |
| Berths kept for a line, first call on tractors | not in the forecast at all (`docs/performance.md`) |
