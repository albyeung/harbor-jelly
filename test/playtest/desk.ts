// What someone at the screen can see of a port, and what they can press, without the advice and without what a line's card foretells of signing it.
// Nothing here looks past the interface. Whoever goes by the advice as well sits at a `Reader` (`reader.ts`).
import { CARGO, GOODS, GOODS_SHARE, SAILINGS, TOWN, TOWN_PAYS, UPGRADES, upgradeOf, type Contract, type Port, type Price, type UpgradeId } from '../../src/sim/game'
import { CITY_PAYS, LEVEL_KINDS } from '../../src/sim/city'
import type { Terminal } from '../../src/sim/terminal'
import type { Play } from '../harness'

// What can be seen of a port at work: how busy its berths are, who waits, who asks to call.
export type Sight = Pick<Terminal, 'load' | 'waiting' | 'requests' | 'fits' | 'accept' | 'urgent' | 'reckon' | 'hurryIn'>

export class Desk {
  constructor(protected readonly play: Play, readonly port: Port, private note: (kind: string, what: string, price?: Price) => void) {}

  get game() { return this.play.game }
  get onScreen(): boolean { return this.play.terminal.port === this.port }
  // Only the port on screen has cranes and a queue to look at.
  get terminal(): Sight {
    if (!this.onScreen) throw new Error(`${this.port.def.name} is not on screen`)
    return this.play.terminal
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

  // What a line brings a minute by the terms on its card, if she leaves on time.
  value(c: Contract): number {
    const { port } = this
    return (((c.unload + c.load) * c.fee * port.worth + c.bonus) * port.appeal * 60) / port.every(c)
  }
  get signable(): Contract[] { return this.port.def.contracts.filter((c) => this.port.canSign(c.id)) }
  // What its card says, for whoever reads it.
  protected says(_: Contract): string { return '' }
  sign(c: Contract): boolean {
    const says = this.says(c)
    this.game.sign(this.port, c.id)
    this.note('sign', says ? `${c.id} ${says}` : c.id)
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
      what: id, gain: boxes * GOODS_SHARE * port.fill(id) * (pays - 1), price: game.price(port, id), buy: () => this.buy(id),
    }))
    if (port.city) {
      for (const kind of LEVEL_KINDS) {
        const price = game.levelPrice(port, kind)
        list.push({ what: `city ${kind}`, gain: this.gross * CITY_PAYS, price, buy: () => game.level(port, kind) && (this.note('buy', `city ${kind}`, price), true) })
      }
      return list
    }
    for (const { id } of TOWN) if (this.open(id)) list.push({ what: id, gain: this.gross * TOWN_PAYS, price: game.price(port, id), buy: () => this.buy(id) })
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
