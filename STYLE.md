# Harbor Jelly style guide

The look is a soft, toy-like diorama: a cut block of harbour on warm paper, lit like a product photo. Colours and measures live in `src/style.ts`; this is the thinking behind them.
How models are built so that they stay cheap is in `.claude/rules/drawing.md`, how the panel is built in `.claude/rules/interface.md`.

## Principles

1. **Soft, never sharp.** Every solid has rounded or bevelled edges. Only the big ground slabs (`slab()`) are sharp, because they are the cut faces of the block.
2. **Matte clay, not metal.** Flat, rough paint; no noise, metalness always 0. Detail comes from shape and blocks of colour. Textures are the exception: names on ships, the numbers of the berths, and the light net on Málaga's sea floor.
3. **Candy on paper.** Saturated props on a warm paper backdrop and warm neutrals, so that the colourful things are the things that matter: boxes, ships, cranes.
4. **A cut diorama.** The world is a block sliced flat at its sides, and the cut faces show what is inside: bands of soil, the jelly sea.
5. **Readable at strip size.** The strip is about 280 px tall. What the player must read is at least some 12 px on screen; decoration can be smaller.

## Colour

- Use only the named tokens of `C`. If a colour is missing, add a named token first.
- The backdrop is one sweep of paper. Its colours through the day are the `MOODS`, and the hours between are blended. Every mood is a soft pair of tints that sits behind the candy colours, never beside them:
  peach and periwinkle at dawn, apricot and lilac in the evening, dusty indigo at night. Night is never black.
