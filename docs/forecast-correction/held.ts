// The ports kept back: nine, none of them looked at before, each as it is and after two purchases. Set down before any was played.
import { port, type Plan, type Stage } from './ports'
const WANT: [Stage, string, string, string][] = [
  ['healthy', 'sound', 'truckLoad', 'line'], ['healthy', 'rotterdam', 'yardSpreader', 'trailer'], ['healthy', 'portland', 'truckLoad', 'yardCrane'], ['healthy', 'gulfport', 'craneSpeed', 'line'],
  ['late', 'yokohama', 'truckLoad', 'yardCrane'], ['late', 'yokohama', 'yardSpreader', 'line'], ['late', 'losangeles', 'truckLoad', 'gate'], ['late', 'shanghai', 'yardSpreader', 'line'], ['late', 'bergen', 'truckLoad', 'trailer'],
]
// The first port from its number on (201, 202, … then ten on) at which both can still be bought. Nothing is foretold here.
export const HELD: Plan[] = WANT.flatMap(([stage, at, ...buys], k) => { let n = 201 + k
  while (!buys.every((buy) => port({ n, stage, at, buy }))) n += 10
  return ['', ...buys].map((buy) => ({ n, stage, at, buy })) })
