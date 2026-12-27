// What someone at the screen can see of a port, and what they can press. Nothing here looks past the interface: advice is
// read from its words, and a line is judged by what its card says signing it would bring (`UI.lineSays`).
import { CARGO, GOODS, SAILINGS, TOWN, UPGRADES, upgradeOf, type Contract, type Port, type Price, type UpgradeId } from '../../src/sim/game'
import { LEVEL_KINDS } from '../../src/sim/city'
import { PUNCTUAL, type Terminal } from '../../src/sim/terminal'
import type { Play } from '../harness'

export type Advice =
  | { kind: 'buy'; ids: UpgradeId[]; drop: boolean; text: string }
  | { kind: 'sign'; line: string | null; text: string }
  | { kind: 'wait' | 'more' | 'fewer' | 'free' | 'none'; text: string }
// What a line's card says of signing it: that it brings more, that it does but ships may leave late, or that the port would be poorer.
export type Fit = 'fine' | 'tight' | 'over'

// The words of `Terminal.diagnosis`, and what each asks the player to buy.
const WORDS: [RegExp, UpgradeId[]][] = [
  [/dredge\.|Dredge deeper/, ['dredge']],
  [/Add gate lanes/, ['gate']],
  [/faster trucks, or bigger loads/, ['truckSpeed', 'truckLoad']],
  [/Add yard blocks or stack higher/, ['yardBlock', 'stackHeight']],
  [/Speed them up, or add yard blocks/, ['yardCrane', 'yardBlock']],
  [/Speed them up, or have them lift/, ['yardCrane', 'yardSpreader']],
  [/Add tractors or make them faster/, ['carrier', 'carrierSpeed']],
  [/Make them faster, or let them carry more/, ['carrierSpeed', 'trailer', 'dispatch']],
  [/Add tractors\./, ['carrier']],
  [/Add cranes or speed them up/, ['crane', 'craneSpeed', 'spreader']],
  [/Speed the cranes up/, ['craneSpeed', 'spreader']],
  [/More or faster cranes/, ['crane', 'craneSpeed', 'spreader']],
  [/open a berth|Another berth/, ['berth']],
  [/Tugs/, ['tug']],
]

export class Desk {
  constructor(readonly play: Play, readonly port: Port, private note: (kind: string, what: string, price?: Price) => void) {}

  get game() { return this.play.game }
  get onScreen(): boolean { return this.play.terminal.port === this.port }
  // Only the port on screen has cranes and a queue to look at, and advice to give.
  get terminal(): Terminal {
    if (!this.onScreen) throw new Error(`${this.port.def.name} is not on screen`)
    return this.play.terminal
  }

  advice(): Advice {
    const { act, text, full } = this.terminal.diagnosis()
    if (act === 'wait') return { kind: 'wait', text }
    if (/take any berth/.test(text)) return { kind: 'free', text }
    const ids = WORDS.find(([words]) => words.test(text))?.[1]
    if (ids) return { kind: 'buy', ids, drop: /drop a line/.test(text), text }
    if (/fewer sailings|at its limit|close to its limit/.test(text) || full) return { kind: 'fewer', text }
    if (/more sailings/.test(text)) return { kind: 'more', text }
    if (!/room for another line/.test(text)) return { kind: 'none', text }
    // It names the line it means, where there is one that would do the port good and can be had.
    const named = this.port.def.contracts.find((c) => text.includes(`${c.line} would fit best`))
    return { kind: 'sign', line: named?.id ?? null, text }
  }

  // What a card says still stands in the way of buying something: nothing, or what is short.
  short(id: UpgradeId): 'max' | 'needs' | 'cash' | 'permits' | 'cash+permits' | null {
    const { game, port } = this
    if (port.levels[id] >= port.maxLevel(id)) return 'max'
    if (port.needs({ id }) !== null) return 'needs'
    const { cash, permits } = game.lacks(game.price(port, id), port)
    return permits ? (cash ? 'cash+permits' : 'permits') : cash ? 'cash' : null
  }
  open(id: UpgradeId): boolean {
    const why = this.short(id)
    return why !== 'max' && why !== 'needs'
  }
  cheapest(ids: UpgradeId[]): UpgradeId | null {
    return ids.filter((id) => this.open(id)).sort((a, b) => this.game.cost(this.port, a) - this.game.cost(this.port, b))[0] ?? null
  }

