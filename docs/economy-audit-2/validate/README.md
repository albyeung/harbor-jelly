# Does the simulator play the game the app plays?

- **`chrome.mjs`** plays the built app in Chrome (`app.patch` gives it a fixed seed and more in its `STATS` line; the clock stands still while it loads), **`replay.ts`** plays the same
  jobs (`jobs.json`) in the simulator, and **`diff.mjs`** compares the two (`out.json`, `mine.json`). Of ten cases eight are the same in every figure.
- The two that are not both open a busy two-port save. **The simulator run inside Chrome (`engines.ts`) gives the app's figures to the last one** (1,793 boxes, $213,631), and run in Node
  its own (1,833, $218,256). So it is not the simulator but the engine: Node 24 and Chrome 159 round `sin`, `cos`, `tan`, `exp`, `log`, `atan2` and `cbrt` differently in the last place. `outlook.ts` and `motion.ts`
  work a resting port out with some of them; one box that falls the other way changes what follows. It is as if another seed had been drawn, and favours neither.
- **`buttons.mjs`** presses the app's real buttons for everything the players do: sign and drop a line, more and fewer sailings, all 16 kinds of upgrade in the chain, a yard, goods, the
  town, a ship asking, a rush job, a decision, another harbour. All work (`buttons.json`), and the cards say what `Desk.fit` takes them to say. At `27e1276`, the first audit's commit, the button for signing a line did nothing.
