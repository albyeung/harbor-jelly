---
name: harbor-feature
description: How to add something to Harbor Jelly so that it stays cheap, saved and right out of sight. Use before designing or building a mechanic, upgrade, boost, decision, machine, vehicle, building, port, town design or panel element, and again before calling one done.
---

# Adding to Harbor Jelly

Whatever is added is paid for all day, at fifty ports, for years. `docs/invariants.md` has the laws, `docs/game-design.md` the reasons, `STYLE.md` the look.
The questions hold for both games. The table is about today's; for the planner read `.claude/rules/planner.md` in its place.

## Before it is begun

Answer each in a line, in the plan or the commit. Where one has no good answer the design is not ready.

1. **Right:** which laws does it touch, and does it need one of its own? What is not decided is asked, not guessed.
2. **With the rest:** what does it do to rush jobs, the player's own ships, the other yards, god mode, time away, a port out of sight?
3. **Whose it is:** which one object owns each thing it remembers, is it saved, and what does an old save give? Can it be worked out from what is remembered already?
4. **What it costs:** does it grow with ports, boxes, vehicles or pictures? How often is it worked out, and why?
5. **Seen or unseen:** does it come out the same undrawn?
6. **Again:** what is there already that does it, or half of it? Look for the figures, the units and the callers, not only for the name: what was found twice here nearly always had two names. What will the next feature get from it for free?
7. **Shown to be so:** which test would fail if it were wrong?
8. **Going wrong:** what happens after a month of running, and if it breaks, who is told?

No more machinery than the thing needs: no system for one user, no cleverness for a gain nobody measured. A foundation is worth it when the next feature gets it for free.

## What to use

| To add | Use | Do not |
|---|---|---|
| An upgrade | a line in `UPGRADES`, `GOODS`, `TOWN` or `LEVELS`; what comes first in `Port.needs` (a sight: `Game.canRaise`; a licence: `Port.wareNeeds`); its effect in `Terminal.configure` or a getter on `Port`, **and** in `outlook.ts`; a folder in `FOLDERS`; its blueprint in `Terminal.preview` | a price or a condition in the panel |
| A boost, a tax, a new way to be paid | a getter or method on `Port`: `rateFor` (each box), `reward` (leaving in time), `judge` and `turnAway` (name, run, stamps), `worth` and `worthOf` (contents), `vigour` (pace), `thrift` (prices), `payable` (wages) | the same sum in `Terminal` and again in `Quiet`; words on a card that the simulation does not keep |
| A ware, or a new way for one to go wrong | a line in `WARES`, with its colour at the same place in `LIVERIES` (`kit.ts`), its shape in `models/wares.ts` and its picture in `WARE_ICONS`; for the risk a word in `RISKS` (`ui.ts`), what it does in `Terminal`, what it costs on average in `Port.hopes`, and the time it takes in `outlook.ts` | copying `heavy`, which the averages leave out |
| Something the player decides about a port | a field on `Port`, in `toJSON` and `restore`, and in `Port.makeup` if takings follow from it. Give it its proper kind from the start, for `fits` reads off a new company what a save may hold | keeping it in `Terminal` |
| Something that comes round by the clock | a moment in `Port.due`, and in `Port.clocks` and `Port.resume` for the save | a countdown in `Terminal` or `Quiet` |
| A ship or parcel with something still owing on it | carried in `Moored` through `Terminal.leave`, `Quiet` and `Terminal.take`, and settled by whoever has it as she leaves | dropping it as the player looks away |
| A machine or vehicle | a class in `sim/` whose `update(dt)` only works out and whose `show()` only places; speeds and distances in `sim/motion.ts`, its time for a job in `sim/rates.ts`; its model in the group of a `Crowd` | speeds written anywhere else, a pose read back in `update` |
| A building, a tree, anything that stands | a builder in `models/` or `malaga/` with the helpers of `kit.ts`, then `fuse()`, handed out as clones, `trim()` once it stands. Small parts through `slight()`, lamps with `bulb()` and `gleam()`. In a town a `lot` in `models/town.ts`, or a design in `malaga/catalog.ts` with a light model (`detail`) | a material for its colour, geometry made per port, parts added one by one to the scene |
| Something that moves for the eye | `Terminal.show`, `scenery()` in `main.ts` or the `update` of what owns it, by the seconds it is given | a timer, a fixed amount for each picture |
| A port | an entry in `PORTS`; its rules in `Rules`, kept by `Terminal` and `outlook.ts` both; a look in `harbor.ts` or an `Art` | anything that runs out of sight beyond `Quiet.tick` |
| Something in the panel | markup built once, then patched in `refresh()`; a `row` for cards | rebuilding what is there, a number worked out by the panel |
| Something flying over the picture | `Fx`, painted once and only moved | text or size painted afresh as it goes |

After adding, changing or reordering a design in Málaga's town: `npm run portraits`.

## Before it is done

- [ ] What it takes the place of is gone: the code, its options, its styles and its words. Nothing in it is there for a caller that does not exist.
- [ ] Its laws are in `docs/invariants.md`, its moves in `test/ports.ts` (how: `docs/verification.md`), and each new test has been seen to fail with the thing broken.
- [ ] Whoever looks away and comes back, over and over, gains nothing and loses nothing by it.
- [ ] It is felt out of sight, or stands in `test/rules.test.ts` with its reason.
- [ ] It comes out the same at 5 pictures a second as at 30 (`pictures=5`), at 50 times the speed, and after saving and loading.
- [ ] At rest it does nothing, and what it makes is let go of: `npm run bench:app switching` ends where it was halfway (it goes round four ports; what more of them leave behind shows in `npm run bench:memory`).
- [ ] `npm run check:full` passes. Where nothing was meant to change, `npm run bench` prints the same fingerprints.
- [ ] If it is big, or on screen all the time: `npm run bench:app` before and after, in turns. Write down what came of it in `docs/performance.md`, also when it came to nothing.
- [ ] Why it is as it is stands in `docs/game-design.md`, if the code cannot say it.
