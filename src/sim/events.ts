import { C } from '../style'
import { CUSTOMS, FIRST, GAP, HEARING, RAISE, STORM, STRAY } from './balance/events'
import { ofPurse } from './economy'
import type { Game, Port } from './game'
import { random } from './random'
import type { Call } from './ship'

export interface Choice {
  label: string
  hint: string
  run: () => void
}

export interface PortEvent {
  // Where it is happening. Shown when the player runs more than one port.
  port: Port
  title: string
  body: string
  choices: Choice[]
  fallback: number
  deadline: number
}

// The port the player is at, and who takes in a ship sent there. By the time they answer, the player may have gone on to another.
export interface Site {
  port: Port
  terminal: { enqueue: (call: Call) => void }
  // What the port had as the decision came up, where that was before the game was last closed.
  purse?: number
}

const KINDS = ['storm', 'charter', 'wages', 'customs', 'hearing'] as const
const between = ([a, b]: number[]) => a + random() * (b - a)

// Rare decisions that are worth pulling the player back for. Ignoring one applies its fallback.
export class Events {
  current: PortEvent | null = null
  expires = 0
  private outcome = ''

  // `sites` says where something may come up, or what there is of one port, by its name. When the next decision comes up is the game's to
  // remember (`Game.deciding`).
  constructor(private game: Game, private sites: (port?: string) => Site[], private fast: boolean) {
    const { deciding } = game
    if (fast) deciding.next = Math.min(deciding.next ?? Infinity, game.time + 20)
    deciding.next ??= game.time + between(FIRST)
  }

  get lastOutcome(): string {
    return this.outcome
  }

  announce(text: string): void {
    this.outcome = text
  }

  update(): void {
    const { time: now, deciding } = this.game
    if (this.game.trouble && this.outcome !== this.game.trouble) this.outcome = this.game.trouble
    if (deciding.open && !this.current) this.resume(deciding.open)
    if (this.current) {
      if (now >= this.expires) this.choose(this.current.fallback)
      return
    }
    if (now < deciding.next! || this.game.quiet) return
    // Nothing else is asked of a port in the middle of a rush job: a walkout then would cost the player their stake.
    const sites = this.sites().filter(({ port }) => !port.urgent)
    if (!sites.length) return
    const site = sites[Math.floor(random() * sites.length)]
    const good = [this.charter, this.hearing]
    // A port with La Farola never has to stop for a storm, and the Roman Theatre brings more good news.
    const makers = [
      ...(site.port.boost('farola') ? [] : [this.storm]), this.charter, this.wages, this.customs, this.hearing,
      ...(site.port.boost('teatro') > 1 ? good : []),
    ]
    const make = makers[Math.floor(random() * makers.length)]
    this.ask(make, site)
    this.expires = now + this.current!.deadline
    deciding.open = { kind: KINDS.find((kind) => this[kind] === make)!, port: site.port.def.id, purse: site.port.money, until: this.expires }
  }

  private ask(make: (site: Site) => PortEvent, site: Site): void {
    this.current = make.call(this, site)
    if (site.port.boost('teatro')) this.current.choices.push(this.staged(make, site))
  }

  // The decision the game was closed on comes up again, at the same price and with the time it had left.
  private resume({ kind, port, purse, until }: NonNullable<Game['deciding']['open']>): void {
    const site = this.sites(port).find((one) => one.port.def.id === port)
    const known = KINDS.find((one) => one === kind)
    if (!site || !known) return this.settled()
    this.ask(this[known], { ...site, purse })
    this.expires = until
  }

  private settled(): void {
    this.current = null
    this.game.deciding = { next: this.game.time + (this.fast ? 40 : between(GAP)), open: null }
  }

  choose(index: number): void {
    if (!this.current) return
    this.current.choices[index].run()
    this.settled()
    this.game.save()
  }

  // The way out that the Roman Theatre offers in each event.
  private staged(make: (site: Site) => PortEvent, { port, terminal }: Site): Choice {
    const g = this.game
    if (make === this.storm) {
      return {
        label: 'Sit it out in the theatre', hint: `Only ${STORM.sheltered} seconds lost. No risk.`,
        run: () => {
          port.holdUntil = port.stormUntil = g.time + STORM.sheltered
          this.outcome = 'Everyone sheltered in the theatre. Work goes on.'
        },
      }
    }
    if (make === this.charter) {
      return {
        label: 'Welcome her with a show', hint: `Twice the bonus, and ${STRAY.show.window / 60} minutes to do it.`,
        run: () => {
          terminal.enqueue(this.stray(port, STRAY.show.times, STRAY.show.window))
          this.outcome = 'STORMPETREL is on her way in.'
        },
      }
    }
    if (make === this.wages) {
      return {
        label: 'Offer them theatre seats', hint: 'No raise and no strike.',
        run: () => (this.outcome = 'The dockers took the seats. Wages stay as they are.'),
      }
    }
    if (make === this.customs) {
      return {
        label: 'Ask them to the play', hint: 'The gate keeps its pace, for nothing.',
        run: () => (this.outcome = 'The inspectors loved it. The gate is unaffected.'),
      }
    }
    return {
      label: 'Hold it in the theatre', hint: 'One permit, for nothing.',
      run: () => {
        port.permits++
        this.outcome = 'The council loved the theatre, and issued a permit.'
      },
    }
  }

