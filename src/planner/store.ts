// The save of the new game. It lies beside today's (`harbor-jelly-save-v2`), which this never touches. A save that cannot be read is put aside and never written over, and the
// last good one is kept beside it.
import { Company } from '../sim/company'
import type { Book } from './means'

const KEY = 'harbor-jelly-save-v3', GOOD = `${KEY}-good`, SPOILT = `${KEY}-spoilt`, BEFORE = `${KEY}-before`

export class Store implements Book {
  // What the player has to be told, if anything went wrong.
  trouble = ''
  // `fresh`: neither read nor write, for testing.
  constructor(private safe = true) {
    try {
      localStorage.getItem(KEY)
    } catch (error) {
      console.warn('This browser keeps nothing', error)
      this.safe = false
      this.trouble = 'This browser won’t keep your game. It starts over each time you open it.'
    }
  }

  load(seed: number, now: number): Company {
    if (!this.safe) return new Company(seed, now)
    let lost = false
    for (const key of [KEY, GOOD]) {
      const text = localStorage.getItem(key)
      if (!text) continue
      try {
        const company = Company.read(text)
        if (key === KEY) localStorage.setItem(GOOD, text)
        if (lost) this.trouble = 'Your last save could not be read, so this is the one before it. The other is put aside and nothing in it is lost.'
        return company
      } catch (error) {
        console.error(`The save ${key} could not be read`, error)
        lost = true
        this.safe = aside(SPOILT, text) && this.safe
      }
    }
    if (lost) this.trouble = `Your saved game could not be read. It is put aside, and nothing in it is lost.${this.safe ? '' : ' There was no room for that, so this new game is not being saved.'}`
    return new Company(seed, now)
  }
  // Small things kept beside the game, such as how well this machine draws. To lose one costs nothing.
  get able(): boolean { return this.safe }
  recall(name: string): string { return this.safe ? localStorage.getItem(`${KEY}-${name}`) ?? '' : '' }
  remember(name: string, text: string): void {
    if (!this.safe) return
    try {
      localStorage.setItem(`${KEY}-${name}`, text)
    } catch { /* It is found out again next time. */ }
  }
  save(company: Company): void {
    if (!this.safe) return
    try {
      localStorage.setItem(KEY, JSON.stringify(company))
    } catch (error) {
      console.error('The game could not be saved', error)
      this.trouble = 'The game can’t be saved. There may be no room left on this computer.'
    }
  }
  // Starting over. What there was is kept once more, in case that was a mistake.
  clear(): void {
    if (!this.safe) return
    const text = localStorage.getItem(KEY)
    if (text) aside(BEFORE, text)
    localStorage.removeItem(KEY)
    localStorage.removeItem(GOOD)
  }
}
function aside(place: string, text: string): boolean {
  let key = place
  for (let n = 2; (localStorage.getItem(key) ?? text) !== text; n++) key = `${place}-${n}`
  try {
    localStorage.setItem(key, text)
  } catch (error) {
    console.error('No room to put a save aside', error)
  }
  return localStorage.getItem(key) === text
}
