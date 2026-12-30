import * as THREE from 'three/webgpu'
import { BLOCK, BOX, TERMINAL_X0, TERMINAL_X1, ball, bar, bulb, chip, cone, cyl, fuse, pane, prism, rand, rbox, slab, slight, torus } from '../kit'
import { BERTH_X, GROUND_Y, TUG_QUAY } from '../sim/layout'
import { BLOCK_PITCH, YARD, blockCenter } from '../sim/yard'
import { C } from '../style'
import { storey } from './goods'

// The land side of the new game: what each of a port's parts looks like, one piece for every point put into it, so that a port shows what it is made of. A piece stands about its own middle
// at ground level, and `where` says where that is. The cold rooms, the packers and the guards have the original's fine houses of eight steps.
export const YARD_PART = 2, TANKS = 3, SHEDS = 4, COLD = 5, GUARDS = 6, FIRE = 7, PACKERS = 8, CUSTOMS = 9, TRAINS = 10, GATE = 11
export const SHOWN = 8 // Pieces a part has. More points than that show in its machines, or not at all.

// Where goods stand while they are here: blocks of the original's yard, in the order they open, with so many rows back from the road.
export interface LotPlan { part: number; blocks: number[]; every: number; rows: number; tiers: number }
export type LotId = 'yard' | 'sheds' | 'cold' | 'vault'
export const LOTS: Record<LotId, LotPlan> = {
  yard: { part: YARD_PART, blocks: [4, 3, 2], every: 2, rows: 7, tiers: 3 },
  sheds: { part: SHEDS, blocks: [8, 9, 7], every: 2, rows: 3, tiers: 3 },
  cold: { part: COLD, blocks: [6], every: 9, rows: 6, tiers: 2 },
  vault: { part: CUSTOMS, blocks: [10], every: 9, rows: 2, tiers: 2 },
}
export const lotBack = (rows: number): number => YARD.rowZ0 - (rows - 1) * YARD.rowPitch - BOX.w / 2

// ---------------------------------------------------------------- small things

const X = Math.PI / 2
const H = GROUND_Y
const many = <T,>(n: number, make: (k: number) => T | T[]): T[] => Array.from({ length: n }, (_, k) => make(k)).flat() as T[]
const paint = (w: number, d: number, color: string, x: number, z: number, y = 0.0012): THREE.Mesh => slight(chip(w, 0.0016, d, color, x, y, z))
const someone = (x: number, z: number, coat: string, y = 0): THREE.Object3D[] => [cyl(0.008, 0.011, 0.036, coat, x, y + 0.018, z, 8), ball(0.0085, C.skinTan, x, y + 0.044, z), cyl(0.0095, 0.0098, 0.006, C.signalYellow, x, y + 0.051, z, 8)]
const bush = (x: number, z: number, r = 0.024): THREE.Object3D[] => [ball(r, C.leaf, x, r * 0.8, z), ball(r * 0.76, C.leafLight, x + r * 0.7, r * 0.7, z + r * 0.4)]
const lamp = (x: number, z: number, h = 0.3): THREE.Object3D[] => [slight(cyl(0.004, 0.006, h, C.iron, x, h / 2, z, 8)), slight(chip(0.036, 0.006, 0.008, C.iron, x, h, z + 0.008)), bulb(0.008, C.lampWarm, x, h - 0.007, z + 0.012)]
const flag = (color: string, x: number, y: number, z: number, h = 0.2): THREE.Object3D[] => [slight(cyl(0.0035, 0.0045, h, C.rope, x, y + h / 2, z, 6)), chip(0.075, 0.046, 0.005, color, x + 0.041, y + h - 0.028, z)]
// A roof of two slopes along x, with rows of tiles and a ridge.
function gable(w: number, d: number, high: number, color: string, ridge: string, y: number): THREE.Object3D[] {
  const roof = prism([[-d / 2 - 0.018, 0], [0, high], [d / 2 + 0.018, 0], [d / 2 + 0.018, 0.012], [0, high + 0.014], [-d / 2 - 0.018, 0.012]], w + 0.022, color, 0.003)
  const end = prism([[-d / 2 + 0.004, 0], [0, high], [d / 2 - 0.004, 0]], w - 0.008, C.cream, 0.002)
  for (const part of [roof, end]) { part.rotation.y = X; part.position.y = y }
  const n = Math.round(w / 0.034), lean = Math.atan2(high, d / 2), long = Math.hypot(high, d / 2)
  return [roof, end, rbox(w + 0.026, 0.014, 0.02, ridge, 0, y + high + 0.014, 0, 0.006), ...many(n, (k) => { const rib = slight(chip(0.006, 0.005, long * 0.98, ridge, ((k + 0.5) / n - 0.5) * w, y + high / 2 + 0.014, d / 4)); rib.rotation.x = lean; return rib })]
}

// ---------------------------------------------------------------- tanks

