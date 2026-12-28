// From ports that have collapsed: what gets them out? Except in the last two arms nobody plays on, so each figure is what that one step does by itself.
import fs from 'fs'
import { trial } from './test/playtest/trial'
const [runs, out, seeds] = process.argv.slice(2); const plans: any[] = [], about: any[] = []
for (const l of fs.readFileSync(runs, 'utf8').trim().split('\n')) {
  const r = JSON.parse(l)
  for (const [t, save] of Object.entries(r.saves) as [string, string][]) {
    const p = (Object.values(JSON.parse(save).ports) as any[]).find((p) => p.owned)
    const trust = p.reliability, lines = p.contracts
    const it: any = { who: r.plan.player, seed: r.plan.seed, t: +t, trust, lines, money: p.money, permits: p.permits, levels: p.levels, cannot: [] }; about.push(it)
    if (trust >= 40 || lines.length < 2) continue
    const buy = (...ids: string[]) => ids.map((id) => ({ buy: id }))
    const arms: Record<string, any> = { nothing: [], 'good standing back': [{ trust: 80 }], 'drop the last line': [{ drop: lines.at(-1) }], 'down to one line': lines.slice(1).map((drop: string) => ({ drop })),
      'crane speed +1': buy('craneSpeed'), 'tractor speed +1': buy('carrierSpeed'), 'both speeds +2': buy('craneSpeed', 'craneSpeed', 'carrierSpeed', 'carrierSpeed'), 'crane +1': buy('crane'), 'tractors +3': buy('carrier', 'carrier', 'carrier'), 'tractor +1': buy('carrier') }
    const name = `${r.plan.player} ${r.plan.seed} at ${+t / 60} min`
    for (const [arm, changes] of Object.entries(arms)) {
      try { trial({ name, arm, seed: 1, save, changes, warm: 300, length: 1 }) } catch (e) { it.cannot.push(`${arm}: ${(e as Error).message}`); continue }
      for (let seed = 1; seed <= +seeds; seed++) plans.push({ name, arm, seed, save, changes, warm: 300, length: 7200, every: 1800 })
    }
    for (const player of ['advice', 'rule']) for (let seed = 1; seed <= +seeds; seed++) plans.push({ name, arm: `then plays as ${player}`, seed, save, changes: [], warm: 300, length: 7200, every: 1800, player })
  }
}
fs.writeFileSync(out, JSON.stringify(plans)); fs.writeFileSync(out.replace('.json', '-about.json'), JSON.stringify(about, null, 1)); console.log(plans.length, 'trials;', about.map((a) => `${a.who} ${a.seed} @${a.t / 60}: ${Math.round(a.trust)}% ${a.lines.length} lines $${Math.round(a.money)} ${a.cannot.join('; ')}`).join('\n'))