- **Signal colours** (`signalRed`, `signalBlue`, `signalYellow`) are for machinery and what moves or matters. A crane's colour says whose it is: `signalYellow` for a yard's own gear, all three for quay cranes.
- **Neutrals** carry land and structures. Whites are warm and darks blue-grey, never pure white or black on a solid.
- **Boxes** take their colours from `LIVERIES` and nowhere else. The first `PLAIN` are for ordinary boxes. `steel` (cars), `mint` (medicine), `signalYellow` (electronics) and `rubber` (luxury goods) are kept for the better goods, whose buildings wear them too, and the last eight for the market's.
- **Houses** are Nordic (`faluRed`, `ochre`, `white`, `paleBlue`, `mint`, `pink` under `roofTile`, `roofTerracotta` or `slate`) unless the port's look says otherwise (`LOOKS` in `src/harbor.ts`).
- **Hulls** are deep above the waterline (`navy`, `tealDeep`, `maroon`, `iron`, and what `HULL_PAINTS` offers for the player's own) and `antifoul` below, with a white boot-top between, a `deck` red deck, and one accent on the funnel
  band and the stripe under the deck. Warships are `slate` and `steel` with no accent.
- **Lamps** (`lampWarm` and its kin) are small bulbs (`bulb()`), never large surfaces. Red marks the top of something tall, amber something that moves. `lampIce` is kept for the machines of tomorrow.

## Shape

- Boxes are `rbox()`, details a few pixels across (windows, doors, stripes) `chip()`, struts `bar()`, gables and roofs `prism()`, round things `cyl()` and `ball()` with smooth shading. Rocks are subdivided dodecahedra, squashed and turned at random.
- Proportions are chunky and a little exaggerated: thick crane legs, fat hulls, big lamps. No thin wires but cables.
- **Everything is to one scale.** A unit is about 32 m: a container is 0.18 × 0.08 × 0.08 (`BOX`), a storey about 0.1, a car 0.135 long, a person 0.065. A cathedral is many houses big, a kiosk is not.
- Triangles are for edges the player can see. Something two pixels across needs eight faces, not a hundred.

## Models

- **Detail has to mean something.** A window band is a deck, a funnel band the line's colour, a red lamp a high point. No greebles.
- **Variety comes from real differences.** A ship's design follows from its name (`rigFor`), a quay crane's generation from its berth, the model of a yard crane or tractor from its speed level.
- **State is shown by the model.** A quay crane lifts its boom while its berth is empty. Funnels smoke only while a ship manoeuvres. The dredger's hopper fills as it works. A berth with rules of its own flies a signal mast: a pennant in
  the hull colour of each line kept for it, a gold burgee for first call on tractors. Up to three tugs lie at the service quay for those the port owns.
- **Every step up shows,** on cranes as on ships. The first quay crane already has ladders, walkways and striped feet, and each tier of its drives adds gear (`fitOut`).
- **Ships grow up as they grow bigger** (`AGES`). A coaster is an old tramp: rust, a wooden house, a tall funnel, derricks, tyres along her side. A feeder is a freighter of the fifties. The middle sizes are the ships of today. The three
  biggest are of tomorrow: white shells, ribbons of glass, domes, sails and lines of light.
- **The machines of tomorrow** are what the last levels of speed bring: `white` shells with soft ends, slim or splayed legs, one band of the machine's own colour, nobody aboard, a row of `lampIce`. They stay toys.
- **An ordinary box is painted, not modelled:** a few ribs, and one pale band round the better goods. The user asked for no more; there are hundreds of them.
- Goods from the market each have a shape of their own (`models/wares.ts`): crates of peaches, sacks of coffee, a block of marble. Each fills exactly the room of a box and is one mesh of plain paint.
- **People are little wooden dolls:** a round head with hair, a shirt, trousers or a skirt, plain clothes, skin from the four `skin` tokens. Two eyes and a nose, no more of a face.
- **Trees have a trunk, boughs and clumps of leaves in three greens,** darker below. A few bear fruit or blossom, and no two are quite alike.
- The working gear is plainer than the sights of the town, which are the finest things here.
- **Keep the skyline low at the back.** Whatever is taller than about 0.3 on the back row is hidden by the status chips, so tall landmarks go at the front. A tower on the terrace may lose its tip behind the chips, never the part it is known by.

## Ports and far land

- The town is a waterfront street round a market square, an upper row on a terrace, a jetty of small boats and a mole. Every look shares the layout; the palette, roofs, trees and landmarks change. The working gear is the same everywhere.
- **A famous harbour is told by its skyline** (`models/landmarks.ts`): two or three things nobody could take for anywhere else, built as toys, one of them moving if it can. Write no words on anything but the sign on the hill at Los Angeles.
- **A port with an art of its own** (`src/malaga/art/`) is painted in the character of its city wherever nothing works: the water and what lives in it, the quay wall, the paving, the harbour's buildings, the sun, the moon, the colours of the day. Málaga is the living
  bay (`BAY`) under the August fair (`FERIA`: a flamenco dress for each berth, magenta sundowns, violet nights with fireworks). Take shapes and colours from the real city and draw them afresh; never copy a known work.
  Such a day may be stronger in colour than the common one, but the boxes must still stand out against it.
- **Far land and sky are toys too** (`horizon.ts`, `models/heavens.ts`): hills darker at the foot, little rounded houses, puffed clouds, a jelly sun and a chalk moon, all solid and lit like the port, never flat cut-outs. Far things are paler
  and simpler than near ones, with white only for snow, and fade in mist and under cloud.
- **A range of hills is one piece,** with one crest and one colour from end to end. Only how far off it is tells one from the next: never colour hill by hill.

## Light

- One warm sun and a soft sky, both from the mood of the hour. The sun comes up over the town, passes behind the viewer and goes down over the sea, so shadows swing through the day: long and to the side in the morning and evening, short
  only for an hour and a half before and after noon (`SLANT` in `src/sky.ts`). At night the moon lights the port, cooler and dimmer but still easy to read.
- **Dawn and dusk take their time.** The sun one sees comes out from behind the hills and sinks behind them at every zoom, never out of open sky, and the colours of dawn stay until it is well up.
- **The sun glows from within,** like a lamp made of jelly: white-hot at the heart, its light laid in front so that it runs over its own edges and the clouds and hills near it. No rays and no bright patch behind it; the user chose this in place of a glow
  behind. The moon has only a quiet halo.
- **After dark** the lamps come up and windows light in two lots (`pane()`). Each lamp has a soft halo of its own colour, tall ones throw a pool of light, ships' lamps streak the water, the lighthouse sweeps its beam (`gleam.ts`). The lamp stays small; only the
  air round it glows. Turn it down before it hides what it stands on.
- **Weather is gentle:** puffy clouds, a greyer sky and softer shadows, thin rain that rings the water, low mist. Nothing flashes: a firework climbs, opens, droops and fades over some five seconds, always as a whole.
- **Shadows are soft.** Under a clear sky by day sun and shade part (`LIGHT.clearSun`, `LIGHT.clearShade`); a closed sky or mist takes nearly all of it.
- **Contact shading** darkens the crevices where surfaces meet and dims only the sky's light. It should be missed when off, not noticed when on.
- **The sea is the one glossy, see-through material,** darker the deeper it has been dredged and next to clear over the beach. Keep it shallow and secondary to the land. Nothing hangs in the air over it: whatever is strung up has posts.
- How rough a surface is comes from `FINISH`. Tone mapping is neutral, so that the candy colours are not washed out.
- The camera is near-orthographic (12° field of view), from the front and about 24° above horizontal. The close view shows some 15 units of quay and is the scale everything is designed for; the whole-port view is for finding your way.
- A machine that cannot keep up is given fewer pixels by itself (`src/sharpness.ts`): look at a new thing at `sharp=.65` too.

## Interface

The interface is part of the toy: enamel pieces and painted tokens, not app chrome. Light theme only. This is today's game; what the planner does otherwise is further down.

**Words and pieces**

- **Typeface:** M PLUS Rounded 1c (bundled), 500 for running text, 700 for captions, 800 for names and buttons, 900 for numbers and the title. Sentence case; capitals only on a ship's side plate. Names on real hulls are heavy sans-serif capitals in `C.white`.
- **Plates** (chips, tabs, panel, cards) are opaque `enamel` or `tile` with a 1.5 px ink outline at 13% and a soft shadow, corners 10 to 16 px. No frosted glass.
- **Buttons are the only pieces with a lip:** a darker edge of 3 px under the face, and they sink when pressed. Gold spends money or commits. Red destroys. A flat grey well cannot be pressed yet.
- **Choices** (`.pick`) are flat pills: tile when off, ink with white letters when on.
- **Icons** are small pictures from the same blocks and tokens as the world. No line icons.

**What a colour means**

- **Links of the chain,** on a card's level marks: Berth `signalBlue`, Cranes `signalRed`, Yard `amber`, Gate `green`. Not links: the town `berry`, the goods yard `violet`, other yards `navy`.
- **Dots lead the player** and are the only marks on tabs and folders: red on the folder that would mend the slowest link, yellow where there is something new, until it has been opened.
- **Blueprint blue** is what is being pointed at or chosen, and in the world whatever is not built yet. Use it for nothing else.
- **A rush job is `orange`:** the rim of its card and chip, and the stopwatch. The ship flies three signal flags at the bow, and no other ship does.
- **A permit is a red council seal** wherever it appears. One the player lacks turns red.

**Money**

- The cash counter writes it out, `$1,234`, with the coin beside it. On a button there may be room only for `$12K` or `$1.2M`. A price the player cannot afford yet fills like a gauge as they save up.
- **Earning and spending are shown, not just counted.** The amount floats up where it was earned and coins fly to the counter, which rolls to the new balance. Spending sends coins from the counter to the button pressed.
- **A big bonus is celebrated.** From `WINDFALL` up it is written in gold, runs up from nothing and sends a shower of fat coins. No other amount is ever written in gold.

**Where things are**

- **Five tabs and one panel.** The tabs stand down the left edge and are all there is while the port runs itself. A tab opens the panel beside them, 300 px wide, sorted into folders of a few cards, three to a view. Nothing lies along the bottom of the strip.
- **The picture is the card:** what it is as a picture 48 px across, its name in one line, its level as marks (a count past eight), its price as the button. One that waits on something else has a lock for a price, and the line says in red what for. No sentence is ever printed on a card.
- **One line of words** under a folder's name, two rows of 12 px at most, some 90 letters: what the card under the pointer does, or else the port's advice if this folder holds the answer, or else how things stand. What needs more stands in a dark note beside the
  panel, never over the cards. There are no info buttons.
- **A row that goes on says so:** it fades at that edge under a dark arrow with the number of cards still to come.
- **Quiet corners.** Only the cash and the name of the port are always on show. Any other chip comes out with the tab it belongs to, or when it means trouble. Three round buttons stand at the bottom right (nearer, further, settings) and nothing else goes there.
- **A ship is her side plate,** as long as her class, with what she carries as a small picture beside it.

**Movement**

- **Motion** only answers an action or a real event: a payment, a ship leaving, a purchase.
- **Pointing at the world** shows a thing's name beside the pointer and outlines it. A click opens the folder it belongs to.
- **The camera goes with the folder,** in about half a second, framed in the part of the strip that the panel leaves clear, and can be dragged on from there.
- **While the game is got ready** a ship stands on plain paper and takes on boxes. She is as full as the work is done, never by the clock, and one line under her says what is being done.
- Changing port is a sheet of paper sliding across the view.

## The planner

The new game's page (`src/planner/`) has the whole screen. It is made of the same pieces as the panel: enamel plates, tiles on them, buttons with a lip, chips and tabs.

- **One screen.** News on top, ships on the left, points on the right, the total at the foot. Below it the port goes on, so that a change is seen to happen.
- **The sky behind it is the port's own,** so the page goes from morning to night with it (`Sky.air`). So no word stands on the bare page: everything is on a plate.
- **The picture is the card** here too: every ship, good and part is a portrait of its own model in the port (`src/planner/pictures.webp`), and what a part is not needed for is greyed.
- **Numbers are 900, names 800, the rest 500.** Up and better is `green`, down and worse is `signalRed`, both darkened towards `ink` to be read on paper, and always with a word, a sign or an arrow. Nothing else is coloured to mean something.
- **A bar is blue** (`signalBlue`) for how full a part is, and red once it has cost something. Its boxes are the points.
- **Gold spends**, as everywhere. There is one gold button on a page. The dark one starts the plan, and is there only while there is something to start.
- **What has not been started looks it:** a point put in is a dashed box, one taken out is faint, and "was 20" or "new" stands by the ships.
- **The small i** says that there is a note. A note is dark, stands beside what it is about and never over what is being compared.
- **Words.** What happened and why, in the shortest plain words: "25 ships turned away: too few tugs". No sentence that a player would have to work out.

## Prompt for new content in this style

> Match the Harbor Jelly style. Soft toy-like diorama on a warm paper background. Every solid has rounded or bevelled edges and smooth shading; no sharp corners, no textures, no metal. Flat matte paint in saturated candy colours for
> the important objects, warm neutrals for land and structures, warm whites and blue-grey darks instead of pure white or black. Chunky, slightly exaggerated proportions. One warm sun from above and in front, with soft filtered
> shadows. Build it in TypeScript with Three.js using the helpers in `src/kit.ts` (`rbox`, `chip`, `cyl`, `ball`, `bar`, `prism`, `hull`, `mat`), then `fuse()`, and only the colour tokens in `src/style.ts`. Size it relative to a container of 0.18 × 0.08 × 0.08.
