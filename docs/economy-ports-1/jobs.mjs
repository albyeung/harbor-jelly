// node jobs.mjs > jobs.json: the two games of stage 3, by a player who also founds ports.
const job = (seed) => ({ id: `ports-${seed}`, hours: 49, plan: { player: 'advice', hours: 'day 3.5h', seed, length: 13 * 86400 + 30600, founds: true, luck: seed * 1000003 } })
console.log(JSON.stringify([1, 2].map(job), null, 1))
