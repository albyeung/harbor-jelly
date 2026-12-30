import * as THREE from 'three/webgpu'
import { BOX, Model, ball, bar, chip, cone, cyl, fuse, prism, rand, rbox, torus } from '../kit'
import { GOODS } from '../sim/balance/goods'
import { C } from '../style'
import { WARE } from './wares'

// What each of the new game's goods looks like on a hook, a tractor, a lorry, a wagon, a deck and in a stack: the one model everywhere, no bigger than a box and standing on its
// own middle like one. So a thing is known for what it is wherever it goes, and the port says without a word what it lives on.
const { l, h, w } = BOX
const FLOOR = -h / 2
const X = Math.PI / 2
type Build = () => THREE.Group
const group = (...parts: THREE.Object3D[]): THREE.Group => new THREE.Group().add(...parts)
const along = (r: number, long: number, color: string, x: number, y: number, z: number, sides = 14): THREE.Mesh => {
  const part = cyl(r, r, long, color, x, y, z, sides)
  part.rotation.z = X
  return part
}
const both = (make: (side: 1 | -1) => THREE.Object3D[]): THREE.Object3D[] => [...make(1), ...make(-1)]
const wheel = (r: number, wide: number, x: number, z: number, hub: string): THREE.Object3D[] => {
  const [tyre, cap] = [cyl(r, r, wide, C.rubber, x, FLOOR + r, z, 14), cyl(r * 0.5, r * 0.5, wide + 0.003, hub, x, FLOOR + r, z, 10)]
  tyre.rotation.x = cap.rotation.x = X
  return [tyre, cap]
}
// A box with its corner posts, its doors and a panel on either side for the sign of what is in it.
const boxed = (color: string, panel: string, sign: (side: 1 | -1) => THREE.Object3D[]): THREE.Group => group(
  rbox(l - 0.004, h - 0.004, w - 0.004, color, 0, 0, 0, 0.008),
  ...both((side) => [
    chip(l * 0.56, h * 0.66, 0.003, panel, 0, 0, side * (w / 2 - 0.0005)),
    ...[-0.075, -0.065, 0.065, 0.075].map((x) => chip(0.004, h * 0.8, 0.003, color, x, 0, side * (w / 2 - 0.0005))),
    ...sign(side),
  ]),
  ...[-1, 1].flatMap((x) => [chip(0.003, h * 0.84, w * 0.82, panel, x * (l / 2 - 0.0005), 0, 0), chip(0.0045, h * 0.86, 0.004, color, x * (l / 2 - 0.0005), 0, 0)]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => chip(0.012, h, 0.012, C.iron, x * (l / 2 - 0.006), 0, z * (w / 2 - 0.006)))),
)
const tank = (body: string, band: string, frame: string): THREE.Group => group(
  along(0.034, l - 0.026, body, 0, 0, 0, 20), ...[-0.05, 0, 0.05].map((x) => along(0.0352, 0.008, band, x, 0, 0, 20)),
  ...[-1, 1].flatMap((x) => [ball(0.03, body, x * 0.07, 0, 0), ...[-1, 1].map((z) => chip(0.009, h, 0.009, frame, x * (l / 2 - 0.005), 0, z * (w / 2 - 0.005)))]),
  ...both((z) => [chip(l, 0.007, 0.007, frame, 0, h / 2 - 0.0035, z * (w / 2 - 0.004)), chip(l, 0.007, 0.007, frame, 0, FLOOR + 0.0035, z * (w / 2 - 0.004))]),
  cyl(0.011, 0.011, 0.007, C.steel, 0, 0.0355, 0, 12),
)
// An open box heaped with something loose.
const heaped = (color: string, rim: string, tones: string[], lump: number): THREE.Group => {
  const chance = rand(7), g = group(rbox(l, h * 0.62, w, color, 0, FLOOR + h * 0.31, 0, 0.007), chip(l + 0.004, 0.008, w + 0.004, rim, 0, FLOOR + h * 0.6, 0), chip(l - 0.016, 0.01, w - 0.016, tones[0], 0, FLOOR + h * 0.62, 0))
  for (let k = 0; k < 6; k++) for (const z of [-1, 1]) g.add(chip(0.006, h * 0.5, 0.004, rim, -0.07 + k * 0.028, FLOOR + h * 0.29, z * (w / 2 + 0.0005)))
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) {
    const one = new THREE.Mesh(new THREE.IcosahedronGeometry(lump * (0.8 + chance() * 0.5), 1), ball(1, tones[(i * 2 + k) % tones.length]).material)
    one.castShadow = one.receiveShadow = true
    one.position.set(-0.066 + i * 0.022 + chance() * 0.006, FLOOR + h * 0.66 + (1 - Math.abs(i - 3) / 3) * 0.014 + (k === 1 ? 0.007 : 0), (k - 1) * 0.022)
    g.add(one)
  }
  return g
}
const sacks = (cloth: string, tie: string, floor: string): THREE.Group => {
  const g = group(chip(l, 0.01, w, floor, 0, FLOOR + 0.005, 0), ...[-0.06, 0, 0.06].map((x) => chip(0.016, 0.012, w - 0.004, C.timberDark, x, FLOOR + 0.005, 0)))
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 3; i++) for (const z of [-1, 1]) {
    g.add(rbox(0.054, 0.032, 0.037, cloth, (i - 1) * 0.056 + (layer ? 0.004 : 0), FLOOR + 0.026 + layer * 0.03, z * 0.0195, 0.013), chip(0.02, 0.003, 0.02, tie, (i - 1) * 0.056 + (layer ? 0.004 : 0), FLOOR + 0.0425 + layer * 0.03, z * 0.0195))
  }
  return g
}
const car = (color: string): THREE.Group => group(
  rbox(0.142, 0.03, 0.064, color, 0, FLOOR + 0.028, 0, 0.012), rbox(0.078, 0.028, 0.056, C.glass, -0.008, FLOOR + 0.052, 0, 0.01), chip(0.056, 0.006, 0.05, color, -0.008, FLOOR + 0.0665, 0),
  chip(0.143, 0.005, 0.065, C.iron, 0, FLOOR + 0.0155, 0), chip(0.005, 0.03, 0.058, color, -0.008, FLOOR + 0.052, 0),
  ...both((z) => [chip(0.004, 0.009, 0.014, C.enamel, 0.0705, FLOOR + 0.032, z * 0.021), chip(0.004, 0.008, 0.013, C.signalRed, -0.0705, FLOOR + 0.033, z * 0.021), ...wheel(0.0145, 0.012, 0.042, z * 0.028, C.gullGrey), ...wheel(0.0145, 0.012, -0.044, z * 0.028, C.gullGrey)]),
)
const bike = (color: string, z: number): THREE.Object3D[] => {
  const tyres = [-0.034, 0.034].map((x) => torus(0.0165, 0.0052, C.rubber, x, FLOOR + 0.022, z))
  return [
    ...tyres, ...[-0.034, 0.034].map((x) => { const hub = cyl(0.007, 0.007, 0.008, C.gullGrey, x, FLOOR + 0.022, z, 8); hub.rotation.x = X; return hub }),
    rbox(0.036, 0.018, 0.013, C.steel, -0.002, FLOOR + 0.026, z, 0.004), rbox(0.03, 0.017, 0.015, color, 0.01, FLOOR + 0.045, z, 0.007), rbox(0.034, 0.009, 0.014, C.iron, -0.02, FLOOR + 0.045, z, 0.004),
    bar([0.034, FLOOR + 0.022, z], [0.022, FLOOR + 0.058, z], 0.0028, C.steel, 6), chip(0.004, 0.004, 0.032, C.iron, 0.021, FLOOR + 0.06, z), ball(0.005, C.enamel, 0.028, FLOOR + 0.052, z), bar([-0.034, FLOOR + 0.022, z], [-0.028, FLOOR + 0.043, z], 0.0025, color, 6),
  ]
}

