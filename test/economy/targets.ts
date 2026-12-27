// What the economy is meant to come to, and how firmly that is meant. These are aims of the people who make the game: no rule reads them, no price follows from
// them by itself, and missing one is news and no failure (`npm run economy:quick`). How each figure is measured is in `metrics.ts`, which knows nothing of these.
//
//   agreed        decided. A balance that misses it is not done
//   provisional   to work with for now, and to be looked at again
//   undecided     named so that it is not forgotten. It is reported and held against nothing
export type Status = 'agreed' | 'provisional' | 'undecided'
export interface Target { says: string; status: Status; measure: string; from?: number; to?: number }

export const TARGETS: Target[] = [
  { says: 'Whoever follows the advice three to four hours a day can found a second port by the end of the second day', status: 'agreed', measure: 'port 2, day', to: 2 },
  { says: 'The tenth port takes about seven days of saving with nine ports halfway developed', status: 'provisional', measure: 'port 10, days of saving', from: 5.5, to: 8.5 },
  { says: 'What halfway means: by income, by hours of play or by money spent', status: 'undecided', measure: 'halfway' },
  { says: 'A port goes on having something worth building past the fourth day', status: 'undecided', measure: 'last growth, day' },
  { says: 'When a port counts as fully developed. That nothing pays back soon is not it', status: 'undecided', measure: 'left to build' },
]
