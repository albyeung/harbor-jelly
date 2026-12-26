// The whole game without its window: the port in sight, the others as numbers, coming and going, closing and opening. It does what
// `main.ts` does with them (`step`, `show`, `staff`, `dismiss`, `hush`, `catchUp`), and has to be kept in step with it.
import { Events } from '../src/sim/events'
import { Game, type Port } from '../src/sim/game'
import { Ledger } from '../src/sim/ledger'
import { Quiet } from '../src/sim/quiet'
import type { Call } from '../src/sim/ship'
import { Terminal } from '../src/sim/terminal'

export const STEP = 1 / 30
const SAVE = 'harbor-jelly-save-v2'
// Seconds of work a port gets behind the sheet as it is opened: `REHEARSAL` in `main.ts`.
const REHEARSAL = 20

export class World {
  terminal!: Terminal
  readonly quiet = new Map<Port, Quiet>()
  readonly ledger = new Ledger(STEP, 120)
  events!: Events
  private visits = 0
  private clock = 0

  // `lively` brings up a decision every forty seconds in place of twice an hour.
  constructor(public game: Game, private lively = false) {
    game.persist = true
    this.open()
  }

  // Waves that never come to rest, for what is drawn must not matter.
  private water = { level: 0, calm: false, disturb: () => {}, height: (x: number, z: number) => 0.02 * Math.sin(3 * x + z + 2 * this.clock) } as never

  private open(): void {
    const { game } = this
    this.quiet.clear()
    for (const port of game.owned) this.quiet.set(port, new Quiet(game, port))
    this.staff()
    const enqueue = (port: Port) => (call: Call) => (port === game.port ? this.terminal : this.quiet.get(port))?.enqueue(call)
    this.events = new Events(game, (at = game.port.def.id) => game.owned.filter(({ def }) => def.id === at).map((port) => ({ port, terminal: { enqueue: enqueue(port) } })), this.lively)
  }

  private staff(): void {
    const { game, quiet } = this
    this.terminal = new Terminal(game, game.port, this.water, quiet.get(game.port)?.scene(this.visits++))
    quiet.delete(game.port)
    if (game.port.stats.boxes) this.terminal.rehearse(REHEARSAL)
  }

  // One step of the game, with nothing drawn.
  step(): void {
    const { game } = this
    this.clock += STEP
    if (game.tick(STEP)) this.save()
    this.terminal.update(STEP)
    for (const quiet of this.quiet.values()) quiet.tick(STEP)
    this.events.update()
  }

  run(seconds: number, each: () => void = () => {}): void {
    for (let n = Math.round(seconds / STEP); n > 0; n--) {
      this.step()
      each()
    }
  }

  // The same, by pictures that take as long as they take.
  watch(pictures: number[]): void {
    for (const gap of pictures) {
      this.ledger.owe(gap)
      for (let n = this.ledger.steps; n > 0; n--) {
        this.ledger.paid(STEP)
        this.step()
      }
      this.terminal.show(Math.min(gap, 0.1))
    }
  }

  // Off to another port.
  visit(port: Port): void {
    const { game } = this
    if (!port.owned || port === game.port) return
    const from = game.port
    this.quiet.set(from, new Quiet(game, from, this.terminal.leave()))
    this.terminal.dispose()
    game.active = game.ports.indexOf(port)
    this.staff()
    this.save()
  }

  // Puts a port that has just been bought to rest, as `UI.expand` has it done.
  settle(port: Port): void {
    if (port.owned && port !== this.game.port && !this.quiet.has(port)) this.quiet.set(port, new Quiet(this.game, port))
  }

  save(): string {
    this.terminal.snapshot()
    this.game.save()
    return localStorage.getItem(SAVE)!
  }

  // Closes the game and opens it again so many seconds later.
  reopen(away = 1): void {
    const data = JSON.parse(this.save())
    this.terminal.dispose()
    localStorage.setItem(SAVE, JSON.stringify({ ...data, savedAt: Date.now() - away * 1000 }))
    this.game = Game.load()
    this.open()
  }
}
