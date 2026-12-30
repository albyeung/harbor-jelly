// Takes the planner's pictures from the very models that are seen in the port: every kind of ship with something on her, every good as it is stacked, and what each part of the port is known by.
// Run by `npm run portraits`, whenever one of those models changes, and never by the game itself.
import * as THREE from 'three/webgpu'
import { cyl, fuse, rbox } from '../kit'
import { cargoMesh, heap } from '../models/cargo'
import { gantryFrame, quayCrane, spreader } from '../models/cranes'
import { COLD, CUSTOMS, FIRE, GUARDS, PACKERS, SHEDS, TANKS, loco, piece } from '../models/parts'
import { slotAt, trader } from '../models/traders'
import { barrier, booth, tug } from '../models/vehicles'
import { GOODS } from '../sim/balance/goods'
import { PARTS } from '../sim/balance/parts'
import { SHIPS } from '../sim/balance/ships'
import { studio, type Pose } from '../studio'
import { C } from '../style'
import { COLS, GAS, PART, ROWS, SHIP_ROWS, TILE } from './pictures'

const at = <T extends THREE.Object3D>(object: T, x = 0, y = 0, z = 0): T => {
  object.position.set(x, y, z)
  return object
}
const group = (...objects: THREE.Object3D[]) => new THREE.Group().add(...objects)

// A ship as she comes in: with the first of the goods that her kind carries, and a colour of her own.
function laden(kind: number): THREE.Group {
  const good = GOODS.findIndex(({ ship }) => ship === kind), { body, berths } = trader(kind, 1, good, kind, ''), it = group(body)
  if (berths.hold) for (const x of berths.xs) {
    const one = at(heap(good), x, berths.floor)
    one.scale.set(berths.hold.wide, berths.hold.high * 1.6, berths.hold.deep)
    it.add(one)
  } else for (let col = 0; col < berths.xs.length * berths.rows; col++) for (let tier = 0; tier < berths.tiers; tier++) it.add(at(cargoMesh(good), ...slotAt(berths, col, tier).toArray()))
  return it
}
const crane = () => {
  const { frame, boom } = quayCrane(1, C.signalRed)
  return group(frame, boom)
}
const good = (id: string) => GOODS.findIndex((one) => one.id === id)
const stack = () => {
  const it = group(gantryFrame(1), at(spreader(), 0, 0.42, -1.2))
  for (const [k, id] of ['gadgets', 'clothes', 'fireworks', 'medicine', 'clothes', 'gadgets'].entries()) it.add(at(cargoMesh(good(id)), 0, 0.075 + 0.082 * Math.floor(k / 3), -1.35 + (k % 3) * 0.13))
  return it
}
const PLACES: Record<number, () => THREE.Object3D> = {
  0: tug, 1: crane, 2: stack, [TANKS]: () => group(piece(TANKS, 0), piece(TANKS, 1)), [SHEDS]: () => piece(SHEDS, 0), [COLD]: () => piece(COLD, 0), [GUARDS]: () => piece(GUARDS, 0),
  [FIRE]: () => piece(FIRE, 0), [PACKERS]: () => piece(PACKERS, 0), [CUSTOMS]: () => piece(CUSTOMS, 0), 10: () => loco(false), 11: () => group(booth(), at(barrier(), 0.1, 0, 0.1)),
}
const can = () => fuse(group(
  rbox(0.15, 0.17, 0.06, C.signalRed, 0, 0.085, 0, 0.02), rbox(0.09, 0.02, 0.03, C.signalRed, -0.015, 0.205, 0, 0.008), rbox(0.02, 0.035, 0.03, C.signalRed, -0.05, 0.185, 0, 0.006),
  rbox(0.02, 0.035, 0.03, C.signalRed, 0.02, 0.185, 0, 0.006), cyl(0.013, 0.016, 0.05, C.iron, 0.058, 0.19), rbox(0.09, 0.07, 0.066, C.signalYellow, 0, 0.085, 0, 0.01),
))

const { take, url } = await studio(TILE, COLS, ROWS)
const place = (n: number): [number, number] => [n % COLS, SHIP_ROWS + Math.floor(n / COLS)]
for (const kind of SHIPS.keys()) await take(laden(kind), { reach: ({ x, y }) => Math.max(x * 0.265, y * 0.58), from: [0.2, 0.22, 0.95] }, (kind * 2) % COLS, Math.floor((kind * 2) / COLS), 2)
const close: Pose = { reach: ({ x, y, z }) => Math.max(y * 1.02 + z * 0.3, x * 0.96 + z * 0.3) * 0.54, from: [0.34, 0.34, 0.88] }
for (const k of GOODS.keys()) await take(group(cargoMesh(k)), close, ...place(k))
// Cranes are seen more from the side, where they reach out to, and what is all legs or long and low is taken nearer.
const POSES: Record<number, Pose> = {
  1: { reach: ({ y }) => y * 0.6, from: [0.78, 0.26, 0.58] }, 2: { reach: ({ y }) => y * 0.84, from: [0.72, 0.3, 0.62] }, 10: { reach: ({ x }) => x * 0.5, from: [0.5, 0.3, 0.81] }, 11: { reach: ({ y }) => y * 0.98, from: [0.42, 0.3, 0.86] },
}
for (const k of PARTS.keys()) await take(PLACES[k](), POSES[k] ?? close, ...place(PART + k))
await take(can(), close, ...place(GAS))
;(window as unknown as { sheet: string }).sheet = url()
