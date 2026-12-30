// How much of the port this machine draws. A phone or a tablet starts with the light way: fewer pixels, a smaller picture of the shadows and no contact shading. Whatever dies at one way
// is given the next, and at the end of them stands a still picture, with the planner as good as ever.
export type Way = 'whole' | 'light' | 'still'
const WAYS: Way[] = ['whole', 'light', 'still']

// What is remembered from one visit to the next. `able` is whether anything is.
export interface Book { able: boolean; recall: (name: string) => string; remember: (name: string, text: string) => void }

export class Means {
  private at: number
  private marked = false

  constructor(private readonly book: Book, touch: boolean) {
    const [level, mark] = book.recall('port').split(' ').map((text) => Number(text) || 0)
    this.at = Math.min(WAYS.length - 1, Math.max(touch ? 1 : 0, level) + (mark ? 1 : 0))
    if (mark) this.write()
  }
  get way(): Way { return WAYS[this.at] }
  // The port is being opened. When it is too much for a phone the system takes the page away and tells nobody, and does not bring it back more than once or twice. So a mark is left that
  // comes off when all is well or the player goes away, and one that is still there the next time means that it was too much.
  begin(): void { this.mark(true) }
  settled(): void { if (this.marked) this.mark(false) }
  // It is known to have died.
  failed(): void {
    this.at = Math.min(WAYS.length - 1, this.at + 1)
    this.mark(false)
  }
  // Everything is tried once more from the start.
  again(): void { this.book.remember('port', '') }
  private mark(on: boolean): void {
    this.marked = on
    this.write()
  }
  private write(): void { this.book.remember('port', `${this.at} ${Number(this.marked)}`) }
}
