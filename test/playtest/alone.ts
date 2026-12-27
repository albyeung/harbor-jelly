// Players who never hear the advice, nor what a line's card foretells: they measure the advice from outside. They go by what can be seen in the port, by
// prices and by the terms on the cards. `Desk` has nothing else to show them, and the linter keeps the advice out of this file.
import { GOODS, TOWN, type Contract, type UpgradeId } from '../../src/sim/game'
import { CHAIN, type Desk } from './desk'
import { every, id, ignored, shed, since, times, type Mind, type Player } from './mind'

// The berths busier than this are taken to have no room for another line, by whoever goes by that figure alone.
const ROOM_TO_GROW = 0.6

const MOVERS: UpgradeId[] = ['berth', 'crane', 'craneSpeed', 'spreader', 'carrier', 'carrierSpeed', 'trailer', 'yardCrane', 'yardBlock', 'tug']
// Lines taken and let go by somebody who only watches the ships: one more once the port has kept up for a quarter of an hour, the last one gone when it does not.
function unread(desk: Desk, mind: Mind, order: (a: Contract, b: Contract) => number): void {
  const { port, terminal } = desk
  shed(desk, mind, 50)
  if (since(desk, mind) < 900 || port.reliability < 95 || terminal.waiting > 0 || terminal.load > ROOM_TO_GROW) return
  const [next] = desk.signable.sort(order)
  if (next) {
    mind.signedAt[id(desk)] = mind.now
    desk.sign(next)
  } else if (port.def.contracts.some((c) => port.blocker(c.id) === 'Needs dredging')) desk.buy('dredge')
}

export const ALONE: Record<string, Player> = {
  idle: { about: 'Never touches anything. A control, not a way to play.', every: every(3600), alert: 0, answer: ignored, founds: false, look: () => {} },
  cheapest: {
    about: 'Looks every minute. Buys whatever on the quay costs least, and signs the next line on the list once every ship has left on time for a while and none waits.',
    every: every(60), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      unread(desk, mind, (a, b) => desk.port.def.contracts.indexOf(a) - desk.port.def.contracts.indexOf(b))
      times(3, () => { const id = desk.cheapest(CHAIN); return id !== null && desk.buy(id) })
    },
  },
  'by eye': {
    about: 'Looks every minute. While ships wait offshore it buys for the quay whatever costs least of what moves boxes, else what costs least anywhere, goods yard and town too. Signs the richest line by its terms once the port keeps up.',
    every: every(60), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      unread(desk, mind, (a, b) => desk.value(b) - desk.value(a))
      times(3, () => {
        const { port, game, terminal } = desk
        const id = terminal.waiting > 0 ? desk.cheapest(MOVERS) : desk.cheapest([...CHAIN, ...GOODS.map((one) => one.id), ...TOWN.map((one) => one.id)])
        return id !== null && game.canBuy(port, id) && desk.buy(id)
      })
    },
  },
  'by the cards': {
    about: 'Looks every minute. Signs lines by eye. While ships wait it buys for the quay as `by eye` does, else for the goods yard or the town whatever its own card says pays back soonest, and for the quay what costs less than a tenth of that.',
    every: every(60), alert: 0, answer: ignored, founds: true,
    look: (desk, mind) => {
      unread(desk, mind, (a, b) => desk.value(b) - desk.value(a))
      times(3, () => {
        const { port, game, terminal } = desk
        if (terminal.waiting > 0) {
          const mover = desk.cheapest(MOVERS)
          return mover !== null && desk.buy(mover)
        }
        const [best] = desk.extras().sort((a, b) => b.gain / b.price.cash - a.gain / a.price.cash)
        const small = desk.cheapest(CHAIN)
        if (small && (!best || game.cost(port, small) < best.price.cash / 10) && desk.buy(small)) return true
        return best !== undefined && best.price.cash <= port.money && best.buy()
      })
    },
  },
}
