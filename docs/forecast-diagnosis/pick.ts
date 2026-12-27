import { draw, says, OLD, NEW } from './draw'
for (let n = 1; n <= 40; n++) { const { game, about } = draw(n), a = says(game, OLD), b = says(game, NEW)
  console.log(`${n}`.padStart(3), about.padEnd(72), `old ${Math.round(a.keeps)} ${(a.onTime * 100).toFixed(0)}%  new ${Math.round(b.keeps)} ${(b.onTime * 100).toFixed(0)}%  ${((b.keeps / a.keeps - 1) * 100).toFixed(1)}%${a.piling ? ' piling' : ''}${b.piling && !a.piling ? ' new piling' : ''}`) }
