// All of a company's ports at work: the one in sight as a `Terminal`, the others as no more than numbers (`Quiet`). Whoever runs the game
// comes and goes between them through here, in a window or without one, so a playtest does what the player's own game does.
import type { Water } from '../water'
import { Events } from './events'
import type { Game, Port } from './game'
import { PICTURES, Quiet, type Scene } from './quiet'
import { random } from './random'
import type { Call } from './ship'
import { Terminal } from './terminal'

// Seconds of work a port gets behind the sheet as it is opened, so that its machines are about when the sheet lifts.
const REHEARSAL = 20

// What whoever runs the game has to add.
export interface Setting {
  water: (port: Port) => Water
  // Called for each port as it is put to work, before anything has moved there, and as it comes to rest.
  opened?: (terminal: Terminal) => void
  rested?: (quiet: Quiet) => void
}

export class Operations {
  readonly quiet = new Map<Port, Quiet>()
  // Something new comes up at the port in sight, but a decision that the game was closed on may be about another. Made once a port is at
  // work, for each of these draws on chance as it is made. A ship sent to a port that the player has left since is one more on its list.
  events!: Events
  private sight: Terminal | null = null
  // Which of its likely pictures a port opens on next.
  private visits = Math.floor(random() * PICTURES)

  // Every port rests until one is entered. `often` brings up a decision every forty seconds in place of twice an hour.
  constructor(readonly game: Game, private readonly setting: Setting, private readonly often = false) {
    game.onSave = () => this.sight?.snapshot()
    for (const port of game.owned) this.rest(port)
  }

  // The port in sight. There is one from the first `enter` on.
  get terminal(): Terminal {
    return this.sight!
  }
  // A port at work, or null if it is out of sight.
  at(port: Port): Terminal | null {
    return this.sight?.port === port ? this.sight : null
  }

  // A port becomes numbers: as it is bought, as the game opens, or as it was `left`.
  rest(port: Port, left?: Scene): void {
    const quiet = new Quiet(this.game, port, left)
    this.setting.rested?.(quiet)
    this.quiet.set(port, quiet)
  }
  // Everyone goes home: what is left of the port in sight is its numbers, if it is still the player's.
  leave(): void {
    const { sight, game } = this
    if (!sight) return
    if (game.owned.includes(sight.port)) this.rest(sight.port, sight.leave())
    sight.dispose()
    this.sight = null
  }
  // Puts the port the player has picked (`Game.active`) to work, where its numbers say it is likely to be.
  enter(): void {
    const { game, setting } = this
    const { port } = game
    if (this.at(port)) return
    this.leave()
    const terminal = new Terminal(game, port, setting.water(port), this.quiet.get(port)?.scene(this.visits++))
    this.quiet.delete(port)
    setting.opened?.(terminal)
    if (port.stats.boxes) terminal.rehearse(REHEARSAL)
    this.sight = terminal
    const site = (at: Port) => ({ port: at, terminal: { enqueue: (call: Call) => (this.at(at) ?? this.quiet.get(at))?.enqueue(call) } })
    this.events ??= new Events(game, (id = game.port.def.id) => game.owned.filter(({ def }) => def.id === id).map(site), this.often)
  }
  // Off to another of the player's ports.
  travel(port: Port): void {
    if (port === this.game.port || !port.owned) return
    this.game.active = this.game.ports.indexOf(port)
    this.enter()
  }

  // One step of the game, with nothing drawn. Returns true when it is time to save. `decisions` can be left out by a playtest.
  step(dt: number, decisions = true): boolean {
    const saving = this.game.tick(dt)
    this.terminal.update(dt)
    for (const quiet of this.quiet.values()) quiet.tick(dt)
    if (decisions) this.events.update()
    return saving
  }
  save(): void {
    this.game.save()
  }
}
