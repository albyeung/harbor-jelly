import * as THREE from 'three/webgpu'
import { BOX, ball, bar, bulb, chip, cyl, fuse, mat, pane, rbox, slight, torus, waterline } from '../kit'
import { GOODS } from '../sim/balance/goods'
import { CLASSES, ROW_PITCH, deckOf, type ClassId, type ShipClass } from '../sim/layout'
import { C, FINISH } from '../style'
import { LIQUID } from './cargo'
import { bayXs, houseOf, inLine, inTrim, layer, rigFor, shipBody, type Berthing, type Fit } from './ships'

// The seven kinds of ship of the new game, each in three sizes. A container ship and a refrigerated one are the original's; the rest have her hull, her house and her funnel, and between them
// what their own trade needs. Whoever draws one asks here for her measures, and for the places on her where cargo stands.
const TANKER = 0, BULK = 1, COLD = 2, BOXES = 3, COURIER = 4, CARS = 5
const IDS: ClassId[] = ['coaster', 'feeder', 'panamax']
type Measures = [length: number, beam: number, draft: number, freeboard: number, bays: number, rows: number, tiers: number]
const MEASURES: Record<number, Measures[]> = {
  [TANKER]: [[1.24, 0.25, 0.07, 0.08, 0, 0, 0], [1.76, 0.34, 0.09, 0.105, 0, 0, 0], [2.36, 0.46, 0.13, 0.14, 0, 0, 0]],
  [BULK]: [[1.28, 0.25, 0.07, 0.085, 3, 2, 2], [1.8, 0.34, 0.09, 0.11, 4, 3, 2], [2.42, 0.46, 0.13, 0.145, 5, 4, 3]],
  [COURIER]: [[1.02, 0.19, 0.05, 0.07, 2, 1, 1], [1.36, 0.25, 0.06, 0.085, 3, 2, 1], [1.8, 0.32, 0.08, 0.11, 4, 2, 2]],
  [CARS]: [[1.24, 0.27, 0.07, 0.085, 3, 2, 1], [1.74, 0.35, 0.09, 0.11, 5, 3, 1], [2.36, 0.46, 0.13, 0.14, 7, 4, 1]],
  6: [[1.3, 0.28, 0.07, 0.075, 3, 2, 1], [1.86, 0.37, 0.09, 0.095, 5, 3, 1], [2.5, 0.5, 0.13, 0.12, 7, 4, 1]],
}
const TIERS = [[2, 2, 3], [2, 2, 4]] // What a refrigerated ship and a container ship carry on deck, box on box.
export function measures(kind: number, size: number): ShipClass {
  const like = CLASSES[IDS[size]]
  if (kind === COLD || kind === BOXES) return { ...like, tiers: TIERS[kind - COLD][size] }
  const [length, beam, draft, freeboard, bays, rows, tiers] = MEASURES[kind][size]
  return { ...like, length, beam, draft, freeboard, bays, rows, tiers }
}

// Where cargo stands on her: bays along her, rows across, one on another from `floor` up. `loose` says that what lies there is a heap in a hold, `wide` by `deep` and `high`.
export interface Berths { xs: number[]; rows: number; pitch: number; tiers: number; floor: number; hold?: { wide: number; deep: number; high: number } }
export interface TraderBody { spec: ShipClass; body: THREE.Group; berths: Berths; ramp: THREE.Object3D | null; pipes: number; ink: string; paint: { line: THREE.Material; trim: THREE.Material } }

const PAINTS: Record<number, [string, string]> = {
  [TANKER]: [C.navy, C.signalYellow], [BULK]: [C.maroon, C.cream], [COLD]: [C.white, C.teal], [COURIER]: [C.mussel, C.signalYellow], [CARS]: [C.green, C.white], 6: [C.signalRed, C.white],
}
// What her name is written in: white, but for a white ship.
const inkOf = (kind: number): string => (kind === COLD ? C.tealDeep : C.white)
// The lines of the container ships, so that one fleet is told from another.
const LINES: [string, string][] = [[C.signalBlue, C.signalYellow], [C.berry, C.white], [C.tealDeep, C.orange], [C.violet, C.white], [C.orange, C.navy], [C.navy, C.signalRed]]
const paints = new Map<string, { line: THREE.Material; trim: THREE.Material }>()
function painted([line, trim]: [string, string]): { line: THREE.Material; trim: THREE.Material } {
  const key = `${line}|${trim}`
  if (!paints.has(key)) paints.set(key, { line: mat(line, FINISH.hull), trim: mat(trim) })
  return paints.get(key)!
}

