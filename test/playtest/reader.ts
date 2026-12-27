// The desk of somebody who also reads the port's advice, in its own words, and what a line's card says signing it would bring (`UI.lineSays`).
import { GOODS, TOWN, UPGRADES, type Contract, type UpgradeId } from '../../src/sim/game'
import { LEVEL_KINDS, LEVELS, type LevelKind } from '../../src/sim/city'
import { PUNCTUAL, type Terminal } from '../../src/sim/terminal'
import { Desk } from './desk'

export type Advice =
  | { kind: 'buy'; id: UpgradeId; text: string }
  | { kind: 'level'; level: LevelKind; text: string }
  | { kind: 'sign' | 'more' | 'fewer' | 'drop'; line: string; text: string }
  | { kind: 'swap'; line: string; gone: string; text: string }
  | { kind: 'wait' | 'free' | 'none'; text: string }
// What a line's card says of signing it: that it brings more, that it does but ships may leave late, or that the port would be poorer.
export type Fit = 'fine' | 'tight' | 'over'

export class Reader extends Desk {
  override get terminal(): Terminal { return super.terminal as Terminal }

  // What the words ask for, by the names on the cards.
  advice(): Advice {
    const { text } = this.terminal.diagnosis()
    const { port } = this
    const line = (name: string | undefined) => port.def.contracts.find((c) => c.line === name)?.id
    const named = (kind: 'sign' | 'more' | 'fewer' | 'drop', words: RegExp): Advice | null => {
      const id = line(words.exec(text)?.[1])
      return id === undefined ? null : { kind, line: id, text }
    }
    if (/take any berth/.test(text)) return { kind: 'free', text }
    const what = /Buy (.+?)(?: to make room for .+| to swap .+| and then .+| twice)?: /.exec(text)?.[1]
    if (what) {
      const level = port.city && LEVEL_KINDS.find((kind) => LEVELS[kind].name === what)
      if (level) return { kind: 'level', level, text }
      const upgrade = [...UPGRADES, ...GOODS, ...TOWN].find(({ name }) => name === what)
      if (upgrade) return { kind: 'buy', id: upgrade.id, text }
    }
    const [, out, come] = /^Drop (.+) and sign (.+) in its place/.exec(text) ?? []
    const [gone, instead] = [line(out), line(come)]
    if (gone && instead) return { kind: 'swap', line: instead, gone, text }
    return named('sign', /line\. (.+) would fit best/) ?? named('more', /Ask (.+) for more sailings/) ?? named('fewer', /Ask (.+) for fewer sailings/)
      ?? named('drop', /Drop (.+)\./) ?? { kind: /^Save |^Get ships|catch up|^Working|dredger|typhoon|stopped/.test(text) ? 'wait' : 'none', text }
  }

  // What a line's card says signing it would add a minute, to the two figures it is shown with, and in which of its three ways it says so.
  more(c: Contract): number { return Number(this.terminal.prospect(c).more.toPrecision(2)) }
  fit(c: Contract): Fit {
    const { more, onTime } = this.terminal.prospect(c)
    return more <= 0 ? 'over' : onTime < PUNCTUAL ? 'tight' : 'fine'
  }
  protected override says(c: Contract): string { return this.fit(c) }
}
