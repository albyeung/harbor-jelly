import { Events } from '../src/sim/events'
import { Game, UPGRADES, type Port } from '../src/sim/game'
import { PICTURES, Quiet, type Scene } from '../src/sim/quiet'
import { random } from '../src/sim/random'
import type { Call } from '../src/sim/ship'
import { Terminal } from '../src/sim/terminal'
import type { Water } from '../src/water'

const STEP = 0.05
const SAVE_KEY = 'harbor-jelly-save-v2'
const flat = { height: () => 0, disturb: () => {} } as unknown as Water

export interface Sim {
  game: Game
  port: Port
  terminal: Terminal
  terminals: Terminal[]
  // Runs every owned port for this many seconds of game time.
  run: (seconds: number, eachSecond?: () => void) => void
}

// A game without a window: flat water, nothing drawn, nothing saved.
export function sim(prepare: (game: Game) => void = () => {}): Sim {
  const game = new Game()
  game.persist = false
  prepare(game)
  const terminals = game.owned.map((port) => new Terminal(game, port, flat))
  const run = (seconds: number, eachSecond = () => {}) => {
    for (let second = 0; second < seconds; second++) {
      for (let t = 0; t < 1 - 1e-9; t += STEP) {
        game.tick(STEP)
        for (const terminal of terminals) terminal.update(STEP)
      }
      eachSecond()
    }
  }
  return { game, port: game.ports[0], terminal: terminals[0], terminals, run }
}

// Everything bought, and the six container lines signed: all that a port of ordinary hands has room for.
// The lines after those carry special cargo and are extra.
export function maxOut(port: Port): void {
  port.levels.berth = 1
  for (const u of UPGRADES) port.levels[u.id] = port.maxLevel(u.id)
  port.contracts = port.def.contracts.slice(0, 6).map((c) => c.id)
}

// A full quay with the first machines of every kind, before the long ladders of the later ones begin.
export function firstMachines(port: Port): void {
  maxOut(port)
  Object.assign(port.levels, {
    dredge: Math.min(port.levels.dredge, 2), tug: 3, tools: 0, craneSpeed: 5, spreader: 0, carrierSpeed: 5, trailer: 0,
    dispatch: 0, stackHeight: 2, yardCrane: 4, yardSpreader: 0, truckSpeed: 0, truckLoad: 0,
  })
}

export const onTimeShare = (port: Port) => port.stats.onTime / Math.max(1, port.stats.onTime + port.stats.late)

// Water without waves, but with a tide: how high a ship rides is part of how long a crane takes over her. Each port has its own.
// `calm` leaves out what only the eye would miss, as the game does whenever its terminal is `hasty`.
const still = (calm: boolean) => {
  const water = { level: 0, calm, height: () => water.level, disturb: () => {} }
  return water as unknown as Water
}

export interface PlayOptions {
  // The harbour the company starts from. Without one it is the first in the list, as with `?fresh`.
  start?: string
  // The length of a step. The game's own is that of a frame, in sight or out of it.
  step?: number
  // Leaves out what is only for the eye, as the game itself does while nobody can see it.
  hasty?: boolean
  events?: boolean
  // Shifts the terminals' own chance (ships asking to call, rush jobs, yard work, typhoons), which `reseed` does not
  // reach and which is the same in every real game. Only for finding out how much hangs on it.
  luck?: number
  // Sets the company up before anything opens, as the dev switches do.
  prepare?: (game: Game) => void
  // Goes on from a save (`Play.save`) in place of a new game, after so many seconds away.
  from?: { save: string; away: number }
  // Called for every terminal as it opens (at the start, after each load, and each time the player goes to a port), and for the
  // numbers that stand in for a port while the player is elsewhere.
  opened?: (terminal: Terminal, play: Play) => void
  rested?: (quiet: Quiet, play: Play) => void
}

// How long a step of the game is: `FRAME` in `main.ts`.
const FRAME = 1 / 30
// Seconds of work a port gets behind the sheet as it is opened: `REHEARSAL` in `main.ts`.
const REHEARSAL = 20

// The whole game as `main.ts` runs it, less the picture: the port on screen, the others as numbers, the rare decisions, ports
// bought and visited on the way, and closing and opening again. Needs the stand-ins for the browser in `setup.ts` or `playtest/browser.ts`.
export class Play {
  game: Game
  events: Events
  // The port on screen, and what stands for each of the others.
  terminal!: Terminal
  readonly quiet = new Map<Port, Quiet>()
  // Which of its likely pictures a port opens on next.
  private visits = 0
  // Seconds simulated, and seconds gone by with the time away counted in. `game.time` goes on from one
  // session to the next and stands still in between.
  played = 0
  elapsed = 0
  sessions = 1
  // What came in while the game was closed or the computer slept.
  offline = 0
  readonly step: number