// ---------------------------------------------------------------- what stands on their decks

const sum = (from: number, to: number, n: number): number[] => Array.from({ length: n }, (_, k) => from + ((k + 0.5) / n) * (to - from))
const rail = (g: THREE.Group, a: number, b: number, y: number, z: number): void => {
  g.add(slight(bar([a, y + 0.03, z], [b, y + 0.03, z], 0.0022, C.white, 5)))
  for (let x = a; x <= b + 1e-6; x += (b - a) / Math.max(1, Math.round((b - a) / 0.09))) g.add(slight(chip(0.0035, 0.03, 0.0035, C.white, x, y + 0.015, z)))
}

// Where the pipes lie across her: between two tanks, as near her middle as may be.
const amidships = (from: number, to: number, n: number): number => (from + to) / 2 - (n % 2 ? (to - from) / n / 2 : 0)
// Round tanks half sunk in the deck, a gangway along their crowns, and amidships the pipes that the quay takes hold of.
function tanks({ g, from, to, deck, half }: Berthing, n: number, liquid: string): void {
  const pitch = (to - from) / n, r = Math.min(half * 0.86, pitch * 0.46)
  for (const x of sum(from, to, n)) {
    const dome = ball(r, C.white, x, deck - r * 0.12, 0), belt = torus(r * 0.985, 0.0075, liquid, x, deck + r * 0.2, 0)
    belt.rotation.x = Math.PI / 2
    g.add(dome, belt, cyl(r * 1.04, r * 1.07, 0.02, C.steel, x, deck + 0.01, 0, 28), cyl(0.024, 0.028, 0.022, liquid, x, deck + r * 0.88 + 0.006, 0, 14), cyl(0.008, 0.008, 0.03, C.signalYellow, x + 0.02, deck + r * 0.88 + 0.02, 0, 8))
    for (let k = 0; k < 5; k++) { const a = 0.35 + k * 0.2; g.add(slight(bar([x - Math.cos(a) * r * 1.01, deck - r * 0.12 + Math.sin(a) * r * 1.01, 0.012], [x - Math.cos(a + 0.2) * r * 1.01, deck - r * 0.12 + Math.sin(a + 0.2) * r * 1.01, 0.012], 0.0022, C.steel, 5))) }
  }
  const top = deck + r * 0.88 + 0.026
  g.add(chip(to - from - 0.04, 0.005, 0.03, C.gullGrey, (from + to) / 2, top, -0.03), slight(bar([from, top + 0.02, -0.046], [to - 0.04, top + 0.02, -0.046], 0.002, C.white, 5)))
  for (let k = 0; k <= n; k++) g.add(chip(0.008, top - deck, 0.008, C.steel, from + 0.03 + (k / n) * (to - from - 0.08), (top + deck) / 2, -0.03))
  for (const [z, tone] of [[-half * 0.8, liquid], [half * 0.8, C.steel]] as const) g.add(bar([from, deck + 0.016, z], [to, deck + 0.016, z], 0.0065, tone, 8))
  const middle = amidships(from, to, n)
  for (const dx of [-0.028, 0, 0.028]) {
    g.add(bar([middle + dx, deck + 0.034, -half * 0.94], [middle + dx, deck + 0.034, half * 0.94], 0.0055, dx ? C.steel : liquid, 8))
    for (const side of [-1, 1]) { const flange = cyl(0.0095, 0.0095, 0.007, C.signalYellow, middle + dx, deck + 0.034, side * half * 0.94, 10); flange.rotation.x = Math.PI / 2; g.add(flange) }
  }
  g.add(bulb(0.006, C.lampRed, middle, top + 0.03, -0.03))
}