const BUILD: Record<string, Build> = {
  oil: () => tank(C.iron, C.signalYellow, C.steel),
  petrol: () => tank(C.signalRed, C.white, C.iron),
  // Barrels lying in a rack.
  wine() {
    const g = group(chip(l, 0.008, w, C.timberDark, 0, FLOOR + 0.004, 0))
    for (const [x, y] of [[-0.057, 0], [0, 0], [0.057, 0], [-0.0285, 1], [0.0285, 1]]) {
      const at = FLOOR + 0.025 + y * 0.032
      for (const [r, long, color] of [[0.0205, 0.066, C.brick], [0.0225, 0.034, C.brick], [0.0228, 0.006, C.iron]] as const) { const part = cyl(r, r, long, color, x, at, 0, 14); part.rotation.x = X; g.add(part) }
      for (const z of [-1, 1]) for (const [r, at2, color] of [[0.0215, 0.027, C.iron], [0.015, 0.0335, C.maroon]] as const) { const part = cyl(r, r, 0.005, color, x, at, z * at2, 14); part.rotation.x = X; g.add(part) }
    }
    return g
  },
  ore: () => heaped(C.slate, C.iron, [C.roofTerracotta, C.faluRed, C.roofTile], 0.0125),
  // Logs, chained in a stack.
  timber() {
    const g = group(...[-0.06, 0.06].flatMap((x) => [chip(0.012, 0.01, w, C.iron, x, FLOOR + 0.005, 0), ...both((z) => [chip(0.009, h, 0.006, C.iron, x, 0, z * (w / 2 - 0.003))])]))
    for (const [y, zs] of [[0, [-0.024, 0, 0.024]], [1, [-0.012, 0.012]], [2, [0]]] as const) for (const z of zs) {
      const at = FLOOR + 0.022 + y * 0.0205, shift = ((y * 5 + z * 100) % 3) * 0.004
      g.add(along(0.0118, l - 0.012, y % 2 ? C.timber : C.brick, shift, at, z, 10), ...[-1, 1].map((end) => along(0.0092, 0.002, C.sand, shift + end * (l / 2 - 0.0055), at, z, 10)))
    }
    return g
  },
  wheat: () => heaped(C.green, C.cream, [C.ochre, C.straw, C.signalYellow], 0.0115),
  cement: () => sacks(C.herring, C.slate, C.timber),
  fruit: WARE.peaches,
  fish: () => boxed(C.white, C.teal, (side) => {
    const z = side * (w / 2 + 0.0015), body = ball(0.02, C.tile, -0.004, 0, z)
    body.scale.set(1.35, 0.62, 0.12)
    const tail = prism([[0, 0], [0.016, 0.012], [0.016, -0.012]], 0.004, C.tile, 0.001)
    tail.position.set(0.017, 0, z)
    return [body, tail, ball(0.0032, C.ink, -0.019, 0.003, z + side * 0.002)]
  }),
  medicine: () => boxed(C.white, C.tile, (side) => [chip(0.012, 0.036, 0.005, C.signalRed, 0, 0, side * (w / 2 + 0.001)), chip(0.036, 0.012, 0.005, C.signalRed, 0, 0, side * (w / 2 + 0.001)), chip(0.1, 0.005, 0.004, C.mint, 0, -0.024, side * (w / 2 + 0.001))]),
  flowers: WARE.flowers,
  gadgets: () => boxed(C.navy, C.paleBlue, (side) => [chip(0.024, 0.042, 0.005, C.iron, 0, 0, side * (w / 2 + 0.001)), chip(0.018, 0.031, 0.006, C.teal, 0, 0.002, side * (w / 2 + 0.001)), ...[-0.034, 0.034].map((x) => rbox(0.018, 0.018, 0.005, C.iron, x, -0.004, side * (w / 2 + 0.001), 0.002))]),
  clothes: () => boxed(C.signalBlue, C.enamel, (side) => {
    const shirt = prism([[-0.012, -0.022], [0.012, -0.022], [0.012, 0.004], [0.018, 0], [0.024, 0.01], [0.011, 0.021], [-0.011, 0.021], [-0.024, 0.01], [-0.018, 0], [-0.012, 0.004]], 0.004, C.coral, 0.001)
    shirt.position.set(0, 0, side * (w / 2 + 0.001))
    return [shirt]
  }),
  coffee: WARE.coffee,
  fireworks: () => boxed(C.violet, C.signalYellow, (side) => {
    const z = side * (w / 2 + 0.001)
    return [chip(0.012, 0.03, 0.005, C.berry, 0, -0.004, z), ...[-0.012, 0.012].map((x) => chip(0.007, 0.022, 0.005, C.signalBlue, x, -0.008, z)), cone(0.011, 0.016, C.signalRed, 0, 0.018, z, 8), chip(0.0025, 0.012, 0.004, C.timber, 0, -0.023, z), ...[-0.034, 0.034].map((x) => ball(0.0045, C.white, x, 0.006, z))]
  }),
  glassware: WARE.glassware,
  perfume: WARE.perfume,
  paintings: WARE.paintings,
  // A safe with gilt edges, and what is in it on the lid.
  gems() {
    const g = group(rbox(0.13, 0.058, 0.074, C.navy, 0, FLOOR + 0.031, 0, 0.007))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(chip(0.014, 0.062, 0.014, C.coinEdge, x * 0.06, FLOOR + 0.031, z * 0.033))
    for (const z of [-1, 1]) { const dial = cyl(0.015, 0.015, 0.006, C.signalYellow, 0, FLOOR + 0.031, z * 0.038, 16); dial.rotation.x = X; g.add(dial, chip(0.036, 0.004, 0.003, C.coinEdge, 0, FLOOR + 0.031, z * 0.0415), chip(0.004, 0.036, 0.003, C.coinEdge, 0, FLOOR + 0.031, z * 0.0415)) }
    for (const [x, tone] of [[-0.026, C.berry], [0, C.teal], [0.026, C.violet]] as const) {
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.0125), ball(1, tone).material)
      stone.castShadow = true
      stone.scale.y = 0.8
      stone.position.set(x, FLOOR + 0.067, 0)
      g.add(stone)
    }
    return g
  },
  cars: () => car(C.amber),
  tractors() {
    const g = group(rbox(0.07, 0.026, 0.034, C.green, 0.03, FLOOR + 0.036, 0, 0.007), rbox(0.05, 0.02, 0.04, C.green, -0.026, FLOOR + 0.03, 0, 0.006), chip(0.004, 0.02, 0.03, C.iron, 0.0665, FLOOR + 0.036, 0), cyl(0.003, 0.003, 0.03, C.iron, 0.042, FLOOR + 0.06, 0, 6), rbox(0.048, 0.006, 0.05, C.green, -0.026, FLOOR + 0.078, 0, 0.003), chip(0.04, 0.03, 0.038, C.glass, -0.026, FLOOR + 0.058, 0))
    for (const z of [-1, 1]) g.add(...wheel(0.026, 0.016, -0.034, z * 0.03, C.signalYellow), ...wheel(0.0165, 0.012, 0.046, z * 0.026, C.signalYellow), chip(0.05, 0.005, 0.018, C.green, -0.034, FLOOR + 0.054, z * 0.03), ...[-1, 1].map((x) => chip(0.003, 0.034, 0.003, C.green, -0.026 + x * 0.021, FLOOR + 0.06, z * 0.02)))
    return g
  },
  motorbikes: () => group(chip(0.15, 0.005, w, C.steel, 0, FLOOR + 0.0025, 0), ...bike(C.signalRed, -0.021), ...bike(C.signalBlue, 0.021)),
  // Three blades in a cradle, with the hub they are to go on.
  turbines() {
    const g = group(...[-0.06, 0.05].map((x) => rbox(0.012, h * 0.72, w, C.signalBlue, x, FLOOR + h * 0.36, 0, 0.003)))
    for (const z of [-0.025, 0, 0.025]) {
      const blade = prism([[-0.088, 0.004], [-0.08, 0.018], [-0.04, 0.02], [0.088, 0.002], [0.088, -0.002], [-0.05, -0.006], [-0.086, -0.004]], 0.009, C.white, 0.003)
      blade.position.set(0, FLOOR + 0.034 + (z === 0 ? 0.018 : 0), z)
      const tip = chip(0.018, 0.006, 0.0125, C.signalRed, 0.074, FLOOR + 0.035 + (z === 0 ? 0.018 : 0), z)
      g.add(blade, tip)
    }
    return g.add(ball(0.017, C.white, -0.066, FLOOR + 0.063, 0), chip(0.03, 0.016, 0.022, C.white, -0.046, FLOOR + 0.064, 0))
  },
  // A sloop with her mast laid along her, chocked in a cradle.
  boats() {
    const body = prism([[-0.082, 0.014], [0.088, 0.018], [0.062, -0.012], [-0.066, -0.014]], 0.046, C.signalRed, 0.012)
    body.position.y = FLOOR + 0.036
    const line = prism([[-0.0835, 0.0165], [0.0895, 0.0205], [0.0865, 0.0155], [-0.0825, 0.0115]], 0.048, C.white, 0.012)
    line.position.y = FLOOR + 0.036
    return group(body, line, chip(0.13, 0.004, 0.044, C.timber, -0.006, FLOOR + 0.058, 0), rbox(0.056, 0.018, 0.034, C.white, 0.004, FLOOR + 0.066, 0, 0.007), chip(0.044, 0.008, 0.0355, C.glass, 0.004, FLOOR + 0.067, 0), along(0.0028, 0.17, C.ochre, 0, FLOOR + 0.081, 0, 8),
      ...[-0.045, 0.04].flatMap((x) => [chip(0.01, 0.012, 0.074, C.steel, x, FLOOR + 0.006, 0), ...both((z) => [bar([x, FLOOR + 0.006, z * 0.034], [x, FLOOR + 0.036, z * 0.027], 0.004, C.steel, 6)])]))
  },
  // A shunter, wheels and all.
  engines() {
    const g = group(chip(0.172, 0.01, 0.062, C.iron, 0, FLOOR + 0.022, 0), rbox(0.1, 0.036, 0.044, C.green, 0.026, FLOOR + 0.044, 0, 0.007), rbox(0.05, 0.05, 0.062, C.green, -0.052, FLOOR + 0.051, 0, 0.006), rbox(0.056, 0.007, 0.068, C.cream, -0.052, FLOOR + 0.0765, 0, 0.003), chip(0.034, 0.02, 0.0635, C.glass, -0.052, FLOOR + 0.058, 0), chip(0.0512, 0.014, 0.05, C.glass, -0.052, FLOOR + 0.06, 0), chip(0.174, 0.005, 0.064, C.signalYellow, 0, FLOOR + 0.0275, 0), cyl(0.008, 0.006, 0.014, C.iron, 0.05, FLOOR + 0.068, 0, 10), ball(0.0055, C.enamel, 0.077, FLOOR + 0.05, 0))
    for (const z of [-1, 1]) { for (const x of [-0.062, -0.022, 0.022, 0.062]) g.add(...wheel(0.0125, 0.007, x, z * 0.026, C.signalRed)); for (let k = 0; k < 5; k++) g.add(chip(0.003, 0.022, 0.003, C.moss, 0 + k * 0.014, FLOOR + 0.045, z * 0.022)) }
    return g
  },
}

