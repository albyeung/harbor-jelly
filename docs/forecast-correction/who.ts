// Who holds the place under a quay crane that waits to have a tractor sent, and how often its next job is where the last one was.
import { port as made } from './ports'
import { Terminal } from './game/src/sim/terminal'
declare const process: { argv: string[] }
const [, , n, stage, at, buy, seed, warm, count] = process.argv
const game = made({ n: +n, stage: stage as never, at: at === '-' ? '' : at, buy: buy === '-' ? '' : buy }, +seed)!
const t = new Terminal(game, game.port, { height: () => 0, disturb: () => {}, level: 0, calm: true } as never) as any; t.hasty = true
const S: Record<string, number> = {}; const add = (k: string, x: number) => { S[k] = (S[k] ?? 0) + x }; const st: any[] = []; const DT = 1 / 30, P = 0.19
for (let k = 0; k < (+warm + +count) * 1800; k++) { game.tick(DT); t.update(DT); if (k < +warm * 1800) continue
  t.cranes.forEach((c: any, i: number) => { const s = (st[i] ??= {}); if (!c.task || c.task.kind !== 'unload') { s.task = null; return }
    if (c.task !== s.task) { add('jobs', 1); add(s.x === undefined ? 'x' : Math.abs(s.x - c.task.x) < P ? 'same place' : 'elsewhere', 1); s.same = s.x !== undefined && Math.abs(s.x - c.task.x) < P; s.x = c.task.x; s.task = c.task }
    if (c.task.carrier) return
    const mine = t.idleCarrier(c.task.x); if (!mine) { add('secs no tractor', DT); return }
    for (const [v, spots] of t.claims) if (v !== mine && spots.some((p: any) => p.place === 'quay' && Math.abs(p.x - c.task.x) < P - 1e-6)) { const there = Math.abs(v.z - 0) < 9 && Math.abs(v.x - c.task.x) < P && v.state !== 'toStack' && v.state !== 'handling'; add(`secs held by one ${v.state}${there ? '' : ', gone from there'}${s.same ? ' (same place again)' : ' (elsewhere)'}`, DT); return }
    add('secs other', DT) }) }
console.log(n, buy, Object.entries(S).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${k.startsWith('secs') ? (x / S.jobs).toFixed(2) + ' a job' : x}`).join(' | '))