  constructor(readonly options: PlayOptions = {}) {
    this.step = options.step ?? FRAME
    this.game = options.from ? this.reopen(options.from.save, options.from.away) : new Game()
    this.game.persist = false
    const start = options.start && this.game.ports.find(({ def }) => def.id === options.start)
    if (start) this.game.begin(start)
    this.game.begun = true
    options.prepare?.(this.game)
    this.events = this.wake()
  }

  // The order things are made in is the order in `main.ts`, for each draws on chance as it is made.
  private wake(): Events {
    this.quiet.clear()
    this.visits = Math.floor(random() * PICTURES)
    for (const port of this.game.owned) this.hush(port)
    this.staff()
    const enqueue = (port: Port) => (call: Call) => (port === this.terminal.port ? this.terminal : this.quiet.get(port))?.enqueue(call)
    const { game } = this
    // Something new comes up at the port on screen, but a decision the game was closed on may be about another.
    return new Events(game, (at = game.port.def.id) => game.owned.filter(({ def }) => def.id === at).map((port) => ({ port, terminal: { enqueue: enqueue(port) } })), false)
  }

  // The same three as in `main.ts`: a port becomes numbers, and the numbers a port.
  private hush(port: Port, left?: Scene): void {
    const quiet = new Quiet(this.game, port, left)
    this.quiet.set(port, quiet)
    this.options.rested?.(quiet, this)
  }
  private staff(): void {
    const { port } = this.game
    const hasty = this.options.hasty ?? true
    const terminal = new Terminal(this.game, port, still(hasty), this.quiet.get(port)?.scene(this.visits++))
    this.quiet.delete(port)
    if (this.options.luck) (terminal as unknown as { luck: number }).luck += this.options.luck
    this.options.opened?.(terminal, this)
    if (port.stats.boxes) terminal.rehearse(REHEARSAL)
    terminal.hasty = hasty
    this.terminal = terminal
  }
  // Puts another of the player's ports on screen.
  travel(port: Port): void {
    if (port === this.game.port || !port.owned) return
    this.hush(this.game.port, this.terminal.leave())
    this.terminal.dispose()
    this.game.active = this.game.ports.indexOf(port)
    this.staff()
  }

  // Buys a port and goes there, as the Harbours card does.
  expand(port: Port): Terminal | null {
    if (!this.game.expand(port)) return null
    this.hush(port)
    this.travel(port)
    return this.terminal
  }

  run(seconds: number, eachSecond: () => void = () => {}): void {
    const steps = Math.round(1 / this.step)
    for (let second = 0; second < seconds; second++) {
      for (let k = 0; k < steps; k++) {
        this.game.tick(this.step)
        this.terminal.update(this.step)
        for (const quiet of this.quiet.values()) quiet.tick(this.step)
        if (this.options.events ?? true) this.events.update()
      }
      this.played++
      this.elapsed++
      eachSecond()
    }
  }

  // What the game would write to disk now, stamped as saved at time nought.
  save(): string {
    const now = Date.now
    try {
      Date.now = () => 0
      this.terminal.snapshot()
      this.game.persist = true
      this.game.save()
      return localStorage.getItem(SAVE_KEY)!
    } finally {
      this.game.persist = false
      Date.now = now
    }
  }

  // Opens a save after so many seconds away. A save stamped with nought would pass for one with no time in it.
  private reopen(save: string, away: number): Game {
    const now = Date.now
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...JSON.parse(save), savedAt: 1 }))
      Date.now = () => 1 + away * 1000
      return Game.load()
    } finally {
      Date.now = now
    }
  }

  // Closes the game and opens it again after so many seconds, through the save. The real game saves every ten seconds
  // and not as it closes, so there up to ten seconds of play are lost as well.
  close(away: number): void {
    const before = this.earned
    this.game = this.reopen(this.save(), away)
    this.game.persist = false
    this.events = this.wake()
    this.elapsed += away
    this.sessions++
    this.offline += this.earned - before
  }

  // The computer sleeps with the game open: the ports are paid as if it were closed, and everything stays where it was.
  sleep(seconds: number): void {
    const before = this.earned
    this.game.absence(seconds)
    this.elapsed += seconds
    this.offline += this.earned - before
  }

  get earned(): number {
    return this.game.ports.reduce((sum, port) => sum + port.stats.earned, 0)
  }
}