  buy(id: UpgradeId, at?: number): boolean {
    if (!this.game.canBuy(this.port, id, at)) return false
    const price = this.game.price(this.port, id)
    this.game.buy(this.port, id, at)
    this.note('buy', id, price)
    return true
  }

  // What a line's card says signing it would add a minute, to the two figures it is shown with, and in which of its three ways it says so.
  more(c: Contract): number { return Number(this.terminal.prospect(c).more.toPrecision(2)) }
  fit(c: Contract): Fit {
    const { more, onTime } = this.terminal.prospect(c)
    return more <= 0 ? 'over' : onTime < PUNCTUAL ? 'tight' : 'fine'
  }
  // What a line brings a minute by the terms on its card, if she leaves on time.
  value(c: Contract): number {
    const { port } = this
    return (((c.unload + c.load) * c.fee * port.worth + c.bonus) * port.appeal * 60) / port.every(c)
  }
  get signable(): Contract[] { return this.port.def.contracts.filter((c) => this.port.canSign(c.id)) }
  sign(c: Contract): boolean {
    const fit = this.fit(c)
    this.game.sign(this.port, c.id)
    this.note('sign', `${c.id} ${fit}`)
    return true
  }
  drop(id: string): void {
    this.game.cancel(this.port, id)
    this.note('drop', id)
  }
  sail(id: string, by: number): boolean {
    const level = (this.port.sailings[id] ?? 1) + by
    if (!SAILINGS[level]) return false
    this.game.setSailings(this.port, id, level)
    this.note('sail', `${id} ${by > 0 ? '+' : '-'}`)
    return true
  }

  // Lets in the ships asking to call that the card does not mark as likely to be late.
  letIn(limit: number, blindly = false): void {
    for (const { id, call } of [...this.terminal.requests]) {
      if (blindly || (this.terminal.fits(call) && this.terminal.load < limit && this.terminal.waiting === 0)) {
        if (this.terminal.accept(id)) this.note('spot', call.ship)
      }
    }
  }
  // Takes a rush job on when the card says there is time (a seventh to spare), or whatever it says.
  dash(blindly = false): void {
    const call = this.terminal.urgent?.call
    if (!call || this.port.urgent) return
    if (!blindly && call.window - this.terminal.reckon(call) < call.window * 0.15) return
    if (this.terminal.hurryIn()) this.note('rush', `x${call.urgent!.times}`)
  }

  get gross(): number { return this.port.rate * 60 + this.game.payroll(this.port) }

  // Things that pay by what is in the boxes or stands in the town, with what each would add a minute by its own card.
  extras(): { what: string; gain: number; price: Price; buy: () => boolean }[] {
    const { game, port } = this
    const boxes = port.contracts.reduce((sum, id) => {
      const c = port.contract(id)
      return sum + ((c.unload + c.load) * c.fee * 60) / port.every(c)
    }, 0) * port.appeal
    const list: ReturnType<Desk['extras']> = GOODS.filter(({ id }) => this.open(id)).map(({ id, pays }) => ({
      what: id, gain: boxes * 0.025 * port.fill(id) * (pays - 1), price: game.price(port, id), buy: () => this.buy(id),
    }))
    if (port.city) {
      for (const kind of LEVEL_KINDS) {
        const price = game.levelPrice(port, kind)
        list.push({ what: `city ${kind}`, gain: this.gross * 0.02, price, buy: () => game.level(port, kind) && (this.note('buy', `city ${kind}`, price), true) })
      }
      return list
    }
    for (const { id } of TOWN) if (this.open(id)) list.push({ what: id, gain: this.gross * 0.01, price: game.price(port, id), buy: () => this.buy(id) })
    return list
  }

  found(works: 'shipyard' | 'repair' | 'navy' | 'ferry'): boolean {
    if (!this.game.canFound(this.port, works)) return false
    const price = this.game.foundPrice(this.port, works)
    if (!this.game.found(this.port, works)) return false
    this.note('buy', works, price)
    return true
  }
  order(berth: number, size: 'feeder' | 'panamax'): boolean {
    const design = { name: '', hull: '#000000', size, engine: 1, fit: 'goods' as const }
    if (this.game.shipPrice(design).cash > this.port.money || !this.game.order(this.port, berth, design)) return false
    this.note('order', size, this.game.shipPrice(design))
    return true
  }
}

export const CHAIN = UPGRADES.map(({ id }) => id)
export const stageOf = (id: UpgradeId) => upgradeOf(id).stage
export const heft = (c: Contract) => CARGO[c.cargo ?? 'goods'].heft
