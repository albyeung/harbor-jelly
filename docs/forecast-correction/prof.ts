import { outlook, before, played, diagnosis } from './data'
const list = [...diagnosis(), ...played('fit.jsonl', 'fit')]
const time = (how: any) => { const all: number[] = []; for (let k = 0; k < 60; k++) { const t = performance.now(); for (const c of list) how(c.game, c.game.port); all.push((performance.now() - t) / list.length) } return all.sort((a, b) => a - b)[30] }
time(before); time(outlook)
for (let k = 0; k < 3; k++) console.log(`ms each: old ${time(before).toFixed(3)} new ${time(outlook).toFixed(3)}`)