const TANK: [x: number, z: number, r: number, h: number][] = [
  [-1.0, -1.36, 0.2, 0.3], [-0.52, -1.36, 0.2, 0.3], [-1.24, -1.0, 0.13, 0.2], [-0.04, -1.36, 0.2, 0.34], [-0.9, -1.0, 0.13, 0.2], [0.44, -1.36, 0.2, 0.34], [-0.56, -1.0, 0.13, 0.2], [0.92, -1.36, 0.2, 0.38],
]
const TANK_X = (blockCenter(0) + blockCenter(1)) / 2
// Where the lorries draw up to be filled, and the tanks themselves for whoever shows how full they are.
export const LOADING = [0.15, 0.55, 0.95].map((x) => TANK_X + x - 0.02)
export const TANK_SPOTS = TANK.map(([x, z, r, h]) => ({ x: TANK_X + x, z, r, h }))
function tank(k: number): THREE.Object3D[] {
  const [, , r, h] = TANK[k]
  const steps = many(13, (i) => { const a = 0.5 + i * 0.16; return slight(chip(0.022, 0.004, 0.017, C.steel, Math.cos(a) * (r + 0.011), 0.02 + (i / 12) * (h - 0.02), Math.sin(a) * (r + 0.011))) })
  const dome = ball(r * 0.995, C.white, 0, h - 0.004, 0)
  dome.scale.y = 0.2
  return [
    cyl(r + 0.035, r + 0.045, 0.014, C.concrete, 0, 0.007, 0, 32), cyl(r, r, h, C.white, 0, h / 2 + 0.01, 0, 32), dome, slight(torus(r + 0.001, 0.0045, C.steel, 0, h + 0.006, 0)).rotateX(X),
    ...[0.33, 0.66].map((y) => slight(cyl(r + 0.0018, r + 0.0018, 0.004, C.gullGrey, 0, h * y, 0, 32))), ...steps,
    ...many(16, (i) => { const a = (i / 16) * Math.PI * 2; return slight(chip(0.003, 0.026, 0.003, C.steel, Math.cos(a) * (r - 0.006), h + 0.018, Math.sin(a) * (r - 0.006))) }), slight(torus(r - 0.006, 0.0022, C.steel, 0, h + 0.031, 0)).rotateX(X),
    cyl(0.018, 0.02, 0.02, C.signalRed, 0, h + r * 0.2, 0, 12), bulb(0.007, C.lampRed, r * 0.5, h + 0.044, 0), bar([-r * 0.5, 0.022, r * 0.86], [-r * 0.5, 0.022, r + 0.07], 0.007, C.signalYellow, 8), cyl(0.012, 0.012, 0.012, C.signalRed, -r * 0.5, 0.04, r + 0.04, 10),
  ]
}
// A roof over the road's edge with an arm for each lorry, and a rack of pipes from it to the tanks.
function rack(): THREE.Object3D[] {
  const z = -0.86
  return [
    ...[-0.02, 0.34, 0.74, 1.14].flatMap((x) => [rbox(0.018, 0.24, 0.018, C.white, x, 0.12, z, 0.004)]), rbox(1.22, 0.014, 0.14, C.signalRed, 0.56, 0.246, z + 0.03, 0.005), chip(1.23, 0.02, 0.006, C.white, 0.56, 0.244, z + 0.101),
    ...[0.15, 0.55, 0.95].flatMap((x) => [cyl(0.012, 0.012, 0.09, C.steel, x, 0.195, z + 0.05, 10), bar([x, 0.21, z + 0.05], [x, 0.21, z - 0.03], 0.007, C.signalYellow, 8), rbox(0.05, 0.07, 0.03, C.enamel, x + 0.09, 0.035, z, 0.006), chip(0.03, 0.02, 0.004, C.glass, x + 0.09, 0.05, z + 0.016), bulb(0.007, C.lampWarm, x, 0.236, z + 0.08)]),
    ...[-0.012, 0.004, 0.02].map((dy, i) => bar([-1.3, 0.05 + dy, -1.14], [1.2, 0.05 + dy, -1.14], 0.0065, [C.iron, C.signalRed, C.maroon][i], 8)), ...many(7, (k) => slight(chip(0.01, 0.075, 0.03, C.steel, -1.2 + k * 0.4, 0.037, -1.145))), ...[0.35, 0.75].map((x) => bar([x, 0.054, -1.14], [x, 0.054, z], 0.0065, C.steel, 8)),
  ]
}

// ---------------------------------------------------------------- sheds

const WALLS = [C.ochre, C.cream, C.faluRed, C.mint, C.clay, C.paleBlue, C.ochre, C.cream]
const DOORS = [C.tealDeep, C.signalBlue, C.navy, C.faluRed, C.tealDeep, C.navy, C.maroon, C.tealDeep]
const SHED_X = [3, 4, 2, 5, 1, 6, 0, 7].map((i) => blockCenter(7) - 0.4 + i * 0.506)
function shed(k: number): THREE.Object3D[] {
  const [w, d, h, wall, door] = [0.47, 0.42, 0.21, WALLS[k], DOORS[k]], front = d / 2
  return [
    rbox(w, h, d, wall, 0, h / 2, 0, 0.008), rbox(w + 0.014, 0.024, d + 0.014, C.stone, 0, 0.012, 0, 0.005), ...gable(w, d, 0.1, C.roofTerracotta, C.roofTile, h),
    ...[-0.115, 0.115].flatMap((x) => [chip(0.17, 0.145, 0.006, C.ink, x, 0.085, front + 0.001), rbox(0.076, 0.14, 0.01, door, x - 0.05, 0.083, front + 0.006, 0.003), rbox(0.076, 0.14, 0.01, door, x + 0.05 + (k % 2) * 0.03, 0.083, front + 0.006, 0.003), slight(chip(0.2, 0.007, 0.012, C.iron, x, 0.16, front + 0.008)), ...[-1, 1].flatMap((side) => many(3, (i) => slight(chip(0.068, 0.0025, 0.012, C.cream, x + side * 0.05 + (side > 0 ? (k % 2) * 0.03 : 0), 0.045 + i * 0.036, front + 0.0065))))]),
    chip(w, 0.008, 0.05, C.roofTile, 0, 0.187, front + 0.022), ...[-0.2, 0, 0.2].map((x) => slight(bar([x, 0.186, front + 0.044], [x, 0.16, front], 0.003, C.iron, 5))),
    ...[-0.21, 0, 0.21].map((x) => bulb(0.0065, C.lampWarm, x, 0.178, front + 0.03)), ...many(3, (i) => pane(0.055, 0.03, 0.005, -0.15 + i * 0.15, h + 0.024, front + 0.012 - 0.013, i === 1)),
    cyl(0.026, 0.026, 0.02, C.steel, 0.1, h + 0.11, -0.04, 14), cone(0.028, 0.014, C.steel, 0.1, h + 0.127, -0.04, 14), ...(k % 2 ? [...someone(-0.02, front + 0.05, C.signalBlue)] : [rbox(0.06, 0.012, 0.05, C.timber, 0.01, 0.006, front + 0.05, 0.003), rbox(0.05, 0.034, 0.042, C.cobble, 0.01, 0.03, front + 0.05, 0.01)]),
  ]
}

