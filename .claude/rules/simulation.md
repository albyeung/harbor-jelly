---
paths:
  - "src/sim/**/*.ts"
  - "test/world.ts"
  - "test/harness.ts"
---

# The simulation

This is about today's game; the planner's files (`company.ts`, `port.ts`, `news.ts`, `plan.ts`, `self.ts`, `balance/`) have `.claude/rules/planner.md`. What must always hold: `docs/invariants.md`. Why the rules of the game are as they are: `docs/game-design.md`.

## Time and what is due

- The game goes in steps of a thirtieth of a second (`TICK` in `clock.ts`). The `Ledger` is owed what the clock shows and paid in whole steps, seen or unseen, so the number of pictures can be changed at will. From two minutes on it is an absence (`Game.absence`).
- **A port has three layers, and only the last of them may owe anything.** What is there to be seen (`Scene`, `Quiet.picture`, `Quiet.log`) may be forgotten at any moment, and its going does nothing. Averages (`outlook.ts`) earn for the ordinary ships, whoever those are. What matters one by one is on `Port`, `Vessel` and in the save: a ship no average has in it, or that is still owed something, has her work, berth, wait and pay in `Port.accounts`. Something new that has an outcome of its own goes there, and nothing else does.
- **`Terminal` and `Quiet` are thrown away whenever the player comes or goes.** What is due at a port by the clock is kept on `Port` (`Port.due`, and beside it `holdUntil`, `stormUntil`, `gateSlowUntil`, `pardonAt`), and saved by `Port.clocks` as the time still to run. `Port.resume` takes off the time the game was closed.
  Two things are not. When a line's next ship comes goes along in the `Scene` that `Terminal.leave` hands over. The wait for a yard's next job starts afresh with each `Terminal`, 15 to 35 s (read in the code; nobody has worked out whether coming and going pays).
- `Game.time` is saved and goes on where it stood, and with it the hour, the tide and the weather; so does the wait for the next decision (`Game.deciding`). Neither moves on while the game is closed.
- The dice of `random.ts` are saved. A `Terminal` has dice of its own (`Terminal.roll`: ships asking, rush jobs, typhoons, yard jobs), so that those disturb nothing else. They start afresh with each opening and are the same for every seed.

## Working things out no oftener than needed

- Work something out as often as it can change. What is seen once for each picture belongs in `show`, the panel's things in its `refresh` four times a second, the averages of a resting port once a minute, prices and rights when asked. Say in the code why a thing runs as often as it does.
- Keep an answer until what it was worked out from changes, and let the cause say so. For a port that is `Port.makeup`: keep the text beside the answer and compare (`Terminal.known`). For what is drawn, let the change leave a mark that the drawing takes away (`Yard.dirty`,
  `Ship.stale`, `City.state`). Never ask whoever writes the next feature to remember to call something.
- **Whatever waits asks again at every step, so "nothing yet" has to be the cheapest answer of all** (`Yard.soonest`): it was once nearly half of a growing port. Hold such a thing by counting what it looks at, never by the clock (`test/yard.test.ts`).
- Do not keep what costs little. `Terminal.configure` looks everything over at every step for 2% of the simulation, and can never be out of date.
- The most the game may ever ask of a computer is one finished port. Nothing runs while a port is out of sight beyond `Quiet.tick`.

## In sight and out of it

- Whatever a port can earn, lose or decide goes into `outlook.ts` as well, or it stops when the player looks away. `test/rules.test.ts` tries every purchase and decision, and lists the few that are not felt, each with its reason.
- Speeds and distances of machines are in `motion.ts`, and the time for each job in `rates.ts`, so that the averages follow. What each level makes of them is said once, in `gearOf` there, for a port in sight and out of it. Two stray from that: `tug.ts` and `dredger.ts` keep their own speeds.
- Out of sight the ships in `Port.accounts` wait for a berth by the chances the averages give the lines (`timeHere`) and are worked by `Quiet.settle` at their pace, and hulls on the slip by `Quiet.build`. In sight `Terminal` has the ships, and `Terminal.snapshot` writes their accounts before every save (`Game.onSave`) and as the player leaves. A ship is off the books before her money moves. A rush job starts over if the game is closed on her.
- A port opens on a likely picture (`Quiet.picture`) worked out from the averages and a seed and never captured from a running port, or for one round of ships after it was left on the ships that were there (`Quiet.follow`). `rehearse` gets the machines moving behind the sheet that slides across, with nobody paid, so opening a port is never
  worth anything.
- Behind too slow a gate nothing seems wrong until the yard is full of imports, so a resting port keeps count of them (`Quiet.stock`).
- Decisions and typhoon warnings only come up at the port on screen.

## The quay and the roads

- Places are real: a crane belongs to the berth it was bought for (`Port.cranes`), blocks are opened one by one (`Port.blocks`). `Port.levels` keeps the totals and `Port.settle` reconciles the two.
- Traffic goes one way round: west along the yard road (`LANE_WEST`), east along the apron (`LANE_EAST`), turning across at the crossings (`AISLES`). Nothing stops in those lanes. Vehicles never overlap, but for one let through a knot on purpose (`KNOT` in `vehicles.ts`);
  a test counts overlaps and `Vehicle.knots`.
- Every bay is promised to one vehicle at a time (`Traffic.promise`), or something is sent where it cannot pull in and circles for good. The drive there and back is not symmetrical on a one-way loop (`tour`).
- One ship moves in the channel at a time. A ship on her way out gathers speed by where she is (`CLEAR` in `ship.ts`) and trucks go faster on the open road, so a longer block must not slow the channel or the gate.
- A ship's bays are not evenly spaced in every design: ask `Ship.colX`. Which sizes a channel takes: ask `afloat` and `deepest`. Sizes the simulation depends on are exported next to the model (`QUAY_CRANE`, `YARD_CRANE`, `bayXs`). Do not hard-code positions.
- Cranes work to still water (`Ship.topPos`) and merely draw themselves on the waves (`Ship.bob`). A vehicle's `x`, `z` and heading are kept in its `group`: that is where it is, not a pose. The group's height and scale are only drawn (`Terminal.animate`), so nothing asks the group for a place in the world (`Vehicle.deckWorld`).
- Texts of `Terminal.diagnosis` stay under some 90 letters, or the panel cuts them off.
