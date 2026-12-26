// What the game costs in its own window: `npm run bench:app`, or `electron bench/app.cjs <scenario>…` on a build that is there already.
// One window at a time, some twenty seconds each, on a throwaway save. Read the numbers against others from the same machine and the same
// minute: a processor that is hot or busy elsewhere gives other ones. The first scenario opens cold, with every shader still to be
// made; those after it find them ready. `BENCH_DIST` measures a build that is somewhere else, `BENCH_GPU=low` the weaker graphics chip.
const { app, BrowserWindow } = require('electron')
const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const FULL = { port: 'malaga', levels: 'max', town: '8', goods: '8' }
const DAY = { hour: '13', weather: 'fair' }
const SCENARIOS = {
  young: { ...DAY, port: 'sound' },
  finished: { ...DAY, ...FULL },
  // The hardest picture: everything there is, from the far shore to the hills, by lamplight.
  whole: { ...FULL, hour: '21', weather: 'fair', wide: '' },
  close: { ...DAY, ...FULL, zoom: '3', x: '7' },
  ports: { ...DAY, ...FULL, ports: '2' },
  // Not to be seen by anyone: no pictures, and the port works on.
  hidden: { ...DAY, ...FULL },
  // Going round the ports, over and over: what is left behind each time?
  switching: { ...DAY, ...FULL, ports: '2' },
}
const SETTLE = 7000
const WATCH = 8
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
// Processor time of a process so far, in seconds. `ps` writes [hours:]minutes:seconds.
const used = (pids) => execFileSync('ps', ['-o', 'time=', '-p', pids.join(',')]).toString().trim().split('\n')
  .reduce((sum, line) => sum + line.trim().split(':').map(Number).reduce((a, b) => a * 60 + b), 0)

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'harbor-bench-')))
app.on('window-all-closed', () => {})
if (process.env.BENCH_GPU !== 'low') app.commandLine.appendSwitch('force_high_performance_gpu')

async function measure(name) {
  const win = new BrowserWindow({ width: 1800, height: 280, frame: false, show: false, webPreferences: { backgroundThrottling: false } })
  const run = (code) => win.webContents.executeJavaScript(code)
  let perf = {}
  win.webContents.on('console-message', ({ level, message }) => {
    if (message.startsWith('PERF ')) perf = JSON.parse(message.slice(5))
    if (level === 'error') console.log(`  error: ${message.slice(0, 200)}`)
  })
  const query = { fresh: '1', sharp: '1', perf: name === 'switching' ? '9999' : String(SETTLE / 1000), perfs: String(WATCH), ...SCENARIOS[name] }
  const began = Date.now()
  await win.loadFile(path.join(process.env.BENCH_DIST ?? path.join(__dirname, '../dist'), 'index.html'), { query })
  while (await run("!!document.getElementById('load')")) await wait(50)
  const opened = (Date.now() - began) / 1000
  const pids = app.getAppMetrics().filter(({ type }) => type === 'GPU' || type === 'Tab').map(({ pid }) => pid)
  const memory = () => Math.round(app.getAppMetrics().filter(({ pid }) => pids.includes(pid)).reduce((sum, { memory: m }) => sum + m.workingSetSize, 0) / 1024)
  const line = { opened }
  if (name === 'switching') {
    const held = () => run('(() => { const m = harbor.renderer.info.memory; return [m.geometries, m.textures, m.renderTargets, harbor.worlds.length, document.querySelectorAll("*").length] })()')
    const times = []
    for (let k = 0; k < 24; k++) {
      times.push(await run(`new Promise((done) => {
        const { game, hooks } = harbor.ui, t = performance.now(), to = (game.active + 1) % 4
        harbor.travel(to)
        const look = () => (game.active === to && !harbor.travelling() ? done(performance.now() - t) : setTimeout(look, 20))
        look()
      })`))
      if (k === 11) line.after12 = [...await held(), memory()]
    }
    line.after24 = [...await held(), memory()]
    times.sort((a, b) => a - b)
    Object.assign(line, { switch50: Math.round(times[12]), switch95: Math.round(times[22]), what: 'geometries, textures, targets, worlds, elements, MB' })
  } else {
    await wait(SETTLE)
    // The page is told that nobody sees it, as when another program covers it.
    if (name === 'hidden') await run("Object.defineProperty(document, 'hidden', { get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
    const at = [used(pids), Date.now(), await run('harbor.ui.game.time')]
    await wait(WATCH * 1000)
    const seconds = (Date.now() - at[1]) / 1000
    line.core = Math.round(((used(pids) - at[0]) / seconds) * 1000) / 10
    // How much of the time that went by the game has played. Anything but 1 is a fault, whatever the machine.
    line.kept = Math.round(((await run('harbor.ui.game.time') - at[2]) / seconds) * 100) / 100
    line.MB = memory()
    if (name !== 'hidden') await wait(1500)
    const { fps, gap50, gap95, gap99, play, scene, ui, draw, gpu, gpu95, calls, mtri } = perf
    Object.assign(line, { fps, gap50, gap95, gap99, play, scene, ui, draw, gpu, gpu95, calls, mtri })
  }
  console.log(`${name.padEnd(10)} ${JSON.stringify(line)}`)
  win.destroy()
}

app.whenReady().then(async () => {
  // `name=value` is a dev switch for all of them, as `pictures=20`.
  for (const [key, value] of process.argv.filter((one) => /^\w+=/.test(one)).map((one) => one.split('='))) for (const one of Object.values(SCENARIOS)) one[key] = value
  const asked = process.argv.slice(2).filter((one) => one in SCENARIOS)
  for (const name of asked.length ? asked : ['young', 'finished', 'hidden']) await measure(name)
  app.exit(0)
})