// ---------------------------------------------------------------- customs: a stone house with a clock, and what it grows

const customs: (() => THREE.Object3D[])[] = [
  () => [ // The hall, with columns before its door.
    rbox(0.44, 0.22, 0.3, C.cream, 0, 0.11, 0, 0.006), rbox(0.46, 0.022, 0.32, C.stone, 0, 0.011, 0, 0.004), rbox(0.47, 0.016, 0.33, C.stone, 0, 0.222, 0, 0.004), rbox(0.44, 0.02, 0.3, C.cream, 0, 0.238, 0, 0.005),
    ...many(4, (k) => [cyl(0.0105, 0.012, 0.15, C.enamel, -0.09 + k * 0.06, 0.1, 0.18, 12), chip(0.03, 0.012, 0.03, C.stone, -0.09 + k * 0.06, 0.181, 0.18), chip(0.03, 0.01, 0.03, C.stone, -0.09 + k * 0.06, 0.027, 0.18)]).flat(),
    chip(0.24, 0.014, 0.08, C.stone, 0, 0.012, 0.18), chip(0.27, 0.01, 0.12, C.cobble, 0, 0.005, 0.19), rbox(0.23, 0.016, 0.07, C.cream, 0, 0.195, 0.175, 0.004), (() => { const top = prism([[-0.12, 0], [0.12, 0], [0, 0.055]], 0.064, C.cream, 0.004); top.position.set(0, 0.204, 0.175); return top })(), chip(0.05, 0.1, 0.008, C.tealDeep, 0, 0.07, 0.152),
    ...[-0.175, 0.175].flatMap((x) => [0.06, 0.15].map((y) => [chip(0.05, 0.06, 0.004, C.stone, x, y, 0.151), pane(0.036, 0.048, 0.006, x, y, 0.1515, y > 0.1)])).flat(), ...flag(C.signalBlue, -0.2, 0.245, 0.1, 0.15),
  ],
  () => [ // A wing to the right.
    rbox(0.32, 0.16, 0.26, C.cream, 0.38, 0.08, -0.01, 0.006), rbox(0.34, 0.02, 0.28, C.stone, 0.38, 0.01, -0.01, 0.004), rbox(0.35, 0.014, 0.29, C.roofTerracotta, 0.38, 0.166, -0.01, 0.004),
    ...many(4, (k) => [chip(0.044, 0.06, 0.004, C.stone, 0.27 + k * 0.073, 0.09, 0.121), pane(0.032, 0.048, 0.006, 0.27 + k * 0.073, 0.09, 0.1215, k % 2 === 0)]).flat(), ...bush(0.3, 0.17), ...bush(0.46, 0.17),
  ],
  () => { // The tower with its clock.
    const face = cyl(0.036, 0.036, 0.008, C.tile, 0, 0.4, 0.056, 20), rim = torus(0.036, 0.004, C.coinEdge, 0, 0.4, 0.06)
    face.rotation.x = X
    return [rbox(0.11, 0.24, 0.11, C.cream, 0, 0.35, 0, 0.005), rbox(0.124, 0.014, 0.124, C.stone, 0, 0.33, 0, 0.003), rbox(0.128, 0.016, 0.128, C.stone, 0, 0.47, 0, 0.004), face, rim, chip(0.0035, 0.026, 0.003, C.ink, 0, 0.411, 0.0615), chip(0.02, 0.0035, 0.003, C.ink, 0.009, 0.4, 0.0615), cone(0.078, 0.09, C.copper, 0, 0.522, 0, 4).rotateY(Math.PI / 4), ball(0.01, C.signalYellow, 0, 0.572, 0), ...[-0.03, 0.03].map((x) => pane(0.018, 0.034, 0.005, x, 0.29, 0.056))]
  },
  () => [ // A hall where boxes are opened, to the left.
    rbox(0.24, 0.17, 0.3, C.ochre, -0.36, 0.085, -0.01, 0.006), rbox(0.26, 0.018, 0.32, C.roofTerracotta, -0.36, 0.178, -0.01, 0.005), chip(0.15, 0.11, 0.006, C.ink, -0.36, 0.058, 0.141), rbox(0.15, 0.03, 0.01, C.tealDeep, -0.36, 0.103, 0.145, 0.003), chip(0.19, 0.022, 0.008, C.enamel, -0.36, 0.142, 0.143), chip(0.13, 0.008, 0.003, C.signalBlue, -0.36, 0.142, 0.149), ...someone(-0.27, 0.18, C.signalBlue),
  ],
  () => [ // An arch that looks through whatever stands under it.
    ...[-0.075, 0.075].map((dx) => rbox(0.03, 0.17, 0.06, C.white, -0.36 + dx * 1.35, 0.085, 0.26, 0.006)), rbox(0.24, 0.034, 0.066, C.white, -0.36, 0.182, 0.26, 0.008), chip(0.242, 0.01, 0.068, C.signalBlue, -0.36, 0.17, 0.26), bulb(0.008, C.lampGreen, -0.3, 0.206, 0.26), bulb(0.008, C.lampAmber, -0.42, 0.206, 0.26),
  ],
  () => [rbox(0.3, 0.12, 0.24, C.cream, 0.38, 0.235, -0.01, 0.006), rbox(0.33, 0.014, 0.27, C.roofTerracotta, 0.38, 0.3, -0.01, 0.004), ...many(4, (k) => [chip(0.04, 0.052, 0.004, C.stone, 0.275 + k * 0.07, 0.235, 0.111), pane(0.029, 0.042, 0.006, 0.275 + k * 0.07, 0.235, 0.1115, k % 2 === 1)]).flat()], // Another floor on the wing.
  () => [...[-0.2, 0.2].flatMap((x) => [rbox(0.09, 0.02, 0.05, C.stone, x, 0.01, 0.22, 0.004), ...bush(x - 0.012, 0.22, 0.02), ball(0.007, C.coral, x + 0.012, 0.036, 0.236), ball(0.007, C.signalYellow, x - 0.02, 0.036, 0.24)]), ...lamp(-0.15, 0.25, 0.17), ...lamp(0.15, 0.25, 0.17), ...someone(0.05, 0.25, C.navy)],
  () => { const dome = ball(0.1, C.copper, -0.36, 0.186, -0.01); dome.scale.y = 0.9; return [cyl(0.105, 0.108, 0.04, C.cream, -0.36, 0.2, -0.01, 24), dome, cyl(0.014, 0.016, 0.03, C.cream, -0.36, 0.288, -0.01, 12), ball(0.012, C.signalYellow, -0.36, 0.308, -0.01), ...flag(C.signalRed, 0.5, 0.3, 0.04, 0.17)] },
]

