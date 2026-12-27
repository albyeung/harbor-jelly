// The played games of `npm run economy`. More seeds make a surer answer and a longer wait: an hour of play takes some ten seconds of one core.
const DAY = 86400
const SEEDS = [1, 2, 3]

const usual = []
for (const seed of SEEDS) {
  for (const hours of ['day 3h', 'day 3.5h', 'day 4h']) usual.push({ player: 'advice', hours, seed, length: 2 * DAY })
  for (const player of ['advice seldom', 'by eye', 'by the cards', 'cheapest', 'enthusiast']) usual.push({ player, hours: 'day 3.5h', seed, length: 2 * DAY })
  // What the ordinary tests once played: somebody who does what the advice says for four hours on end.
  usual.push({ player: 'advice', hours: 'always', seed, length: 4 * 3600, founds: false })
}
export const PLANS = {
  usual,
  // One hour of one game, to see that everything still turns.
  short: [{ player: 'advice', hours: 'always', seed: 1, length: 3600 }],
}