// Holds with their lids rolled aside, and on the two larger sizes a crane of her own between every other pair.
function holds(at: Berthing, xs: number[], hold: { wide: number; deep: number; high: number }): void {
  const { g, deck, half, derrick } = at, { wide, deep, high } = hold
  xs.forEach((x, k) => {
    for (const side of [-1, 1]) g.add(chip(wide + 0.02, high, 0.012, C.cream, x, deck + high / 2, side * (deep / 2 + 0.006)), chip(0.012, high, deep, C.cream, x + side * (wide / 2 + 0.006), deck + high / 2, 0), chip(wide * 0.98, 0.012, (half - deep / 2) * 0.8, C.roofTerracotta, x, deck + high + 0.004, side * (deep / 2 + (half - deep / 2) * 0.55)), chip(wide * 0.98, 0.005, 0.006, C.white, x, deck + high + 0.012, side * (deep / 2 + (half - deep / 2) * 0.55)))
    g.add(chip(wide, 0.004, deep, C.iron, x, deck + 0.004, 0))
    for (const dx of [-0.3, 0, 0.3]) g.add(chip(0.008, high, 0.02, C.steel, x + dx * wide, deck + high / 2, deep / 2 + 0.012))
    if (k % 2 === 1 && xs.length > 3) derrick((x + xs[k - 1]) / 2, deck, 0.05)
  })
}

// Strong boxes behind a fence, a searchlight, water cannon, and lights that turn.
function strongDeck({ g, from, to, deck, half }: Berthing): void {
  g.add(chip(to - from, 0.004, half * 1.6, C.slate, (from + to) / 2, deck + 0.002, 0))
  for (const side of [-1, 1]) { rail(g, from, to, deck, side * half * 0.86); g.add(chip(to - from, 0.004, 0.012, C.signalYellow, (from + to) / 2, deck + 0.005, side * half * 0.76)) }
  for (const [x, z] of [[to - 0.02, -half * 0.5], [to - 0.02, half * 0.5]] as const) g.add(cyl(0.012, 0.014, 0.024, C.steel, x, deck + 0.012, z, 12), bar([x, deck + 0.03, z], [x + 0.05, deck + 0.05, z], 0.006, C.signalRed, 8))
  g.add(cyl(0.004, 0.005, 0.12, C.steel, from + 0.02, deck + 0.06, 0, 8), bulb(0.011, C.lampAmber, from + 0.02, deck + 0.126, 0), ball(0.014, C.signalBlue, from + 0.02, deck + 0.108, 0))
}

// A house for cars from stem to stern, with a roof to park on.
function garage({ g, deck, half }: Berthing, spec: ShipClass, high: number, bays: number[]): void {
  const { length, beam } = spec, back = -length / 2
  const shape = waterline(length * 0.93, beam - 0.004)
  const shift = (mesh: THREE.Mesh): THREE.Mesh => { mesh.position.x = -length * 0.026; return mesh }
  g.add(shift(layer(shape, high * 0.46, 0.008, deck - 0.004, inLine(chip(1, 1, 1, C.navy)).material as THREE.Material)), shift(layer(shape, high * 0.5, 0.012, deck + high * 0.47, mat(C.white, FINISH.hull))), shift(layer(shape, 0.012, 0.003, deck + high * 0.46, inTrim(chip(1, 1, 1, C.white)).material as THREE.Material, 0.0135)))
  const floors = Math.max(2, Math.round(high / 0.085))
  // Her side draws in towards the stern, and the windows with it.
  const l = length * 0.465, side0 = half - 0.002
  for (let k = 0; k < floors; k++) for (const x of sum(-length * 0.43, length * 0.12, Math.round(length * 7))) for (const side of [-1, 1]) {
    const y = deck + ((k + 0.62) / floors) * high, at = side0 - side0 * 0.2 * Math.max(0, (0.35 * l - (x + length * 0.026)) / (1.35 * l))
    if (Math.abs(y - deck - high * 0.47) > 0.02) g.add(pane(0.034, 0.012, 0.004, x, y, side * (at + (y > deck + high * 0.47 ? 0.0115 : 0.0075)), k % 2 === 1))
  }
  const roof = deck + high * 0.97 + 0.012
  g.add(shift(layer(waterline(length * 0.9, beam - 0.03), 0.004, 0.001, roof, mat(C.slate))))
  for (const x of bays) for (const side of [-1, 1]) g.add(chip(0.1, 0.0015, 0.004, C.white, x + 0.098, roof + 0.006, side * half * 0.02))
  for (const side of [-1, 1]) rail(g, back + 0.12, length * 0.16, roof, side * half * 0.8)
  for (const x of sum(back + 0.1, length * 0.2, 4)) g.add(cyl(0.009, 0.011, 0.026, C.white, x, roof + 0.013, half * 0.66, 10), ball(0.0105, C.white, x, roof + 0.027, half * 0.66))
}
// The ramp at her stern, hinged at its top edge and let down onto the quay behind her.
function ramp(size: number): THREE.Group {
  const g = new THREE.Group(), [long, wide] = [[0.26, 0.11], [0.3, 0.13], [0.36, 0.15]][size]
  g.add(rbox(long, 0.012, wide, C.steel, -long / 2, 0, 0, 0.004), ...[-1, 1].map((z) => chip(long, 0.02, 0.008, C.signalYellow, -long / 2, 0.008, z * wide / 2)))
  for (let k = 1; k < 7; k++) g.add(chip(0.006, 0.003, wide * 0.86, C.iron, (-long * k) / 7, 0.0075, 0))
  return fuse(g)
}

