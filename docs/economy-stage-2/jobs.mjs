// node jobs.mjs > jobs.json: four days of 3.5 hours each, eight games.
const plans = [['advice', [1, 2, 3]], ['by eye', [1, 2, 3]], ['advice seldom', [1, 2]]]
const job = (player, seed) => ({
  id: `${player.replace(' ', '_')}-${seed}`, hours: 14,
  plan: { player, hours: 'day 3.5h', seed, length: 289800, founds: false, luck: seed * 1000003 },
})
console.log(JSON.stringify(plans.flatMap(([player, seeds]) => seeds.map((seed) => job(player, seed))), null, 1))
