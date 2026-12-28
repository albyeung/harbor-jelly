// What a port that the advice calls finished would make with one of its lines given up for the biggest line and the channel dredged for that. By the averages alone.
import '../../test/playtest/browser'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Game } from '../../src/sim/game'
import { outlook } from '../../src/sim/outlook'
declare const process: { argv: string[] }
const runs = gunzipSync(readFileSync(process.argv[2])).toString().trim().split('\n').map((line) => JSON.parse(line))
for (const { plan, ports: [end] } of runs.filter((r) => r.plan.length > 5 * 86400 && !r.plan.founds)) {
  const game = new Game()
  game.save = () => {}
  const port = game.ports.find((p) => p.def.id === end.id)!
  for (const p of game.ports) p.owned = p === port
  game.active = game.ports.indexOf(port)
  port.reliability = 100
  Object.assign(port.levels, end.levels)
  port.settle()
  Object.assign(port, { contracts: [...end.contracts] }, end.sailings && { sailings: { ...end.sailings } })
  const look = () => { const { pays, prompt, late, diverted } = outlook(game, port); return { pays: Math.round(pays * 60), onTime: prompt / (prompt + late + diverted) } }
  const now = look()
  const out: string[] = []
  const price = port.levels.dredge < 5 ? game.price(port, 'dredge').cash : 0
  port.levels.dredge = 5
  const news = port.def.contracts.map((c) => c.id).filter((id) => !end.contracts.includes(id))
  for (const id of news) {
    port.contracts = [...end.contracts, id]
    const more = look()
    let best = { pays: 0, onTime: 0, gone: '' }
    for (const gone of end.contracts) {
      port.contracts = [...end.contracts.filter((one: string) => one !== gone), id]
      const then = look()
      if (then.onTime >= 0.8 && then.pays > best.pays) best = { ...then, gone }
    }
    out.push(`${id} on top: $${more.pays} at ${Math.round(more.onTime * 100)}% on time; in place of ${best.gone}: $${best.pays} at ${Math.round(best.onTime * 100)}% on time, paid back in ${(price / Math.max(1, best.pays - now.pays) / 60).toFixed(0)} h of running`)
  }
  console.log(`${plan.player} ${plan.seed}: now $${now.pays} at ${Math.round(now.onTime * 100)}% on time, dredging costs $${price}\n   ${out.join('\n   ')}`)
}
