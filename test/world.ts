// The whole game without its window, for tests: its ports at work (`Operations`), played by the step or by the picture, closed and opened again.
import type { Events } from '../src/sim/events'
import { Game, type Port } from '../src/sim/game'
import { TICK } from '../src/sim/clock'
import { Ledger } from '../src/sim/ledger'
import { Operations } from '../src/sim/operations'
import type { Quiet } from '../src/sim/quiet'
import type { Terminal } from '../src/sim/terminal'

const SAVE = 'harbor-jelly-save-v2'

export class World {
  private ops!: Operations
  readonly ledger = new Ledger(TICK, 120)
  private clock = 0

  // `lively` brings up decisions `often`.
  constructor(public game: Game, private readonly lively = false) {
    game.persist = true
    this.open()
  }

  // Waves that never come to rest, for what is drawn must not matter.
  private water = { level: 0, calm: false, disturb: () => {}, height: (x: number, z: number) => 0.02 * Math.sin(3 * x + z + 2 * this.clock) } as never

  private open(): void {
    this.ops = new Operations(this.game, { water: () => this.water }, this.lively)
    this.ops.enter()
  }
  get terminal(): Terminal { return this.ops.terminal }
  get quiet(): ReadonlyMap<Port, Quiet> { return this.ops.quiet }
  get events(): Events { return this.ops.events }

  // One step of the game, with nothing drawn.
  step(): void {
    this.clock += TICK
    if (this.ops.step(TICK)) this.save()
  }

  run(seconds: number, each: () => void = () => {}): void {
    for (let n = Math.round(seconds / TICK); n > 0; n--) {
      this.step()
      each()
    }
  }

  // The same, by pictures that take as long as they take.
  watch(pictures: number[]): void {
    for (const gap of pictures) {
      this.ledger.owe(gap)
      for (let n = this.ledger.steps; n > 0; n--) {
        this.ledger.paid(TICK)
        this.step()
      }
      this.terminal.show(Math.min(gap, 0.1))
    }
  }

  // Off to another port.
  visit(port: Port): void {
    if (!port.owned || port === this.game.port) return
    this.ops.travel(port)
    this.save()
  }

  // Puts a port that has just been bought to rest, as `UI.expand` has it done.
  settle(port: Port): void {
    if (port.owned && port !== this.game.port && !this.quiet.has(port)) this.ops.rest(port)
  }

  save(): string {
    this.ops.save()
    return localStorage.getItem(SAVE)!
  }

  // Closes the game and opens it again so many seconds later. `older` makes an older save of it.
  reopen(away = 1, older: (data: { ports: Record<string, Partial<Port>> }) => void = () => {}): void {
    const data = JSON.parse(this.save())
    older(data)
    this.terminal.dispose()
    localStorage.setItem(SAVE, JSON.stringify({ ...data, savedAt: Date.now() - away * 1000 }))
    this.game = Game.load()
    this.open()
  }
}
