// Presses the real buttons of the built app for everything the made-up players do, and holds the game to it.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
const dir = path.dirname(new URL(import.meta.url).pathname), dist = path.join(dir, '../dist')
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const server = http.createServer((q, a) => { const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (!f.startsWith(dist) || !fs.existsSync(f)) return a.writeHead(404), a.end(); a.setHeader('content-type', type[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(a) }).listen(48513, '127.0.0.1')
const child = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=48514', `--user-data-dir=${dir}/chrome-b`, '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--window-size=1200,500', '--mute-audio', 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
setTimeout(() => { console.log('gave up'); child.kill(); process.exit(1) }, 85000)
async function inPage() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const { game, events, terminal } = window.audit
  const port = () => game.port, $ = (s) => document.querySelector(s)
  const results = (window.R = [])
  const go = async (tab, folder) => {
    const t = $(`[data-do="tab"][data-arg="${tab}"]`), side = $('#side')
    if (!folder || !$(`[data-do="folder"][data-arg="${folder}"]`)?.offsetParent) { t?.click(); await wait(250) }
    if (folder && !$(`[data-do="folder"][data-arg="${folder}"]`)?.offsetParent) { t?.click(); await wait(250) }
    $(`[data-do="folder"][data-arg="${folder}"]`)?.click(); await wait(350)
  }
  const press = async (name, selector, measure) => {
    const all = [...document.querySelectorAll(selector)], button = all.find((b) => b.offsetParent) ?? all[0]
    if (!button) return results.push([name, 'NO BUTTON'])
    const before = measure(); button.click(); await wait(120)
    const after = measure()
    results.push([name, JSON.stringify(before) !== JSON.stringify(after) ? 'works' : 'NOTHING HAPPENED', button.offsetParent ? 'shown' : 'not shown', before, after])
  }
  const level = (id) => () => port().levels[id]
  const lines = () => [...port().contracts]
  await go('ships', 'lines'); await wait(3500)
  // What each line's card says, against what the made-up players take it to say.
  for (const c of port().def.contracts) {
    if (!port().canSign(c.id)) continue
    const { more, onTime } = terminal().prospect(c), card = $(`[data-do="deal"][data-arg="${c.id}"]`)?.closest('.deal')
    results.push([`card of ${c.id}`, card?.dataset.fit === (more <= 0 ? 'over' : onTime < 0.7 ? 'tight' : 'fine') ? 'works' : 'DIFFERS', card?.dataset.fit, (card?.dataset.tip ?? '').match(/About[^<]*|Too much[^<]*/)?.[0]])
  }
  results.push(['advice in words', document.body.innerText.includes(terminal().hint()) || [...document.querySelectorAll('.hot,.mark,[data-mark]')].length ? 'works' : 'NOT FOUND', terminal().hint()])
  const free = port().def.contracts.find((c) => port().canSign(c.id)).id
  await press(`sign ${free}`, `[data-do="deal"][data-arg="${free}"]`, lines)
  await press('fewer sailings', `[data-deal="${free}"] [data-do="sail"][data-arg="-1"]`, () => ({ ...port().sailings }))
  await press('more sailings', `[data-deal="${free}"] [data-do="sail"][data-arg="1"]`, () => ({ ...port().sailings }))
  await press(`drop ${free}`, `[data-do="deal"][data-arg="${free}"]`, lines)
  for (const [folder, ids] of [['cranes', ['crane', 'craneSpeed']], ['tractors', ['carrier', 'carrierSpeed', 'dispatch', 'trailer']], ['yard', ['yardBlock', 'stackHeight', 'yardCrane', 'yardSpreader']], ['cranes', ['spreader']], ['gate', ['gate', 'truckSpeed', 'truckLoad']], ['berths', ['berth', 'tug', 'dredge']]]) {
    await go('build', folder)
    for (const id of ids) await press(`buy ${id}`, `.card[data-up="${id}"] [data-do="buy"]`, level(id))
  }
  await go('build', 'docks'); await press('found a shipyard', '.card[data-found="shipyard"] [data-do="found"]', () => [...port().yards])
  await go('goods', 'goods'); await press('buy cars', '.card[data-up="cars"] [data-do="buy"]', level('cars'))
  await go('town', 'town'); await press('buy homes', '.card[data-up="homes"] [data-do="buy"]', level('homes'))
  port().due.ask = game.time
  await go('ships', 'asking'); await wait(500); await press('let a ship in', '[data-do="accept"]', () => terminal().requests.length)
  terminal().summonUrgent(); await go('ships', 'rush'); await wait(500); await press('take a rush job', '[data-do="stake"]', () => !!port().urgent)
  game.deciding.next = game.time; port().urgent = null
  for (let k = 0; k < 40 && !events.current; k++) { events.update(); await wait(100) }
  await wait(900)
  await press('answer a decision', '[data-do="choice"][data-arg="1"], [data-do="choice"]', () => !!events.current)
  game.company = 1e9; await go('port', 'harbours'); await press('buy a harbour', '[data-do="expand"]:not([data-arg="0"])', () => game.owned.length)
  return results
}
try {
  for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:48514/json/version'); break } catch { await wait(300) } }
  const t = await (await fetch('http://127.0.0.1:48514/json/new?about:blank', { method: 'PUT' })).json()
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
  let id = 0; const pend = {}
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) pend[m.id]?.(m.result); if (m.method === 'Runtime.exceptionThrown') console.log('ERR', m.params.exceptionDetails.exception?.description?.slice(0, 200)) }
  const call = (method, params = {}) => new Promise((r) => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
  await call('Runtime.enable'); await call('Page.enable')
  await call('Page.navigate', { url: 'http://127.0.0.1:48513/?seed=11&fresh=1&ff=600&money=500000000&permits=300&pictures=2' })
  for (let i = 0; i < 100; i++) { const { result } = await call('Runtime.evaluate', { expression: '!!window.audit && !document.querySelector("#loading")?.offsetParent' }); if (result?.value) break; await wait(300) }
  await wait(2500)
  void call('Runtime.evaluate', { expression: `(${inPage})().then(() => (window.over = 1), (e) => (window.over = String(e)))` })
  let result
  for (let i = 0; i < 45; i++) { await wait(1000); const { result: over } = await call('Runtime.evaluate', { expression: 'window.over ?? 0' }); if (over?.value) { if (over.value !== 1) console.log(over.value); break } }
  ;({ result } = await call('Runtime.evaluate', { expression: 'window.R', returnByValue: true }))
  for (const [name, how, ...rest] of result?.value ?? []) console.log(name.padEnd(22), how.padEnd(18), rest.map((x) => JSON.stringify(x)).join(' ').slice(0, 150))
  fs.writeFileSync(dir + '/buttons.json', JSON.stringify(result?.value, null, 1))
} finally { child.kill(); server.close(); process.exit() }
