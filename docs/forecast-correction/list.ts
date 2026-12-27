import { HELD } from './held'
import { port, about } from './ports'
for (const p of HELD) console.error(p.n, p.buy || '-', about(port(p)!))
for (const p of HELD) console.log(p.n, p.stage, p.at, p.buy || '-', 7 + p.n % 5 + (p.buy ? p.buy.length : 0), 20, 45)