// Boxes of the new game are numbered from here on, wherever the original says what is in one by its livery.
export const CARGO_FROM = 1000
const made = new Map<number, { geometry: THREE.BufferGeometry; material: THREE.Material }>()
export function cargoModel(good: number): { geometry: THREE.BufferGeometry; material: THREE.Material } {
  let model = made.get(good)
  if (!model) {
    const parts = fuse(BUILD[GOODS[good].id]()).children as THREE.Mesh[]
    if (parts.length !== 1) throw new Error('A good has to be plain paint all over')
    model = { geometry: parts[0].geometry, material: parts[0].material as THREE.Material }
    made.set(good, model)
  }
  return model
}
export const cargoMesh = (good: number): THREE.Mesh => {
  const { geometry, material } = cargoModel(good), mesh = new Model(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// What is loose in a hold and what runs through a pipe has a colour of its own.
export const LOOSE: Record<string, [string, string]> = { ore: [C.roofTerracotta, C.faluRed], wheat: [C.ochre, C.straw], cement: [C.herring, C.rock] }
export const LIQUID: Record<string, string> = { oil: C.iron, petrol: C.signalRed, wine: C.maroon }
const heaps = new Map<number, THREE.Mesh>()
// A heap in a hold, one unit long and wide and one high, lying on nothing: scale it to the hold and to how full it is.
export function heap(good: number): THREE.Mesh {
  let one = heaps.get(good)
  if (!one) {
    const [tone, light] = LOOSE[GOODS[good].id], chance = rand(3 + good), g = new THREE.Group()
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), ball(1, tone).material)
    const at = mound.geometry.attributes.position
    for (let k = 0; k < at.count; k++) { const lift = 0.86 + chance() * 0.2; at.setXYZ(k, Math.max(-0.5, Math.min(0.5, at.getX(k) * 1.25)), at.getY(k) * 2 * lift, Math.max(-0.5, Math.min(0.5, at.getZ(k) * 1.25))) }
    mound.geometry.computeVertexNormals()
    g.add(mound)
    for (let k = 0; k < 16; k++) { const lump = ball(0.05, k % 2 ? light : tone, (chance() - 0.5) * 0.8, 0.42 + chance() * 0.3, (chance() - 0.5) * 0.7); lump.scale.y = 1.6; g.add(lump) }
    for (const mesh of g.children) mesh.castShadow = mesh.receiveShadow = true
    one = fuse(g).children[0] as THREE.Mesh
    heaps.set(good, one)
  }
  return one.clone()
}
