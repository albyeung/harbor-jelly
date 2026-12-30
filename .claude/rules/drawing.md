---
paths:
  - "src/*.ts"
  - "src/models/**/*.ts"
  - "src/malaga/**/*.ts"
  - "src/sim/{ship,ghost}.ts"
  - "src/planner/{view,stage,stacks,grounds,trader,portraits}.ts"
---

# What is drawn

How things have to look: `STYLE.md`; read it before changing anything visible, and look at the result with `npm run shot`. What drawing costs, and what was tried and turned down: `docs/performance.md`.

Nearly all the game takes of a computer goes into its pictures. Doing without is better than doing it faster, and nothing out of sight is drawn at all.

## Models

- Geometry comes from the helpers of `kit.ts` and goes through `fuse()`: made once for the whole program, handed out as clones, all in one paint (that is, material: `PAINT`). Only parts that move on their own stay separate. `fuse(model, n)` cuts a long one into lengths, so that what is out of view is skipped.
- **A paint of its own is the exception.** Put it on the list in `test/rules.test.ts` with a stand-in in `rehearsal.ts` if it only turns up later in play, and try it cold: too many new paints at once have hung the graphics process.
- A solid part is drawn three times: picture, shadow, contact shading. Rails, rungs and stripes go through `slight()` and are drawn once. Ropes are a `strand`. Trees in rows at the back are `'middling'`, people in the light models of the town `plain`.
- `trim()` once a thing stands where it belongs leaves out the backs and undersides that a camera which never turns cannot see. The whole list of triangles stays in `geometry.userData.whole`: ask `wholeOf()` wherever a shape has to be closed (picking, outlines, the ground map).
- **Everything has an owner that lets go of it.** Taking a model out of the scene frees nothing until `discard()`. `Terminal.dispose` lets go of a port at work, `strip()` of its scenery. What is kept per port shows in `npm run bench:memory`.
- `rounded()`, `post()`, `round()` and `joined()` in `kit.ts` are fast on purpose: a port opens with tens of thousands of parts.
- `PAINT` and `CRATE` are `steady`: a model in them is sent to the chip again only when it has moved. So whatever value such a paint uses is written at the corners or is `sharedly`, or it lags behind.
- A graphics chip takes eight lists of corners at most, so what differs from one walker to the next (`Troupe`) goes in one.
- A `ClippingGroup` that cuts gives all in it paints of their own, so it is `enabled` only while there is something to cut.
- An ordinary box is ribs and one pale band (`crate.ts`). The user asked for far less detail there. Put none back.

## Layers

0 solid things; `AIR` things with no body; `STAND_IN` the originals of what a `Crowd` draws, which only the pointer sees; `SMALL` small things that throw no shadow and that contact shading skips. Tell a new camera or raycaster which of them it sees.

## Moving

- What moves for the eye goes by the seconds it is given, in `Terminal.show`, `scenery()` in `main.ts` or the `update` of what owns it (`played` if it goes with the game's time). Never a fixed amount for each picture, and nothing new made while it runs. Where many do the same, move them on the graphics chip (`people.ts`).
- People and cats (`folk.ts`) are scenery: nothing waits for them, no vehicle gives way to them, and their chance is `Math.random`.
- `draw()` works out where everything stands once. Shadows and contact shading (`shading.ts`, used by both games) take turns and are kept for `STALE` milliseconds.
- **The camera is the player's.** It slides and zooms and never turns, and nothing may pull it back or widen it by itself. While the panel is open it starts from where the open folder wants it (`UI.look`, `goal`). Both games look through the same `Lens`.

## Opening, and going from port to port

- Waiting belongs behind the loading screen, where each `await loading.next(…)` in `main.ts` is a piece of work, and `rehearse` in `rehearsal.ts` draws one picture with everything in it. What turns up only later in play needs its stand-in there.
- After `prepare` (`ready.ts`) every shader comes late, six at a time, and a model is left out until its paint is there. A picture that is made once and kept (the room light) has to be made in it, before `ahead`.
- Only the port on screen and the last one visited have their scenery up: `World.harbor` is null for the rest. **Nothing the simulation needs may live in the scenery.**
- The first start after a change to the shaders is slower than the rest. Judge speed on the second.
- Sharpness follows the machine (`sharpness.ts`), and there is no setting for it. When the game gets much lighter or heavier give `KEPT` there a new name, or players keep what was judged before.

## Places

- One long block (`BLOCK` in `kit.ts`): the goods yard in the west, the terminal between `TERMINAL_X0` and `TERMINAL_X1`, the town in the east. The land ends at the back in one straight line, `LAND_Z0`. A town's own measures lie `TOWN_BACK` further back than the world's, and saved places (`Thing.at`) are in them.
- Designs in `models/town.ts`, `models/goods.ts` and `src/malaga/` are drawn smaller and enlarged as they are set down (`GROWN`; `SCALE`, `SIGHT_SCALE` and `SIZES` in `city.ts`). No home at Málaga may be wider than 0.62 nor a boat longer than 1.1, which is what the plots hold. Check anything new against a box on a truck.
- At Málaga only the thing looked at gets its full model and the rest a light one (`detail` in `malaga/parts.ts`). Every kind of thing has one file with all its designs in it, listed in `catalog.ts`. Measure with `town=8` after adding one.
- A port gets an art of its own (`src/malaga/art/`) through `artOf`. Ships, cranes, vehicles, boxes and road markings stay the same everywhere.
- The far land grows, shrinks and goes along with the port (`Sky.follow`), each row at its own pace. Only the sky and what hangs in it stay put. The far shore (`shore.ts`) fills the whole-port view to its lower edge.
- Clouds and weather keep to the game's time and race when it does. Fireworks and the lighthouse go only some way with it (`hurry`), or they would flash.