// ---------------------------------------------------------------- the fire station

export function engine(): THREE.Object3D[] {
  return [
    rbox(0.07, 0.07, 0.074, C.signalRed, 0.08, 0.05, 0, 0.01), rbox(0.15, 0.062, 0.074, C.signalRed, -0.035, 0.046, 0, 0.007), chip(0.006, 0.03, 0.06, C.glass, 0.1155, 0.062, 0), chip(0.034, 0.026, 0.0765, C.glass, 0.086, 0.063, 0), chip(0.225, 0.009, 0.0765, C.white, 0, 0.033, 0), chip(0.09, 0.028, 0.0765, C.steel, -0.05, 0.052, 0),
    ...[-0.07, 0.072].flatMap((x) => [-1, 1].map((z) => { const tyre = cyl(0.017, 0.017, 0.014, C.rubber, x, 0.017, z * 0.032, 12); tyre.rotation.x = X; return tyre })), bar([-0.1, 0.09, 0.012], [0.06, 0.102, 0.012], 0.004, C.steel, 6), bar([-0.1, 0.09, -0.012], [0.06, 0.102, -0.012], 0.004, C.steel, 6), ...many(6, (k) => slight(chip(0.003, 0.003, 0.024, C.steel, -0.085 + k * 0.027, 0.092 + k * 0.002, 0))),
    bulb(0.008, C.lampIce, 0.076, 0.092, -0.02), bulb(0.008, C.lampIce, 0.076, 0.092, 0.02),
  ]
}
const BAY = 0.29
const bay = (k: number): THREE.Object3D[] => {
  const x = -0.66 + k * BAY, front = 0.15
  return [
    rbox(BAY + 0.002, 0.2, 0.3, C.brick, x, 0.1, 0, 0.004), rbox(BAY + 0.012, 0.022, 0.312, C.cream, x, 0.204, 0, 0.004), chip(BAY, 0.012, 0.304, C.cream, x, 0.012, 0), rbox(0.2, 0.14, 0.012, C.cream, x, 0.076, front, 0.004), chip(0.176, 0.13, 0.008, k % 2 ? C.ink : C.signalRed, x, 0.07, front + 0.004),
    ...(k % 2 ? [chip(0.176, 0.03, 0.01, C.signalRed, x, 0.121, front + 0.004)] : many(4, (i) => slight(chip(0.176, 0.003, 0.01, C.maroon, x, 0.025 + i * 0.03, front + 0.0045)))), pane(0.12, 0.016, 0.012, x, 0.115, front + 0.0045, true), chip(0.18, 0.02, 0.006, C.signalYellow, x, 0.172, front + 0.001), bulb(0.0075, C.lampRed, x, 0.193, front + 0.01),
  ]
}
// An engine that has just driven out of its bay, nose to the water.
function parked(x: number, z: number): THREE.Object3D {
  const g = new THREE.Group().add(...engine())
  g.position.set(x, 0, z)
  g.rotation.y = -X
  return g
}
const fire: (() => THREE.Object3D[])[] = [
  () => [ // The first bay and its tower, for drying hoses and looking out.
    ...bay(0), rbox(0.11, 0.42, 0.11, C.brick, -0.86, 0.21, -0.04, 0.004), rbox(0.13, 0.02, 0.13, C.cream, -0.86, 0.42, -0.04, 0.004), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => chip(0.012, 0.06, 0.012, C.cream, -0.86 + x * 0.048, 0.455, -0.04 + z * 0.048))), cone(0.098, 0.07, C.roofTerracotta, -0.86, 0.52, -0.04, 4).rotateY(Math.PI / 4), ball(0.014, C.signalYellow, -0.86, 0.455, -0.04), ...[0.12, 0.22, 0.32].map((y) => pane(0.026, 0.044, 0.005, -0.86, y, 0.016, y > 0.2)), parked(-0.66, 0.27),
  ],
  () => [...bay(1), parked(-0.37, 0.27)], () => bay(2), () => [...bay(3), parked(0.21, 0.27)],
  () => [ // Quarters over the first two bays.
    rbox(0.5, 0.12, 0.24, C.cream, -0.5, 0.272, -0.02, 0.006), rbox(0.53, 0.016, 0.27, C.roofTerracotta, -0.5, 0.338, -0.02, 0.004), ...many(5, (k) => [chip(0.05, 0.056, 0.004, C.brick, -0.7 + k * 0.1, 0.272, 0.101), pane(0.037, 0.044, 0.006, -0.7 + k * 0.1, 0.272, 0.1015, k % 2 === 0)]).flat(),
  ],
  () => [...bay(4), ...someone(0.4, 0.24, C.signalRed), ...someone(0.46, 0.25, C.iron)],
  () => [ // A tank of water on legs.
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => bar([0.78 + x * 0.06, 0, z * 0.06], [0.78 + x * 0.045, 0.26, z * 0.045], 0.007, C.steel, 6))), cyl(0.085, 0.085, 0.13, C.signalRed, 0.78, 0.325, 0, 22), cyl(0.087, 0.087, 0.02, C.white, 0.78, 0.34, 0, 22), cone(0.092, 0.05, C.white, 0.78, 0.415, 0, 22), slight(bar([0.78, 0, 0], [0.78, 0.26, 0], 0.008, C.steel, 8)), ...[-1, 1].map((x) => slight(bar([0.78 + x * 0.055, 0.02, 0.058], [0.78 - x * 0.05, 0.22, 0.05], 0.003, C.steel, 5))),
  ],
  () => { // Somewhere for a helicopter to land, and the helicopter.
    const [x, y] = [-0.28 + BAY, 0.23]
    return [cyl(0.15, 0.15, 0.012, C.slate, x, y, 0, 28), torus(0.12, 0.004, C.white, x, y + 0.006, 0).rotateX(X), chip(0.02, 0.09, 0.034, C.signalRed, x - 0.12, y + 0.075, 0), rbox(0.11, 0.055, 0.055, C.signalRed, x + 0.02, y + 0.05, 0, 0.02), rbox(0.05, 0.036, 0.05, C.glass, x + 0.055, y + 0.055, 0, 0.014), bar([x - 0.03, y + 0.06, 0], [x - 0.13, y + 0.072, 0], 0.008, C.white, 8), cyl(0.004, 0.004, 0.02, C.iron, x + 0.015, y + 0.085, 0, 6), chip(0.24, 0.003, 0.012, C.iron, x + 0.015, y + 0.096, 0), chip(0.012, 0.003, 0.24, C.iron, x + 0.015, y + 0.096, 0), ...[-1, 1].map((z) => chip(0.09, 0.004, 0.005, C.steel, x + 0.02, y + 0.014, z * 0.024))]
  },
]

