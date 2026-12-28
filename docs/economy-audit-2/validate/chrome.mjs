import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
const dir = path.dirname(new URL(import.meta.url).pathname), dist = path.join(dir, '../dist')
const jobs = JSON.parse(fs.readFileSync(dir + '/' + (process.argv[2] ?? 'jobs.json')))
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const server = http.createServer((q, a) => { const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (q.url === '/blank') return a.setHeader('content-type', 'text/html'), a.end('x'); if (!f.startsWith(dist) || !fs.existsSync(f)) return a.writeHead(404), a.end(); a.setHeader('content-type', type[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(a) }).listen(48213, '127.0.0.1')
const child = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=48214', `--user-data-dir=${dir}/chrome`, '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--window-size=900,280', '--mute-audio', 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const out = {}
try {
  for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:48214/json/version'); break } catch { await wait(500) } }
  for (const job of jobs) {
    const t = await (await fetch('http://127.0.0.1:48214/json/new?http://127.0.0.1:48213/blank', { method: 'PUT' })).json()
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
    let id = 0; const pend = {}; let done
    const said = new Promise((r) => (done = r))
    ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) return pend[m.id]?.(m.result); if (m.method === 'Runtime.consoleAPICalled') { const s = String(m.params.args[0]?.value ?? ''); if (s.startsWith('STATS ')) done(JSON.parse(s.slice(6))) } if (m.method === 'Runtime.exceptionThrown') console.log('ERR', job.name, m.params.exceptionDetails.exception?.description?.slice(0, 200)) }
    const call = (method, params = {}) => new Promise((r) => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
    await call('Runtime.enable'); await call('Page.enable'); await wait(300); const AT = 1.8e12; await call('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${AT}` })
    if (job.save) await call('Runtime.evaluate', { expression: `localStorage.setItem('harbor-jelly-save-v2', JSON.stringify({...${job.save}, savedAt: ${AT - job.away * 1000}}))` })
    const began = Date.now()
    await call('Page.navigate', { url: 'http://127.0.0.1:48213/?' + new URLSearchParams(job.query) })
    out[job.name] = await Promise.race([said, wait(200000)])
    console.log(job.name, out[job.name] ? 'answered' : 'no answer', Math.round((Date.now() - began) / 1000), 's')
    fs.writeFileSync(dir + '/out.json', JSON.stringify(out)); ws.close(); await fetch('http://127.0.0.1:48214/json/close/' + t.id)
  }
} finally { child.kill(); server.close(); process.exit() }
