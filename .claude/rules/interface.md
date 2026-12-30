---
paths:
  - "src/ui.ts"
  - "src/ui.css"
  - "src/city.ts"
  - "src/icons.ts"
  - "src/fx.ts"
---

# The interface

How it looks, what each colour means and what may stand where: the Interface section of `STYLE.md`. Read it before changing anything visible.

- **Never rebuild a live button.** Markup is built once, then text and classes are patched in `refresh()`: a click is lost if its element is replaced between press and release. Every `data-do` has one case of its own.
- The panel works nothing out and holds no price or condition. It asks `Port`, `Game` or `Terminal`.
- Everything about the port is done in one panel at the left (`#side`), opened by five tabs and sorted into folders (`FOLDERS`). A new upgrade needs a folder to be sold in. At a port with a town of its own, the Town tab opens `#city` (`src/city.ts`) in its place.
- Everything about the program and not the port (sound, quiet mode, god mode, speed, starting over, quitting) goes in the settings menu (`#menu`) in the corner, never in a tab.
- Clicking something in the port opens its folder at that place: `Terminal.pick` finds it, `UI.pick` says where it leads. A berth has folders of its own; in a tab's own folders the port chooses the place.
- **Put no running text on a card.** What it does is said by `describe()` in the one line at the top, some 90 letters at most. Longer words go in `data-tip` and are shown beside the panel (`#note`). Chips say with `data-with` which tab brings them out.
- `UI.advice` finds the folder that holds the answer to the port's advice. When it is in no link of the chain, `Diagnosis.act` says whether it lies in the lines or in waiting.
- A new kind of row of cards has to be found by the `row` getter, or it does not say that it goes on past the panel (`rowEnds`).
- What flies over the picture is `Fx`: painted once and only moved (`transform`, `opacity`), by `Fx.frame`. Cash changes eight times a second (`COUNTER`), for each change has its whole row painted again.
- The town's page is redrawn only when something in it has changed. What stands there can be moved (`City.grab`, `drag`, `drop`); a thing without `Thing.at` stands on its own plot, and something new always gets its own plot (`tidy`).