// ---------------------------------------------------------------- the railway

export const RAIL = { z: -1.645, from: BLOCK.x0 + 0.28, to: -9.6, stop: -13.2 }
export const WAGON = 0.44
// West of here a wagon is inside the hill.
export const TUNNEL = RAIL.from - 0.04
// The line, from where it comes out of the hill to the buffers behind the yard.
function track(): THREE.Object3D[] {
  const [a, b] = [BLOCK.x0 + 0.1, RAIL.to]
  const chance = rand(5)
  const hill = many(14, (k) => { const r = 0.11 + chance() * 0.05, rock = ball(r, k % 4 ? (k % 2 ? C.moss : C.weed) : C.stone, a + 0.04 + (k % 5) * 0.105, 0.08 + Math.floor(k / 5) * 0.06, RAIL.z + 0.03 - Math.floor(k / 5) * 0.05); rock.scale.set(1.1, 0.95, 0.75); return rock })
  return [
    slab(a, b, 0, 0.007, RAIL.z - 0.055, RAIL.z + 0.055, C.stone), ...many(Math.round((b - a) / 0.05), (k) => slight(chip(0.018, 0.006, 0.096, C.timberDark, a + k * 0.05, 0.0095, RAIL.z))), ...[-0.024, 0.024].map((z) => slab(a, b, 0.012, 0.018, RAIL.z + z - 0.003, RAIL.z + z + 0.003, C.steel)),
    rbox(0.03, 0.05, 0.09, C.signalRed, b, 0.034, RAIL.z, 0.006), chip(0.032, 0.012, 0.092, C.white, b, 0.036, RAIL.z),
    ...hill, rbox(0.06, 0.17, 0.15, C.brick, RAIL.from + 0.2, 0.085, RAIL.z, 0.008), rbox(0.07, 0.018, 0.17, C.cream, RAIL.from + 0.2, 0.174, RAIL.z, 0.005), chip(0.064, 0.13, 0.09, C.rubber, RAIL.from + 0.202, 0.065, RAIL.z), rbox(0.44, 0.2, 0.13, C.moss, RAIL.from - 0.05, 0.1, RAIL.z, 0.05),
  ]
}
const HOUSE = { x: TERMINAL_X0 - 1.15, z: -1.18 }
const trains: (() => THREE.Object3D[])[] = [
  () => [ // The halt: a platform, a booking hall and a clock.
    rbox(1.6, 0.022, 0.14, C.concrete, 0, 0.011, -0.3, 0.004), chip(1.6, 0.003, 0.01, C.signalYellow, 0, 0.0235, -0.36), rbox(0.4, 0.19, 0.26, C.brick, -0.5, 0.095, 0, 0.005), ...gable(0.4, 0.26, 0.09, C.slate, C.iron, 0.19).map((part) => (part.position.x -= 0.5, part)), chip(0.41, 0.014, 0.264, C.cream, -0.5, 0.17, 0),
    ...[-0.62, -0.38].map((x) => pane(0.055, 0.07, 0.006, x, 0.09, 0.131)), rbox(0.07, 0.11, 0.008, C.tealDeep, -0.5, 0.057, 0.131, 0.002), chip(0.16, 0.026, 0.006, C.enamel, -0.5, 0.145, 0.133), chip(0.11, 0.007, 0.003, C.navy, -0.5, 0.145, 0.137), ...someone(-0.32, 0.17, C.navy), ...someone(0.1, -0.3, C.berry, 0.022),
  ],
  () => [rbox(0.34, 0.15, 0.24, C.brick, -0.12, 0.075, 0.01, 0.005), rbox(0.36, 0.018, 0.26, C.slate, -0.12, 0.158, 0.01, 0.005), chip(0.13, 0.11, 0.006, C.ink, -0.12, 0.058, 0.131), rbox(0.05, 0.11, 0.01, C.signalBlue, -0.16, 0.058, 0.134, 0.002), ...many(3, (k) => rbox(0.06, 0.035, 0.05, C.cobble, -0.03 + (k % 2) * 0.03, 0.018 + Math.floor(k / 2) * 0.034, 0.18, 0.012))], // The goods shed.
  () => [ // A signal box.
    rbox(0.13, 0.12, 0.12, C.brick, 0.22, 0.06, -0.08, 0.004), rbox(0.15, 0.075, 0.14, C.white, 0.22, 0.157, -0.08, 0.005), chip(0.152, 0.042, 0.142, C.glass, 0.22, 0.163, -0.08), ...[-0.05, 0, 0.05].map((x) => slight(chip(0.005, 0.044, 0.144, C.white, 0.22 + x, 0.163, -0.08))), rbox(0.18, 0.016, 0.17, C.roofTile, 0.22, 0.203, -0.08, 0.005), cyl(0.012, 0.014, 0.05, C.brick, 0.26, 0.23, -0.11, 8),
    slight(cyl(0.005, 0.006, 0.26, C.white, 0.36, 0.13, -0.33, 8)), chip(0.07, 0.016, 0.005, C.signalRed, 0.39, 0.24, -0.325), bulb(0.007, C.lampGreen, 0.36, 0.215, -0.322),
  ],
  () => [cyl(0.075, 0.07, 0.08, C.timber, 0.46, 0.25, 0.02, 20), cyl(0.077, 0.077, 0.008, C.iron, 0.46, 0.23, 0.02, 20), cyl(0.077, 0.077, 0.008, C.iron, 0.46, 0.27, 0.02, 20), cone(0.085, 0.045, C.slate, 0.46, 0.312, 0.02, 20), rbox(0.09, 0.21, 0.09, C.brick, 0.46, 0.105, 0.02, 0.005), bar([0.46, 0.23, -0.05], [0.46, 0.2, -0.14], 0.008, C.iron, 8)], // A water tower.
  () => [...[-0.6, -0.2, 0.2, 0.6].flatMap((x) => [slight(cyl(0.006, 0.007, 0.15, C.tealDeep, x, 0.095, -0.28, 8))]), rbox(1.36, 0.012, 0.15, C.slate, 0, 0.176, -0.29, 0.004), chip(1.37, 0.018, 0.005, C.cream, 0, 0.17, -0.212), ...[-0.4, 0, 0.4].map((x) => bulb(0.007, C.lampWarm, x, 0.166, -0.25)), ...someone(-0.1, -0.27, C.signalBlue, 0.022)], // A roof for the platform.
  () => [rbox(0.24, 0.13, 0.2, C.ochre, 0.68, 0.065, 0.02, 0.005), ...gable(0.24, 0.2, 0.07, C.roofTerracotta, C.roofTile, 0.13).map((part) => (part.position.x += 0.68, part)), chip(0.1, 0.09, 0.006, C.tealDeep, 0.68, 0.048, 0.121), pane(0.03, 0.03, 0.005, 0.76, 0.08, 0.121)],
  () => [...many(4, (k) => rbox(0.09, 0.03, 0.05, k % 2 ? C.timber : C.brick, 0.1 + (k % 2) * 0.1, 0.016 + Math.floor(k / 2) * 0.031, 0.16, 0.004)), ...bush(-0.72, 0.17), ...bush(0.5, 0.17), ...lamp(-0.3, 0.2, 0.2), ...lamp(0.36, 0.2, 0.2)],
  () => { const face = cyl(0.03, 0.03, 0.008, C.tile, -0.5, 0.36, 0.045, 18); face.rotation.x = X; return [rbox(0.09, 0.24, 0.09, C.brick, -0.5, 0.3, 0, 0.004), rbox(0.106, 0.014, 0.106, C.cream, -0.5, 0.42, 0, 0.004), face, chip(0.003, 0.02, 0.003, C.ink, -0.5, 0.368, 0.05), chip(0.016, 0.003, 0.003, C.ink, -0.493, 0.36, 0.05), cone(0.07, 0.08, C.slate, -0.5, 0.466, 0, 4).rotateY(Math.PI / 4), ...flag(C.signalRed, 0.68, 0.2, 0.02, 0.16)] },
]
export function loco(late: boolean): THREE.Group {
  const g = new THREE.Group(), body = late ? C.white : C.signalRed, band = late ? C.signalRed : C.cream
  g.add(chip(0.36, 0.012, 0.07, C.iron, 0, 0.026, 0), rbox(0.36, 0.07, 0.07, body, 0, 0.068, 0, 0.012), chip(0.362, 0.012, 0.072, band, 0, 0.058, 0), rbox(0.3, 0.012, 0.05, C.slate, -0.01, 0.108, 0, 0.004), chip(0.006, 0.026, 0.056, C.glass, 0.179, 0.084, 0), chip(0.006, 0.026, 0.056, C.glass, -0.179, 0.084, 0), chip(0.06, 0.02, 0.0725, C.glass, 0.138, 0.085, 0), ...many(5, (k) => slight(chip(0.026, 0.02, 0.0725, C.slate, -0.11 + k * 0.045, 0.085, 0))))
  for (const x of [-0.12, -0.07, 0.07, 0.12]) for (const z of [-1, 1]) { const wheel = cyl(0.018, 0.018, 0.008, C.iron, x, 0.02, z * 0.026, 14); wheel.rotation.x = X; g.add(wheel) }
  for (const z of [-0.022, 0.022]) g.add(bulb(0.006, C.lampWhite, 0.182, 0.05, z), bulb(0.005, C.lampRed, -0.182, 0.05, z))
  g.add(cyl(0.01, 0.012, 0.016, C.iron, -0.05, 0.12, 0, 10))
  return fuse(g)
}
export function wagon(): THREE.Group {
  const g = new THREE.Group().add(rbox(0.4, 0.014, 0.068, C.slate, 0, 0.036, 0, 0.004), chip(0.402, 0.006, 0.07, C.signalYellow, 0, 0.034, 0), chip(0.44, 0.008, 0.012, C.iron, 0, 0.026, 0))
  for (const x of [-0.14, -0.1, 0.1, 0.14]) for (const z of [-1, 1]) { const wheel = cyl(0.014, 0.014, 0.008, C.iron, x, 0.016, z * 0.026, 12); wheel.rotation.x = X; g.add(wheel) }
  return fuse(g)
}

