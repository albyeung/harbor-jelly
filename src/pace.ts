// How many pictures a second are worth drawing just now. The port plays the same at any number (`Ledger`), so this is only about what somebody would see
// and what it costs them: nearly all the game takes of a computer goes into its pictures. Every number here goes into 60 without a rest, for a screen
// shows a picture every so many of its own, and one that comes now after two and now after three jerks more than fewer at an even beat.

export interface Seen {
  // The view is on its way somewhere.
  moving: boolean
  // Seconds since the strip was last touched, by pointer, wheel or key.
  touched: number
  // How large things are drawn: points of the screen for one unit of the world.
  scale: number
}
export interface Power { battery: boolean; away: boolean }

// For so many seconds after a touch the player is taken to be at it, whatever the computer runs on.
const AT_IT = 10
// What the eye notices is how far a thing leaps from one picture to the next, and that goes with how large it is drawn. The view the game opens on has 122 points
// to the unit, a step nearer 183, a step further off 81 and the whole port some 50: there a tractor leaps less at 15 pictures than it does in the first at 30.
const CLOSE = 150
const FAR = 100

export function pictures({ moving, touched, scale }: Seen, { battery, away }: Power): number {
  if (moving) return 60
  if (touched < AT_IT) return 30
  // Nobody has touched the computer for minutes, or it is locked. Somebody may be looking on all the same, so it never stands still.
  if (away) return battery ? 10 : 15
  if (!battery || scale > CLOSE) return 30
  return scale < FAR ? 15 : 20
}