  // The diverted ship that asks for an unscheduled call.
  private stray(port: Port, times = 1, window = STRAY.window): Call {
    return {
      name: 'STORMPETREL', ship: port.levels.dredge ? 'panamax' : 'feeder', hull: C.berry, unload: STRAY.unload, load: STRAY.load, fee: STRAY.fee,
      bonus: this.strayBonus(port) * times, window, arrivedAt: this.game.time, contract: null, cargo: 'goods',
    }
  }
  // Half as much again as the best line signed here pays. It must not follow from what the port has earned so far: that
  // counts what came in while the game was closed, which follows from the pace of earning, which this would push up.
  private strayBonus = (port: Port): number => {
    const best = Math.max(0, ...port.contracts.map((id) => port.contract(id).bonus))
    return Math.round((STRAY.bonus.base * port.size + STRAY.bonus.ofBest * best) / 10) * 10
  }

  private storm({ port }: Site): PortEvent {
    const g = this.game
    return {
      port,
      title: 'Storm front on the forecast',
      body: 'High wind is due within the minute. Cranes cannot work safely in it.',
      fallback: 0,
      deadline: 60,
      choices: [
        {
          label: 'Secure the cranes',
          hint: `Stop work now for about ${STORM.secured} seconds. No risk.`,
          run: () => {
            port.holdUntil = port.stormUntil = g.time + STORM.secured
            this.outcome = 'Cranes secured. Work resumes after the storm.'
          },
        },
        {
          label: 'Work until it hits',
          hint: `Lose only about ${STORM.risked} seconds, but a 1 in ${Math.round(1 / STORM.chance)} chance of crane damage.`,
          run: () => {
            port.holdUntil = port.stormUntil = g.time + STORM.risked
            if (random() < STORM.chance) {
              const repair = ofPurse(STORM.repair, port.money)
              g.spend(repair, port)
              this.outcome = `A gust caught a boom. Repairs cost $${repair.toLocaleString()}.`
            } else {
              this.outcome = 'The storm passed without damage.'
            }
          },
        },
      ],
    }
  }

  private charter({ port, terminal }: Site): PortEvent {
    const bonus = this.strayBonus(port)
    return {
      port,
      title: 'Unscheduled call requested',
      body: `A diverted ship, the STORMPETREL, asks to discharge ${STRAY.unload} boxes and load ${STRAY.load}. Turn her round in ${STRAY.window / 60} minutes and the line pays a $${bonus.toLocaleString()} bonus. A late departure hurts your reliability.`,
      fallback: 1,
      deadline: 75,
      choices: [
        {
          label: 'Accept the call',
          hint: 'She joins the queue now.',
          run: () => {
            terminal.enqueue(this.stray(port))
            this.outcome = 'STORMPETREL is on her way in.'
          },
        },
        { label: 'Decline', hint: 'Nothing changes.', run: () => (this.outcome = 'The call went to another port.') },
      ],
    }
  }

  private wages({ port }: Site): PortEvent {
    const g = this.game
    return {
      port,
      title: 'Dockers ask for a raise',
      body: 'The union wants better pay. Agreeing raises wages at every port for good. Refusing risks a walkout here.',
      fallback: 0,
      deadline: 90,
      choices: [
        {
          label: 'Agree to the raise',
          hint: `Wages rise by ${Math.round((RAISE.by - 1) * 100)}% for good.`,
          run: () => {
            g.wageLevel *= RAISE.by
            this.outcome = 'The raise is agreed. Work continues.'
          },
        },
        {
          label: 'Refuse',
          hint: `${RAISE.strike.chance * 100}% chance of a ${RAISE.strike.lasts} second strike.`,
          run: () => {
            if (random() < RAISE.strike.chance) {
              port.holdUntil = g.time + RAISE.strike.lasts
              this.outcome = `The dockers have walked out for ${RAISE.strike.lasts} seconds.`
            } else {
              this.outcome = 'The union backed down, for now.'
            }
          },
        },
      ],
    }
  }

  private hearing({ port, purse = port.money }: Site): PortEvent {
    const g = this.game
    const gift = ofPurse(HEARING.gift, purse)
    return {
      port,
      title: 'Council hearing on the port',
      body: 'Residents want the waterfront tidied before the council approves anything more. Pay for a harbour park and it will issue a permit now.',
      fallback: 1,
      deadline: 90,
      choices: [
        {
          label: `Fund the park for $${gift.toLocaleString()}`,
          hint: 'One permit, straight away.',
          run: () => {
            g.spend(gift, port)
            port.permits++
            this.outcome = 'The park is funded. The council has issued a permit.'
          },
        },
        { label: 'Decline', hint: 'Nothing changes.', run: () => (this.outcome = 'The council moved on to other business.') },
      ],
    }
  }

  private customs({ port, purse = port.money }: Site): PortEvent {
    const g = this.game
    const fee = ofPurse(CUSTOMS.fee, purse)
    return {
      port,
      title: 'Customs crackdown',
      body: 'Inspectors are checking every truck. The gate will run at half speed for five minutes unless you pay for extra inspection lanes.',
      fallback: 1,
      deadline: 75,
      choices: [
        {
          label: `Pay $${fee.toLocaleString()}`,
          hint: 'The gate keeps its normal pace.',
          run: () => {
            g.spend(fee, port)
            this.outcome = 'Extra inspectors are on site. The gate is unaffected.'
          },
        },
        {
          label: 'Wait it out',
          hint: 'Half-speed gate for five minutes.',
          run: () => {
            port.gateSlowUntil = g.time + CUSTOMS.slow
            this.outcome = 'The gate is running at half speed.'
          },
        },
      ],
    }
  }
}
