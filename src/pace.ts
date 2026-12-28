// How many pictures a second are worth drawing just now. The port plays the same at any number (`Ledger`), so this is only about what somebody would see
// and what it costs them: nearly all the game takes of a computer goes into its pictures, and each is drawn whole, with all that stands still in it. Every
// number here goes into 60 without a rest, for a screen shows a picture every so many of its own, and one that comes now after two and now after three
// jerks more than fewer at an even beat.

export interface Seen {
  // The view is on its way somewhere.
  moving: boolean
  // Seconds since the strip was last touched, by pointer, wheel or key.
  touched: number
}
export interface Power { battery: boolean; away: boolean }

// For so many seconds after a touch the player is taken to be at it, whatever the computer runs on.
const AT_IT = 10

export function pictures({ moving, touched }: Seen, { battery, away }: Power): number {
  if (moving) return 60
  if (touched < AT_IT) return 30
  // Nobody has touched the computer for minutes, or it is locked. Somebody may be looking on all the same, so it never stands still.
  if (away) return battery ? 10 : 15
  // It runs beside other work. At 15 the user could see it jerk a little.
  return 20
}