// A long open deck, laid with timber, and two great cranes along her far side.
function openDeck({ g, from, to, deck, half }: Berthing, size: number): void {
  g.add(chip(to - from, 0.006, half * 1.72, C.timber, (from + to) / 2, deck + 0.003, 0))
  for (let k = 0; k <= Math.round((to - from) / 0.12); k++) g.add(chip(0.012, 0.004, half * 1.72, C.timberDark, from + k * 0.12, deck + 0.0065, 0))
  for (const side of [-1, 1]) rail(g, from, to, deck, side * half * 0.92)
  const tall = [0.3, 0.42, 0.56][size], stout = [0.02, 0.026, 0.034][size]
  for (const [x, way] of [[from + (to - from) * 0.16, 1], [from + (to - from) * 0.9, -1]] as const) {
    const z = -half * 0.72, top = deck + tall, reach = (to - from) * 0.36
    g.add(cyl(stout, stout * 1.3, tall * 0.55, C.signalYellow, x, deck + tall * 0.275, z, 16), cyl(stout * 1.5, stout * 1.5, 0.02, C.iron, x, deck + tall * 0.55, z, 16), rbox(stout * 3.6, stout * 2.4, stout * 3, C.white, x - way * stout * 0.6, deck + tall * 0.55 + stout * 1.6, z, 0.01), pane(0.006, stout * 1.2, stout * 2.2, x + way * stout * 1.25, deck + tall * 0.55 + stout * 1.8, z))
    for (const dz of [-1, 1]) g.add(bar([x, deck + tall * 0.6, z + dz * stout], [x + way * reach, top, z + dz * stout * 0.4], 0.008, C.signalYellow, 8), bar([x - way * stout, deck + tall * 0.66, z + dz * stout], [x - way * stout, top + 0.03, z], 0.006, C.signalYellow, 8))
    for (let k = 1; k < 6; k++) g.add(slight(bar([x + way * reach * (k / 6), deck + tall * (0.6 + 0.4 * (k / 6)), z - stout * (1 - k / 10)], [x + way * reach * ((k + 0.7) / 6), deck + tall * (0.6 + 0.4 * ((k + 0.7) / 6)), z + stout * (1 - k / 10)], 0.004, C.signalYellow, 6)))
    g.add(slight(bar([x - way * stout, top + 0.03, z], [x + way * reach, top, z], 0.0024, C.iron, 5)), slight(bar([x + way * reach, top, z], [x + way * reach, deck + tall * 0.62, z], 0.0024, C.iron, 5)), rbox(0.03, 0.03, 0.03, C.signalRed, x + way * reach, deck + tall * 0.6, z, 0.006), bulb(0.007, C.lampRed, x - way * stout, top + 0.036, z))
  }
}

