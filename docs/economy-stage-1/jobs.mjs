// node jobs.mjs > jobs.json: every run of stage 1 with the batch it belongs to.
const CASES = ['sound-A', 'sound-B', 'sound-C', 'sound-D', 'sound-E', 'sound-F', 'amber-C', 'amber-D', 'amber-E', 'none', 'licences']
const BATCH = (n) => (n <= 2 ? 1 : n <= 6 ? 2 : n <= 14 ? 3 : 4), jobs = []
for (let n = 1; n <= 16; n++) for (const c of CASES) jobs.push({ id: `${c}-${n}`, batch: BATCH(n), cmd: ['play.mjs', c, String(n), '20', '90'], hours: 11 / 6 })
jobs.push({ id: 'luck-sound-D-1', batch: 1, cmd: ['play.mjs', 'sound-D', '1', '20', '90', '1000003'], hours: 11 / 6 })
for (let luck = 0; luck < 4; luck++) jobs.push({ id: `luck-follower-${luck}`, batch: 1, plan: { player: 'advice', hours: 'always', seed: 1, length: 12600, luck: luck * 1000003 }, hours: 3.5 })
console.log(JSON.stringify(jobs, null, 1))
