// node jobs.mjs > jobs.json: fourteen days of 3.5 hours each, two games.
const job = (seed) => ({ id: `advice-${seed}`, hours: 49, plan: { player: 'advice', hours: 'day 3.5h', seed, length: 13 * 86400 + 30600, founds: false, luck: seed * 1000003 } })
console.log(JSON.stringify([1, 2].map(job), null, 1))