// ---------------------------------------------------------------- the lorry park by the gate

function lorry(color: string, x: number, z: number, load: string | null): THREE.Object3D {
  const g = new THREE.Group().add(chip(0.26, 0.01, 0.06, C.iron, -0.02, 0.026, 0), rbox(0.056, 0.074, 0.072, color, 0.12, 0.062, 0, 0.012), chip(0.006, 0.028, 0.058, C.glass, 0.148, 0.074, 0), chip(0.028, 0.024, 0.0745, C.glass, 0.126, 0.074, 0), ...(load ? [rbox(0.2, 0.084, 0.076, load, -0.03, 0.078, 0, 0.008)] : [chip(0.2, 0.005, 0.072, C.slate, -0.03, 0.034, 0)]))
  for (const dx of [-0.1, -0.06, 0.11]) for (const side of [-1, 1]) { const tyre = cyl(0.016, 0.016, 0.014, C.rubber, dx, 0.016, side * 0.03, 12); tyre.rotation.x = X; g.add(tyre) }
  g.position.set(x, 0, z)
  return g
}
const stand = (k: number): THREE.Object3D[] => {
  const x = k % 2 ? 0.3 : -0.2, z = 0.34 - Math.floor(k / 2) * 0.15
  return [paint(0.36, 0.005, C.white, x, z + 0.07), paint(0.36, 0.005, C.white, x, z - 0.07), lorry([C.signalBlue, C.teal, C.signalRed, C.cream, C.orange, C.navy][k % 6], x, z, k % 3 === 2 ? null : [C.cream, C.amber, C.green][k % 3])]
}
const gate: (() => THREE.Object3D[])[] = [
  () => [...stand(0), ...lamp(0.05, 0.43, 0.34)], () => stand(1),
  () => [ // Pumps under a roof.
    ...[-0.12, 0.12].map((x) => rbox(0.016, 0.17, 0.016, C.white, -0.34 + x, 0.085, -0.34, 0.004)), rbox(0.36, 0.024, 0.16, C.white, -0.34, 0.18, -0.34, 0.007), chip(0.364, 0.01, 0.164, C.green, -0.34, 0.18, -0.34), ...[-0.06, 0.06].flatMap((x) => [rbox(0.026, 0.062, 0.02, C.signalYellow, -0.34 + x, 0.034, -0.34, 0.005), chip(0.018, 0.014, 0.022, C.glass, -0.34 + x, 0.052, -0.34)]), bulb(0.007, C.lampWhite, -0.34, 0.166, -0.29),
  ],
  () => stand(2), () => stand(3),
  () => [ // Somewhere to eat.
    rbox(0.26, 0.11, 0.14, C.cream, 0.32, 0.055, -0.36, 0.006), rbox(0.28, 0.014, 0.16, C.roofTerracotta, 0.32, 0.116, -0.36, 0.005), pane(0.12, 0.045, 0.006, 0.36, 0.06, -0.289), chip(0.036, 0.074, 0.006, C.signalBlue, 0.24, 0.04, -0.289), ...many(6, (k) => chip(0.026, 0.005, 0.05, k % 2 ? C.white : C.signalRed, 0.297 + k * 0.026, 0.092, -0.268)), cyl(0.024, 0.024, 0.004, C.white, 0.33, 0.034, -0.235, 12), cyl(0.003, 0.003, 0.034, C.iron, 0.33, 0.017, -0.235, 6), cone(0.04, 0.02, C.signalYellow, 0.33, 0.09, -0.235, 10), slight(cyl(0.002, 0.002, 0.08, C.rope, 0.33, 0.055, -0.235, 5)), ...someone(0.38, -0.235, C.teal),
  ],
  () => stand(4), () => stand(5),
]

