// Time that has gone by and has still to be played. The game is owed every second the player's clock shows, however few pictures the
// machine manages in it and whether or not anyone sees them; it is paid back in whole steps of one length. So how often a picture is
// drawn can be changed at will, and nobody earns less on a slow computer.

// The game always goes on in steps of this length, in sight or out of it, at any speed and however many pictures a machine manages. So
// from one save, with the same things bought at the same steps, it plays out the same.
export const TICK = 1 / 30

export class Ledger {
  private due = 0

  // `most` is how many seconds are kept at the outside. A machine that cannot even play the game without pictures would otherwise fall
  // further and further behind.
  constructor(readonly step: number, private most: number) {}

  owe(seconds: number): void {
    this.due = Math.min(this.most, this.due + Math.max(0, seconds))
  }

  // How many steps would make it even. What is left over, half a step either way, counts for the next time.
  get steps(): number {
    return Math.max(0, Math.round(this.due / this.step))
  }

  // Seconds played: how many of those owed are off the books.
  paid(seconds: number): void {
    this.due -= seconds
  }

  forget(): void {
    this.due = 0
  }
}