// ---------------------------------------------------------------- the ships

// A copy of a ship of this kind and size. `good` is what she is best known by just now, and `line` tells one fleet from the next. A name picks her design where there are several.
export function trader(kind: number, size: number, good: number, line: number, name: string): TraderBody {
  const spec = measures(kind, size), deck = deckOf(spec), { length, beam } = spec
  const paint = painted(kind === BOXES ? LINES[line % LINES.length] : PAINTS[kind])
  if (kind === COLD || kind === BOXES) {
    const rig = rigFor(CLASSES[IDS[size]], name)
    const body = shipBody(CLASSES[IDS[size]], rig, paint)
    return { spec, body, berths: { xs: bayXs(CLASSES[IDS[size]], rig.plan), rows: spec.rows, pitch: ROW_PITCH, tiers: spec.tiers, floor: deck }, ramp: null, pipes: 0, ink: inkOf(kind), paint }
  }
  const back = -length / 2, deckhouse = back + 0.12 + houseOf(CLASSES[IDS[size]]), fore = length * [0.34, 0.35, 0.36][size]
  const stowed = (from: number, to: number): number[] => sum(from, to, spec.bays)
  const fit: Fit = { key: `${kind}|${size}|${kind === TANKER ? good : 0}`, age: size === 0 ? 1 : 2, high: [0.17, 0.22, 0.3][size], fore, deck: () => {} }
  let berths: Berths = { xs: [], rows: 0, pitch: ROW_PITCH, tiers: 0, floor: deck }, hang: THREE.Object3D | null = null
  if (kind === TANKER) {
    fit.deck = (at) => tanks(at, [3, 4, 4][size], LIQUID[GOODS[good]?.id] ?? C.steel)
  } else if (kind === BULK) {
    const [from, to] = [deckhouse, fore - 0.03], hold = { wide: ((to - from) / spec.bays) * 0.76, deep: beam * 0.62, high: [0.03, 0.036, 0.046][size] }
    berths = { xs: stowed(from, to), rows: spec.rows, pitch: Math.min(ROW_PITCH, hold.deep / spec.rows), tiers: spec.tiers, floor: deck + 0.006, hold }
    fit.deck = (at) => holds(at, berths.xs, hold)
  } else if (kind === COURIER) {
    Object.assign(fit, { bow: true, fore: length * 0.12, high: [0.12, 0.15, 0.19][size] })
    berths = { xs: stowed(back + 0.24, fit.fore - 0.03), rows: spec.rows, pitch: 0.085, tiers: spec.tiers, floor: deck + 0.004 }
    fit.deck = strongDeck
  } else if (kind === CARS) {
    const high = [0.17, 0.24, 0.33][size]
    Object.assign(fit, { bow: true, fore: length * 0.21, high: high + 0.075, roof: high })
    berths = { xs: stowed(back + 0.24, fit.fore - 0.02), rows: spec.rows, pitch: 0.085, tiers: 1, floor: deck + high * 0.97 + 0.018 }
    fit.deck = (at) => garage(at, spec, high, berths.xs)
    hang = ramp(size)
    hang.position.set(back + 0.02, deck + 0.02, -beam * 0.22)
  } else {
    Object.assign(fit, { bow: true, fore: length * 0.3, high: [0.17, 0.22, 0.29][size] })
    berths = { xs: stowed(back + 0.24, fit.fore - 0.04), rows: spec.rows, pitch: 0.098, tiers: spec.tiers, floor: deck + 0.008 }
    fit.deck = (at) => openDeck(at, size)
  }
  const body = shipBody(spec, { ...rigFor(spec), funnel: kind % 3 }, paint, fit)
  if (hang) body.add(hang)
  return { spec, body, berths, ramp: hang, pipes: amidships(deckhouse, fore, [3, 4, 4][size]), ink: inkOf(kind), paint }
}
export const slotAt = ({ xs, rows, pitch, floor }: Berths, col: number, tier: number, at = new THREE.Vector3()): THREE.Vector3 =>
  at.set(xs[Math.floor(col / rows)], floor + BOX.h * (tier + 0.5), ((col % rows) - (rows - 1) / 2) * pitch)
