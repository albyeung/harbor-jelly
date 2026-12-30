const { app, BrowserWindow, ipcMain, powerMonitor, screen } = require('electron')
const fs = require('fs')
const path = require('path')

const STRIP_HEIGHT = Number(process.env.HARBOR_HEIGHT) || 280
// So many seconds without a key or a move of the pointer anywhere on the computer, and nobody is taken to be at it. How often that is asked, in milliseconds.
const AWAY = 300
const ASK = 2000
const shotPath = process.env.HARBOR_SHOT
const query = Object.fromEntries(new URLSearchParams(process.env.HARBOR_QUERY ?? ''))

// Two programs can't keep their saves in one folder at a time, and the new game may be open beside today's.
if (process.env.HARBOR_PLANNER) app.setPath('userData', `${app.getPath('userData')}-planner`)

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

app.whenReady().then(() => {
  const { workArea } = screen.getPrimaryDisplay()
  const win = new BrowserWindow({
    x: workArea.x,
    y: workArea.y + workArea.height - STRIP_HEIGHT,
    width: Number(process.env.HARBOR_WIDTH) || workArea.width,
    height: STRIP_HEIGHT,
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    backgroundColor: '#efe6d6',
    // Left on, so that the page is told when nobody can see it and stops drawing. The port keeps working (`unseen` in main.ts).
    webPreferences: { backgroundThrottling: true, preload: path.join(__dirname, 'preload.cjs') },
  })
  win.setAlwaysOnTop(true, 'floating')
  win.setVisibleOnAllWorkspaces(true)
  // `npm run planner` opens the new game in the same strip. Its planner takes the whole screen above the strip while it is open.
  win.loadFile(path.join(__dirname, `../dist/${process.env.HARBOR_PLANNER ? 'planner' : 'index'}.html`), {
    query,
  })

  ipcMain.on('grow', (_, open) => {
    const { x, y, width, height } = screen.getDisplayMatching(win.getBounds()).workArea, high = open ? height : STRIP_HEIGHT
    win.setBounds({ x, y: y + height - high, width: Number(process.env.HARBOR_WIDTH) || width, height: high })
  })

  // The page draws fewer pictures on a battery and for nobody (`src/pace.ts`). It is told only when something has changed.
  let told = ''
  const tell = () => {
    const power = { battery: powerMonitor.isOnBatteryPower(), away: powerMonitor.getSystemIdleState(AWAY) !== 'active' }
    if (JSON.stringify(power) === told) return
    told = JSON.stringify(power)
    win.webContents.send('power', power)
  }
  win.webContents.on('did-finish-load', () => {
    told = ''
    tell()
  })
  const asking = setInterval(tell, ASK)
  win.on('closed', () => clearInterval(asking))

  // The test switches below count their time from when the loading screen has gone.
  const loaded = new Promise((done) => win.webContents.once('did-finish-load', () => win.webContents.executeJavaScript(
    "new Promise((done) => { const look = () => (document.getElementById('load') ? setTimeout(look, 50) : done()); look() })",
  ).then(done, done)))
  const later = (run, ms) => loaded.then(() => setTimeout(run, ms))

  // Test switches: HARBOR_POINT="x,y" moves a real pointer there after 5 s, HARBOR_CLICK="x,y" then clicks.
  const spot = (value) => {
    const [x, y] = value.split(',').map(Number)
    return { x, y }
  }
  if (process.env.HARBOR_POINT) {
    later(() => win.webContents.sendInputEvent({ type: 'mouseMove', ...spot(process.env.HARBOR_POINT) }), 5000)
  }
  if (process.env.HARBOR_CLICK) {
    const at = { ...spot(process.env.HARBOR_CLICK), button: 'left', clickCount: 1 }
    later(() => {
      win.webContents.sendInputEvent({ type: 'mouseMove', ...at })
      win.webContents.sendInputEvent({ type: 'mouseDown', ...at })
      win.webContents.sendInputEvent({ type: 'mouseUp', ...at })
    }, 5300)
  }

  // HARBOR_DRAG="x1,y1,x2,y2" presses at the first point, drags to the second and lets go.
  if (process.env.HARBOR_DRAG) {
    const [x1, y1, x2, y2] = process.env.HARBOR_DRAG.split(',').map(Number)
    later(() => {
      const send = (event) => win.webContents.sendInputEvent(event)
      send({ type: 'mouseMove', x: x1, y: y1 })
      send({ type: 'mouseDown', x: x1, y: y1, button: 'left', clickCount: 1 })
      for (let i = 1; i <= 10; i++) {
        send({
          type: 'mouseMove', x: x1 + ((x2 - x1) * i) / 10, y: y1 + ((y2 - y1) * i) / 10,
          movementX: (x2 - x1) / 10, movementY: (y2 - y1) / 10, button: 'left', modifiers: ['leftButtonDown'],
        })
      }
      send({ type: 'mouseUp', x: x2, y: y2, button: 'left', clickCount: 1 })
    }, 5300)
  }

  if (shotPath) {
    win.webContents.on('console-message', (e) => console.log('[renderer]', e.message))
    later(async () => {
      const image = await win.webContents.capturePage()
      fs.writeFileSync(shotPath, image.toPNG())
      app.quit()
    }, Number(process.env.HARBOR_SHOT_AT ?? 7000))
  }
})

app.on('window-all-closed', () => app.quit())
