// What the page may know of the computer it runs on: whether that is on its battery, and whether anybody is at it (`electron/main.cjs` finds out). It asks when
// it wants to know (`src/pace.ts`), and in a browser there is nobody to ask.
const { contextBridge, ipcRenderer } = require('electron')

let power = { battery: false, away: false }
ipcRenderer.on('power', (_, now) => { power = now })
// The planner needs the screen, and gives it back (`planner.html`).
contextBridge.exposeInMainWorld('desk', { power: () => power, grow: (open) => ipcRenderer.send('grow', open) })
