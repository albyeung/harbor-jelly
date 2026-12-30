// Saves the sheets of pictures that `src/malaga/portraits.ts` and `src/planner/portraits.ts` take. See `npm run portraits`. With a name after it, only that one: `town` or `planner`.
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const SHEETS = { town: ['portraits.html', 'src/malaga/portraits.webp'], planner: ['pictures.html', 'src/planner/pictures.webp'] }
app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'portraits-')))
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 600, height: 400, show: false, webPreferences: { backgroundThrottling: false } })
  let broken = ''
  win.webContents.on('console-message', (e) => { if (e.level === 'error') broken = e.message })
  const wanted = Object.keys(SHEETS).filter((name) => process.argv.includes(name))
  for (const name of wanted.length ? wanted : Object.keys(SHEETS)) {
    const [page, to] = SHEETS[name]
    await win.loadFile(path.join(root, 'dist-portraits', page))
    let url = null
    for (let i = 0; i < 300 && !url && !broken; i++) {
      await new Promise((done) => setTimeout(done, 200))
      url = await win.webContents.executeJavaScript('window.sheet ?? null')
    }
    if (!url) {
      console.error(broken || `No sheet of the ${name} after a minute`)
      return app.exit(1)
    }
    fs.writeFileSync(path.join(root, to), Buffer.from(url.split(',')[1], 'base64'))
  }
  app.exit(0)
})