// ---------------------------------------------------------------- the pieces

// The original's houses are made small and enlarged as they are set down.
const house = (id: 'medicine' | 'electronics' | 'luxury', grown: number) => (k: number): THREE.Object3D[] => { const one = storey(id, k); one.scale.setScalar(grown); return [one] }
interface Plan { x: number; z: number; make: (k: number) => THREE.Object3D[]; at?: (k: number) => [number, number] }
const PLANS: Record<number, Plan> = {
  [TANKS]: { x: TANK_X, z: 0, make: (k) => tank(k), at: (k) => [TANK_X + TANK[k][0], TANK[k][1]] },
  [SHEDS]: { x: 0, z: 0, make: shed, at: (k) => [SHED_X[k], -1.39] },
  [COLD]: { x: blockCenter(5) - 0.04, z: -1.3, make: house('medicine', 1.45) },
  [GUARDS]: { x: TERMINAL_X0 - 1.12, z: -0.42, make: house('luxury', 1.6) },
  [PACKERS]: { x: BLOCK.x0 + 1.1, z: -1.17, make: house('electronics', 1.6) },
  [FIRE]: { x: BLOCK.x0 + 1.24, z: -0.5, make: (k) => fire[k]() },
  [CUSTOMS]: { x: blockCenter(10), z: -1.38, make: (k) => customs[k]() },
  [TRAINS]: { x: HOUSE.x, z: HOUSE.z, make: (k) => trains[k]() },
  [GATE]: { x: blockCenter(11) + 0.02, z: -1.28, make: (k) => gate[k]() },
}
export const PARTS_BUILT = Object.keys(PLANS).map(Number)
// The `k`th piece of a part, from 0, standing where it belongs in the port.
export function piece(part: number, k: number): THREE.Group {
  const { x, z, make, at } = PLANS[part]
  const g = fuse(new THREE.Group().add(...make(k))), [px, pz] = at?.(k) ?? [x, z]
  g.position.set(px, H, pz)
  return g
}
// What a part needs besides, as soon as it has anything at all: the rack beside the tanks, and the railway itself.
export function footing(part: number): THREE.Group | null {
  const parts = part === TANKS ? rack() : part === TRAINS ? track() : null
  if (!parts) return null
  const g = fuse(new THREE.Group().add(...parts), 5)
  g.position.set(part === TANKS ? TANK_X : 0, H, 0)
  return g
}

