// What a night pays a port by the way it earns: the cap counts box fees only.
import './test/playtest/browser'
import { Game } from './src/sim/game'
const g = new Game(); g.persist = false; const [p] = g.owned
for (const live of [1000, 2000, 3200, 5000, 10000, 20000]) { p.rate = live / 60; const b = p.stats.earned; g.absence(8 * 3600); console.log(live, 'a minute live ->', Math.round((p.stats.earned - b) / 480), 'a minute away', 'rate after', Math.round(p.rate * 60)) }
