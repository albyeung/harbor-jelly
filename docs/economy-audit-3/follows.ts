// Does the advice follow a change of balance by itself? The same port is asked what to do next with the numbers as they are, and then with one of
// them changed in the running program. Nothing is told that anything has changed. Prints what it says each time.
import '../../test/playtest/browser'
import { GOODS, TOWN, UPGRADES, type UpgradeId } from '../../src/sim/game'
import { Advisor } from '../../src/sim/advice'
import { begin } from '../../test/playtest/session'

const list = [...UPGRADES, ...GOODS, ...TOWN] as unknown as { id: UpgradeId; cost: (n: number) => number }[]
for (const seed of [1, 2, 3]) for (const minutes of [20, 90]) {
  const { play, second } = begin({ hours: 'always', length: 0, player: 'advice', seed })
  play.run(minutes * 60, second)
  const { game } = play
  const [port] = game.owned
  const said = () => {
    const choice = new Advisor(game, port).choose()
    if (!choice) return 'nothing'
    const { plan: { steps, gain, price }, save } = choice
    const names = steps.map((s) => ('id' in s ? s.id : 'line' in s ? `${s.do} ${s.line}` : s.kind)).join(' + ')
    return `${names} (+$${Math.round(gain * 60)} a minute for $${Math.round(price.cash)}${save ? ', to save for' : ''})`
  }
  const plain = said()
  console.log(`seed ${seed}, ${minutes} min\n   as it is               ${plain}`)
  const step = new Advisor(game, port).choose()?.plan.steps.find((s) => s.do === 'buy') as { id: UpgradeId } | undefined
  const one = list.find(({ id }) => id === step?.id)
  if (one) {
    const { cost } = one
    one.cost = (n) => cost(n) * 20
    console.log(`   ${one.id} 20 times dearer   ${said()}`)
    one.cost = cost
  }
  const { contracts } = port.def as unknown as { contracts: { fee: number; bonus: number }[] }
  const was = contracts.map(({ fee, bonus }) => ({ fee, bonus }))
  for (const c of contracts) Object.assign(c, { fee: c.fee * 0.02, bonus: c.bonus * 0.02 })
  console.log(`   lines pay a fiftieth   ${said()}`)
  contracts.forEach((c, i) => Object.assign(c, was[i]))
  console.log(`   put back               ${said() === plain ? 'the same as at first' : 'DIFFERENT'}`)
}