// The bare ground of it all: a painted outline round each place where something can come to stand.
export function lots(g: THREE.Group, line: string, green: string): void {
  const frame = (x0: number, x1: number, z0: number, z1: number, fill?: string) => {
    if (fill) g.add(slab(x0, x1, H, H + 0.003, z0, z1, fill))
    for (const z of [z0, z1]) g.add(slab(x0, x1, H, H + 0.0042, z - 0.003, z + 0.003, line))
    for (const x of [x0, x1]) g.add(slab(x - 0.003, x + 0.003, H, H + 0.0042, z0, z1, line))
  }
  const back = -1.585
  for (const { blocks, rows } of Object.values(LOTS)) for (const block of blocks) {
    const x = blockCenter(block)
    frame(x - 0.6, x + 0.6, lotBack(rows) - 0.012, YARD.rowZ0 + 0.045)
    for (const side of [-1, 1]) for (let col = 0; col < YARD.blockCols; col++) if (side > 0) g.add(slight(chip(0.03, 0.0014, 0.005, line, x - 0.48 + col * YARD.colPitch, H + 0.001, YARD.rowZ0 + 0.052)))
  }
  frame(TANK_X - 1.31, TANK_X + 1.3, back, -0.84, C.concrete)
  frame(blockCenter(5) - 0.66, blockCenter(5) + 0.62, back, -0.9, C.cobble)
  frame(blockCenter(7) - 0.66, blockCenter(9) + 0.62, -1.64, -1.13, C.cobble)
  frame(blockCenter(10) - 0.6, blockCenter(10) + 0.6, -1.66, -1.02, C.cobble)
  frame(blockCenter(11) - 0.6, blockCenter(11) + 0.6, -1.66, -0.84)
  frame(BLOCK.x0 + 0.24, TERMINAL_X0 - 1.98, -0.76, -0.06, C.cobble)
  frame(TERMINAL_X0 - 1.94, TERMINAL_X0 - 0.3, -0.76, -0.06, C.cobble)
  frame(BLOCK.x0 + 0.24, TERMINAL_X0 - 1.98, -1.55, -0.82, C.cobble)
  frame(TERMINAL_X0 - 1.94, TERMINAL_X0 - 0.3, -1.55, -0.82, C.cobble)
  g.add(rbox(TERMINAL_X0 - BLOCK.x0 - 0.7, 0.03, 0.024, green, (BLOCK.x0 + TERMINAL_X0) / 2 - 0.05, H + 0.015, -0.79, 0.009))
  // A mast of lights in every other gap between the blocks.
  for (let gap = 1; gap < YARD.blocks - 1; gap += 2) {
    const x = blockCenter(gap) + BLOCK_PITCH / 2
    g.add(cyl(0.008, 0.013, 0.46, C.steel, x, H + 0.23, -1.68, 8), rbox(0.11, 0.02, 0.03, C.steel, x, H + 0.46, -1.67, 0.006), ...[-0.036, 0, 0.036].map((dx) => bulb(0.011, C.lampWarm, x + dx, H + 0.446, -1.651)))
  }
}

// ---------------------------------------------------------------- where a part is, for the pointer and for its sign

const over = (x: number, z: number, y: number): [number, number, number] => [x, y, z]
// The point above each part where its sign hangs, by the number of the part.
export const SIGNS: [x: number, y: number, z: number][] = [
  over(TUG_QUAY.x + 0.4, TUG_QUAY.z, 0.26), over(BERTH_X[0], -0.1, 1.22), over(blockCenter(3), -1.1, 0.62), over(TANK_X, -1.15, 0.7), over(blockCenter(8), -1.3, 0.62), over(blockCenter(6) - 0.5, -1.2, 0.68),
  over(TERMINAL_X0 - 1.12, -0.42, 0.46), over(BLOCK.x0 + 1.24, -0.5, 0.48), over(BLOCK.x0 + 1.1, -1.17, 0.56), over(blockCenter(10), -1.38, 0.71), over(HOUSE.x, HOUSE.z, 0.42), over(blockCenter(11) + 0.3, -1.1, 0.46),
]
const AREAS: [part: number, x0: number, x1: number, z0: number, z1: number][] = [
  [0, TUG_QUAY.x - 0.5, TERMINAL_X1, 0, 0.6], [1, BLOCK.x0, TERMINAL_X1, -0.5, 2], [TRAINS, BLOCK.x0, TERMINAL_X0 - 0.2, -2, -1.54], [TANKS, TERMINAL_X0 - 0.1, blockCenter(1) + 0.68, -2, -0.7],
  [YARD_PART, blockCenter(1) + 0.68, blockCenter(4) + 0.68, -2, -0.7], [COLD, blockCenter(4) + 0.68, blockCenter(6) + 0.68, -2, -0.7], [SHEDS, blockCenter(6) + 0.68, blockCenter(9) + 0.68, -2, -0.7],
  [CUSTOMS, blockCenter(9) + 0.68, blockCenter(10) + 0.68, -2, -0.7], [GATE, blockCenter(10) + 0.68, TERMINAL_X1 + 0.3, -2, -0.6],
  [FIRE, BLOCK.x0, BLOCK.x0 + 2, -0.85, 0], [PACKERS, BLOCK.x0, BLOCK.x0 + 2.2, -1.6, -0.85], [GUARDS, TERMINAL_X0 - 2, TERMINAL_X0 - 0.3, -0.85, 0], [TRAINS, BLOCK.x0 + 2.2, TERMINAL_X0 - 0.1, -1.6, -0.85],
]
// Which part has whatever stands at this spot, or -1.
export const partAt = (x: number, z: number): number => AREAS.find(([, x0, x1, z0, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1)?.[0] ?? -1
