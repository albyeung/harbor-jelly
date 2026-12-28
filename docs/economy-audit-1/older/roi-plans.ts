import './test/playtest/browser'
import fs from 'fs'
import { Play } from './test/harness'
import { Desk, CHAIN } from './test/playtest/desk'
import { reseed } from './src/sim/random'
const [states, out, seeds] = process.argv.slice(2)
const plans: any[] = [], about: any[] = []
for (const line of fs.readFileSync(states, 'utf8').trim().split('\n')) {
  const run = JSON.parse(line)
  if (run.plan.seed > 3) continue
  for (const [t, save] of Object.entries(run.saves) as [string, string][]) {
    reseed(5)
    const play = new Play({ from: { save, away: 0 }, events: false }); play.run(600)
    const port = play.game.owned[0], desk = new Desk(play, port, () => {}), advice = desk.advice()
    const name = `${run.plan.player} ${run.plan.seed} at ${Number(t) / 60} min`
    const named = advice.kind === 'buy' ? advice.ids.filter((id) => desk.open(id)) : []
    const gross = desk.gross
    const buys = CHAIN.filter((id) => desk.open(id) && play.game.cost(port, id) < Math.max(3000, gross * 240))
    const lines = desk.signable.sort((a, b) => desk.value(b) - desk.value(a)).slice(0, 2)
    const works = port.levels.berth < 3 && port.contracts.length && t === '14400' ? ['shipyard', 'repair', 'navy', 'ferry'] : []
    about.push({ name, t: Number(t), advice: advice.text, kind: advice.kind, named, cheapest: advice.kind === 'buy' ? desk.cheapest(advice.ids) : null, gross, load: desk.terminal.load, trust: port.reliability, lines: port.contracts.length,
      price: Object.fromEntries(buys.map((id) => [id, game(play).price(port, id)])), then: Object.fromEntries(lines.map((c) => [c.id, desk.then(c)])), levels: port.levels })
    const arms: [string, any[]][] = [['nothing', []], ...buys.map((id) => [id, [{ buy: id }]] as [string, any[]]), ...lines.map((c) => [`sign ${c.id}`, [{ sign: c.id }]] as [string, any[]]),
      ...works.map((w) => [`found ${w}`, [{ found: w }]] as [string, any[]]), ...(t === '14400' ? [['own feeder', [{ ship: 'feeder' }]], ['own panamax', [{ ship: 'panamax' }]]] as [string, any[]][] : []),
      ...(['crane', 'carrier', 'craneSpeed', 'carrierSpeed'].every((id) => desk.open(id as any)) ? [['both speeds', [{ buy: 'craneSpeed' }, { buy: 'carrierSpeed' }]], ['crane and tractor', [{ buy: 'crane' }, { buy: 'carrier' }]]] as [string, any[]][] : [])]
    for (let seed = 1; seed <= Number(seeds); seed++) for (const [arm, changes] of arms) plans.push({ name, arm, seed, save, changes, warm: 600, length: 3000, every: 600 })
  }
}
function game(p: Play) { return p.game }
fs.writeFileSync(out, JSON.stringify(plans)); fs.writeFileSync(out.replace('.json', '-about.json'), JSON.stringify(about, null, 1)); console.log(plans.length, 'trials from', about.length, 'states')
