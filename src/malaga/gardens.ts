import * as THREE from 'three/webgpu'
import { ball, bar, chip, cone, cyl, rand, rbox } from '../kit'
import { C } from '../style'
import {
  GREENS, TAU, arcade, bead, bit, blooms, column, cupola, curve, cypress, feather, hedge, hoop, lathe, made, pierced, plate, raceme, scroll,
  sheet, spin, star, steps, tree, tube, urn, type P2, type P3,
} from './fine'
import { arch, at, azulejos, body, climber, fruitTree, group, palm, person, pot, spire, type Design, type Model, type Paint } from './parts'

const paint = (wall: string, trim: string, roof: string = C.leaf): Paint => ({ wall, trim, roof })
const bed = (w: number, d: number, edge: string, soil: string = C.timberDark) => body({ w, h: 0.012, d, flat: true }, rbox(w, 0.012, d, edge, 0, 0.006, 0, 0.004), chip(w - 0.012, 0.004, d - 0.012, soil, 0, 0.0115, 0))
const basin = (r: number, color: string, y = 0) => group(cyl(r, r * 1.06, 0.016, color, 0, y + 0.008, 0, 8), cyl(r * 0.84, r * 0.84, 0.004, C.teal, 0, y + 0.0155, 0, 8))
const jets = (r: number, h: number, n: number, y: number) => {
  const g = group()
  for (let k = 0; k < n; k++) for (let j = 0; j < 5; j++) {
    const a = (k / n) * Math.PI * 2
    const t = j / 4
    g.add(ball(0.0026, C.white, Math.cos(a) * r * t, y + h * (1 - (t * 1.5 - 0.4) ** 2), Math.sin(a) * r * t))
  }
  return g
}

const water = (from: P3, to: P3, high: number, n = 9, r = 0.0011): THREE.Mesh => tube([...Array(n)].map((_, k): P3 => {
  const t = k / (n - 1)
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * high, from[2] + (to[2] - from[2]) * t]
}), r, C.white, 16, 5)

export const GARDENS: Design[] = [
  {
    id: 'geranios', name: 'Geranium pots', from: 1, note: 'Red and pink pots on every step.', paint: paint(C.white, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.05, d: 0.1, flat: true })
      for (let k = 0; k < 3; k++) {
        g.add(rbox(0.2 - k * 0.0, 0.016 * (3 - k), 0.03, p.wall, 0, 0.008 * (3 - k), -0.035 + k * 0.03, 0.003), chip(0.2, 0.003, 0.004, p.trim, 0, 0.016 * (3 - k) - 0.002, -0.0195 + k * 0.03))
        for (let c = 0; c < 6; c++) g.add(pot((c / 5 - 0.5) * 0.17, -0.036 + k * 0.03, [C.signalRed, C.coral, C.pink, C.white][(c + k) % 4], 0.85, 0.016 * (3 - k)))
      }
      return g
    },
  },
  { id: 'naranjo', name: 'Orange trees', from: 1, note: 'The street tree of the whole south.', paint: paint(C.stone, C.orange), build: (p) => bed(0.2, 0.08, p.wall).add(fruitTree(0.034, p.trim, -0.055, 0, 0.012), fruitTree(0.038, p.trim, 0.045, 0.004, 0.012), chip(0.018, 0.003, 0.018, C.ochre, 0, 0.013, 0.024)) as Model },
  {
    id: 'pitas', name: 'Agave and prickly pear', from: 1, note: 'Dry-hill plants that never need water.', paint: paint(C.rock, C.berry, C.weed),
    build: (p) => {
      const g = bed(0.2, 0.09, p.wall, C.sand)
      for (const [x, s] of [[-0.055, 1], [0.015, 0.7]] as const) for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2
        const leaf = cone(0.0055 * s, 0.05 * s, k % 2 ? C.copper : p.roof, 0, 0, 0, 6)
        leaf.position.set(x + Math.cos(a) * 0.015 * s, 0.014 + 0.018 * s, Math.sin(a) * 0.015 * s)
        leaf.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75)
        g.add(leaf)
      }
      for (const [x, y, r] of [[0.068, 0.028, 0.016], [0.056, 0.05, 0.013], [0.08, 0.052, 0.012], [0.05, 0.071, 0.009], [0.086, 0.071, 0.009]] as const) {
        const pad = ball(r, p.roof, x, y, 0)
        pad.scale.z = 0.35
        g.add(pad, ball(0.0036, p.trim, x + r * 0.5, y + r * 0.9, 0), ball(0.0036, p.trim, x - r * 0.4, y + r * 0.95, 0))
      }
      return g
    },
  },
  { id: 'palmeras', name: 'Palm trio', from: 2, note: 'Three tall palms over a lawn.', paint: paint(C.cream, C.signalRed, C.grass), build: (p) => {
    const g = bed(0.22, 0.09, p.wall, p.roof).add(palm(0.2, -0.05, 0, 0.012, 3), palm(0.15, 0.012, 0.012, 0.012, 7), palm(0.24, 0.062, -0.01, 0.012, 12)) as Model
    for (let k = 0; k < 9; k++) g.add(ball(0.0055, k % 2 ? p.trim : C.signalYellow, (k / 8 - 0.5) * 0.19, 0.016, 0.034))
    return g
  } },
  {
    id: 'buganvilla', name: 'Bougainvillea arch', from: 2, note: 'A white arch lost under purple flowers.', paint: paint(C.white, C.berry),
    build: (p) => {
      const g = bed(0.2, 0.08, C.stone, C.cobble)
      for (const x of [-0.05, 0.05]) g.add(rbox(0.018, 0.1, 0.03, p.wall, x, 0.06, 0, 0.004), climber(0.05, 0.12, x, 0.012, p.trim, x > 0 ? 4 : 9, 0.01))
      const random = rand(6)
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI
        g.add(chip(0.02, 0.018, 0.03, p.wall, Math.cos(a) * 0.05, 0.11 + Math.sin(a) * 0.045, 0))
        for (let j = 0; j < 4; j++) g.add(ball(0.007 + random() * 0.006, j % 4 === 3 ? C.leaf : p.trim, Math.cos(a) * (0.05 + random() * 0.018), 0.114 + Math.sin(a) * (0.05 + random() * 0.018), (random() - 0.3) * 0.045))
      }
      return g.add(pot(-0.082, 0.02, C.coral, 0.9, 0.012), pot(0.082, 0.02, C.signalRed, 0.9, 0.012)) as Model
    },
  },
  { id: 'limones', name: 'Lemon grove', from: 2, note: 'Four lemon trees in blue and white tubs.', paint: paint(C.signalBlue, C.signalYellow), build: (p) => {
    const g = body({ w: 0.21, h: 0.02, d: 0.09, flat: true }, chip(0.21, 0.005, 0.09, C.cobble, 0, 0.0025, 0))
    for (const [x, z] of [[-0.078, 0.01], [-0.026, -0.018], [0.026, 0.01], [0.078, -0.018]]) g.add(rbox(0.028, 0.024, 0.028, C.white, x, 0.016, z, 0.003), azulejos(0.026, 0.012, x, 0.016, z + 0.0135, p.wall, C.white, p.wall), fruitTree(0.022, p.trim, x, z, 0.026))
    return g
  } },
  {
    id: 'fuente', name: 'Tiled fountain', from: 3, note: 'Eight sides of blue tile, and water you can hear.', paint: paint(C.signalBlue, C.white),
    build: (p) => {
      const g = body({ w: 0.16, h: 0.08, d: 0.14, flat: true }, cyl(0.076, 0.08, 0.006, C.stone, 0, 0.003, 0, 8), basin(0.056, p.trim, 0.006), cyl(0.008, 0.012, 0.045, p.trim, 0, 0.04, 0, 10), cyl(0.026, 0.01, 0.012, p.trim, 0, 0.062, 0, 14), cyl(0.022, 0.022, 0.003, C.teal, 0, 0.068, 0, 14), ball(0.006, p.wall, 0, 0.074, 0), jets(0.036, 0.02, 7, 0.055))
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2
        const face = group(azulejos(0.036, 0.011, 0, 0.014, 0.053, p.wall, C.white, C.ochre))
        face.rotation.y = a
        g.add(face)
      }
      return g.add(pot(-0.07, 0.055, C.signalRed), pot(0.07, 0.055, C.coral)) as Model
    },
  },
  {
    id: 'jazmin', name: 'Jasmine wall', from: 3, note: 'White jasmine, the flower of the biznaga.', paint: paint(C.ochre, C.white, C.weed),
    build: (p) => {
      const g = bed(0.21, 0.07, C.stone)
      g.add(rbox(0.2, 0.09, 0.016, p.wall, 0, 0.055, -0.02, 0.004), chip(0.206, 0.008, 0.024, C.roofTerracotta, 0, 0.102, -0.02))
      const random = rand(21)
      for (let k = 0; k < 130; k++) g.add(ball(k % 3 ? 0.0036 : 0.0105, k % 3 ? p.trim : p.roof, (random() - 0.5) * 0.19, 0.03 + Math.sqrt(random()) * 0.08, -0.01 + random() * 0.008 + (k % 3 ? 0.01 : 0)))
      return g.add(chip(0.06, 0.005, 0.018, C.timber, 0.05, 0.028, 0.02), chip(0.004, 0.016, 0.016, C.iron, 0.026, 0.019, 0.02), chip(0.004, 0.016, 0.016, C.iron, 0.074, 0.019, 0.02)) as Model
    },
  },
  { id: 'cipreses', name: 'Cypress walk', from: 3, note: 'Dark green columns, as on the way up to the castle.', paint: paint(C.sand, C.stone, C.moss), build: (p) => {
    const g = bed(0.22, 0.1, p.trim, p.wall)
    for (let k = 0; k < 5; k++) g.add(spire(0.13 + (k % 2) * 0.02, (k - 2) * 0.046, -0.026, 0.012))
    g.add(rbox(0.2, 0.02, 0.016, p.roof, 0, 0.022, 0.034, 0.005))
    return g
  } },
  {
    id: 'acequia', name: 'Moorish water channel', from: 4, note: 'A narrow pool with crossing jets and myrtle hedges.', paint: paint(C.cream, C.green, C.moss),
    build: (p) => {
      const g = body({ w: 0.23, h: 0.03, d: 0.11, flat: true }, chip(0.23, 0.008, 0.11, p.wall, 0, 0.004, 0), chip(0.19, 0.004, 0.024, C.teal, 0, 0.0085, 0), azulejos(0.2, 0.008, 0, 0.006, 0.0545, p.trim))
      for (const z of [-0.034, 0.034]) g.add(rbox(0.19, 0.018, 0.016, p.roof, 0, 0.017, z, 0.005))
      for (let k = 0; k < 6; k++) for (const side of [-1, 1]) for (let j = 0; j < 6; j++) {
        const t = j / 5
        g.add(ball(0.0022, C.white, (k / 5 - 0.5) * 0.16, 0.011 + 0.026 * Math.sin(t * Math.PI * 0.8), side * (0.018 - t * 0.02)))
      }
      return g.add(arch(0.04, 0.066, p.wall, -0.106, 0.004, 0, 0.012, true), arch(0.03, 0.056, p.trim, -0.106, 0.004, 0.0015, 0.012, true), spire(0.09, 0.104, -0.036), spire(0.09, 0.104, 0.036)) as Model
    },
  },
  {
    id: 'pergola', name: 'Rose pergola', from: 4, note: 'Brick pillars and climbing roses to walk under.', paint: paint(C.brick, C.coral, C.timber),
    build: (p) => {
      const g = bed(0.22, 0.1, C.stone, C.cobble)
      const random = rand(14)
      for (const x of [-0.09, -0.03, 0.03, 0.09]) for (const z of [-0.034, 0.034]) g.add(rbox(0.012, 0.09, 0.012, p.wall, x, 0.056, z, 0.002))
      for (const z of [-0.034, 0.034]) g.add(chip(0.216, 0.007, 0.007, p.roof, 0, 0.104, z))
      for (let k = 0; k < 11; k++) g.add(chip(0.005, 0.006, 0.09, p.roof, (k / 10 - 0.5) * 0.2, 0.11, 0))
      for (let k = 0; k < 64; k++) g.add(ball(0.0045 + random() * 0.005, k % 3 ? (k % 2 ? C.leaf : C.weed) : k % 2 ? p.trim : C.jellyBell, (random() - 0.5) * 0.21, 0.106 + random() * 0.014 - (k % 5 === 0 ? random() * 0.05 : 0), (random() - 0.5) * 0.085))
      return g
    },
  },
  {
    id: 'cactus', name: 'Cactus house', from: 4, note: 'Tall cacti among pink stones.', paint: paint(C.clay, C.signalYellow, C.green),
    build: (p) => {
      const g = bed(0.2, 0.1, C.stone, p.wall)
      const cactus = (x: number, z: number, h: number, arms: boolean) => {
        g.add(cyl(0.009, 0.01, h, p.roof, x, 0.012 + h / 2, z, 8), ball(0.009, p.roof, x, 0.012 + h, z), ball(0.0045, p.trim, x, 0.022 + h, z))
        if (arms) for (const side of [-1, 1]) g.add(bar([x, 0.012 + h * 0.45, z], [x + side * 0.02, 0.012 + h * 0.5, z], 0.0055, p.roof, 7), bar([x + side * 0.02, 0.012 + h * 0.5, z], [x + side * 0.02, 0.012 + h * (0.72 + side * 0.08), z], 0.0055, p.roof, 7), ball(0.0055, p.roof, x + side * 0.02, 0.012 + h * (0.72 + side * 0.08), z))
      }
      cactus(-0.055, -0.01, 0.1, true)
      cactus(0.05, -0.016, 0.075, true)
      cactus(0.0, -0.022, 0.12, false)
      for (const [x, z, r] of [[-0.012, 0.022, 0.015], [0.078, 0.02, 0.012], [-0.082, 0.024, 0.011], [0.028, 0.028, 0.009]] as const) g.add(ball(r, C.weed, x, 0.012 + r * 0.7, z), ball(r * 0.34, C.coral, x, 0.012 + r * 1.65, z))
      return g
    },
  },
  {
    id: 'naranjos', name: 'Orange tree court', from: 5, note: 'A cloister of horseshoe arches, star tiles, water channels and orange trees in flower, as beside the cathedral.', paint: paint(C.stone, C.orange, C.cream),
    build: (p) => {
      const g = body({ w: 0.27, h: 0.07, d: 0.14, flat: true }, rbox(0.27, 0.006, 0.15, p.wall, 0, 0.003, 0, 0.001))
      const Y = 0.006
      // The floor: stars and crosses, with a border.
      for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) {
        const [x, z] = [(i - 7.5) * 0.0162, (j - 3.5) * 0.0162 + 0.004]
        g.add(bit(0.0156, 0.0012, 0.0156, (i + j) % 2 ? p.roof : C.sand, x, Y, z))
        if ((i + j) % 2) g.add(star(0.0074, 0.0014, i % 4 < 2 ? C.signalBlue : C.tealDeep, x, Y + 0.0004, z), star(0.0034, 0.0016, C.ochre, x, Y + 0.0007, z))
      }
      // The cloister behind, with a tiled dado and a roof of barrel tiles.
      const wall = group(arcade(9, 0.0285, 0.05, C.white, { kind: 'moor', back: C.roofTile, columns: C.cream, trim: C.ochre, depth: 0.008 }), bit(0.268, 0.004, 0.016, C.white, 0, 0.0525, 0), bit(0.268, 0.002, 0.012, C.signalBlue, 0, 0.0498, 0.0004))
      for (let k = 0; k < 40; k++) wall.add(tube([[-0.132 + k * 0.00677, 0.064, -0.008], [-0.132 + k * 0.00677, 0.0555, 0.0135]], 0.0025, k % 6 === 2 ? C.roofTile : C.roofTerracotta, 1, 6))
      g.add(at(wall, 0, Y, -0.064))
      // An octagonal basin with two bowls; channels run from it to the trees.
      g.add(lathe([[0.0325, 0], [0.034, 0.002], [0.034, 0.012], [0.0315, 0.014], [0.0295, 0.0125], [0.0295, 0.008]], p.wall, 0, Y, 0.012, 8), at(lathe([[0.0296, 0], [0, 0.0002]], C.waterBody, 0, 0, 0, 8), 0, Y + 0.0105, 0.012), lathe([[0.005, 0], [0.007, 0.003], [0.0036, 0.007], [0.0036, 0.016], [0.0165, 0.021], [0.0175, 0.0235], [0.015, 0.0235], [0.0145, 0.022]], C.white, 0, Y + 0.008, 0.012, 14), at(lathe([[0.0148, 0], [0, 0.0002]], C.waterBody, 0, 0, 0, 14), 0, Y + 0.0302, 0.012), lathe([[0.003, 0], [0.002, 0.008], [0.0085, 0.0115], [0.0092, 0.0135], [0.0075, 0.0135], [0, 0.0125]], C.white, 0, Y + 0.03, 0.012, 12))
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * TAU
        g.add(at(azulejos(0.022, 0.0085, 0, 0, 0, C.signalBlue), Math.sin(a) * 0.0315, Y + 0.007, 0.012 + Math.cos(a) * 0.0315, a), water([Math.sin(a) * 0.0085, Y + 0.043, 0.012 + Math.cos(a) * 0.0085], [Math.sin(a) * 0.0138, Y + 0.031, 0.012 + Math.cos(a) * 0.0138], 0.003, 7, 0.0008), water([Math.sin(a) * 0.0165, Y + 0.0315, 0.012 + Math.cos(a) * 0.0165], [Math.sin(a) * 0.025, Y + 0.011, 0.012 + Math.cos(a) * 0.025], 0.005, 7, 0.0009))
      }
      g.add(water([0, Y + 0.043, 0.012], [0.0005, Y + 0.047, 0.012], 0.007, 5, 0.0012))
      for (const s of [-1, 1]) g.add(bit(0.098, 0.0026, 0.0075, C.white, s * 0.084, Y + 0.0006, 0.012), bit(0.097, 0.003, 0.004, C.waterBody, s * 0.084, Y + 0.0008, 0.012))
      // Trees in round beds, with fruit and blossom; low box between them.
      let n = 0
      for (const x of [-0.108, -0.066, 0.066, 0.108]) for (const z of [-0.026, 0.05]) {
        n++
        g.add(lathe([[0.0125, 0], [0.0125, 0.0036], [0.0105, 0.0036]], C.roofTerracotta, x, Y, z, 14), lathe([[0.0105, 0.003], [0, 0.0032]], C.timberDark, x, Y, z, 12), tree(0.05, 0.0165, x, z, Y, GREENS, { seed: n + 2, boughs: 4, fruit: p.trim, tufts: 22, size: 0.66, lean: 0.03 }))
        for (let k = 0; k < 7; k++) g.add(bead(0.0013, C.white, x + Math.cos(k * 2.4) * 0.016, Y + 0.038 + Math.sin(k * 1.7) * 0.008, z + Math.abs(Math.sin(k * 2.4)) * 0.016))
      }
      for (const s of [-1, 1]) g.add(hedge(0.03, 0.007, 0.007, s * 0.087, Y, -0.026, 0, 3), hedge(0.03, 0.007, 0.007, s * 0.087, Y, 0.05, 0, 6), urn(0.014, C.white, s * 0.128, Y, 0.066, C.coral), at(group(bit(0.026, 0.002, 0.009, C.white, 0, 0.0085, 0), azulejos(0.026, 0.0075, 0, 0.004, 0.0036, C.green)), s * 0.043, Y, 0.066))
      return g.add(at(person(0, 0, C.berry), -0.022, Y, 0.06, 0, 0.8), at(person(0, 0, C.navy), 0.03, Y, -0.034, 0, 0.8)) as Model
    },
  },
  {
    id: 'concepcion', name: 'Wisteria pavilion', from: 5, note: 'An iron pavilion on a tiled terrace, dripping with wisteria, over a lily pond. After La Concepción gardens.', paint: paint(C.green, C.violet, C.white),
    build: (p) => {
      const g = body({ w: 0.25, h: 0.15, d: 0.15, flat: false }, plate(curve([[-0.12, -0.05], [0, -0.07], [0.12, -0.05], [0.126, 0.03], [0.07, 0.07], [-0.04, 0.074], [-0.122, 0.04]], 40), 0.004, C.grass))
      const Y = 0.004
      // Three steps, a star on the floor.
      for (let k = 0; k < 3; k++) g.add(lathe([[0.07 - k * 0.0065, 0], [0.07 - k * 0.0065, 0.0036], [0, 0.0036]], k % 2 ? C.stone : p.roof, 0, Y + k * 0.0036, -0.012, 8))
      const F = Y + 0.0108
      for (let k = 0; k < 8; k++) g.add(at(bit(0.012, 0.001, 0.04, k % 2 ? C.signalBlue : C.ochre), Math.sin((k / 8) * TAU) * 0.024, F + 0.0004, -0.012 + Math.cos((k / 8) * TAU) * 0.024, (k / 8) * TAU))
      g.add(star(0.022, 0.0016, p.roof, 0, F + 0.0006, -0.012))
      // Eight pairs of slender iron columns with scrolls and lace between them.
      const R = 0.05
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * TAU
        const [x, z] = [Math.sin(a) * R, Math.cos(a) * R - 0.012]
        const b = (k / 8) * TAU
        const side = 2 * R * Math.sin(Math.PI / 8)
        const mid = R * Math.cos(Math.PI / 8)
        g.add(column(0.078, 0.0019, p.wall, x, F, z, 8), bead(0.0028, C.ochre, x, F + 0.052, z))
        const lace = group(pierced(side, 0.02, 0.0024, p.wall, [{ x: 0, y: -0.004, w: side * 0.68, h: 0.0165 }, { x: -side * 0.41, y: 0.011, w: 0.0044, h: 0.0044, kind: 'eye' }, { x: side * 0.41, y: 0.011, w: 0.0044, h: 0.0044, kind: 'eye' }]), scroll(0.0052, p.wall, -side * 0.37, -0.002, 0, 1, 0.0009), scroll(0.0052, p.wall, side * 0.37, -0.002, 0, -1, 0.0009))
        g.add(at(lace, Math.sin(b) * mid, F + 0.0585, Math.cos(b) * mid - 0.012, b))
        if (k !== 0) {
          const low = group(bit(side * 0.94, 0.0014, 0.0014, p.wall, 0, 0.0165, 0), bit(side * 0.94, 0.0014, 0.0014, p.wall, 0, 0.003, 0))
          for (let j = 0; j < 4; j++) low.add(hoop(0.0042, 0.0007, p.wall, (j - 1.5) * side * 0.23, 0.0098, 0, false, 12))
          g.add(at(low, Math.sin(b) * mid, F, Math.cos(b) * mid - 0.012, b))
        }
      }
      g.add(lathe([[0.052, 0], [0.057, 0.001], [0.057, 0.004], [0.053, 0.006]], p.wall, 0, F + 0.078, -0.012, 8), cupola(0.049, p.wall, C.ochre, 0, F + 0.083, -0.012, { tall: 0.62, ribs: 16 }))
      // Wisteria over the eaves: a mat of leaves and long racemes, longest at the front corners.
      const random = rand(31)
      for (let k = 0; k < 70; k++) {
        const a = random() * TAU
        const r = 0.05 + random() * 0.009
        g.add(bead(0.0042 + random() * 0.0028, [C.leaf, C.leafLight, C.weed, p.trim][k % 4], Math.sin(a) * r, F + 0.083 + random() * 0.007 - (r - 0.05) * 0.3, Math.cos(a) * r - 0.012))
      }
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * TAU + random() * 0.1
        const front = Math.cos(a) > 0.55 && Math.abs(Math.sin(a)) < 0.45
        g.add(raceme(Math.sin(a) * 0.057, F + 0.08, Math.cos(a) * 0.057 - 0.012, (front ? 0.012 : 0.022) + random() * 0.018, k % 3 ? p.trim : C.jellyGlow, C.jellyBell, 0.0046))
      }
      for (const a of [2.0, 4.3, 0.95]) g.add(tube([[Math.sin(a) * 0.056, Y, Math.cos(a) * 0.056 - 0.012], [Math.sin(a + 0.12) * 0.053, F + 0.03, Math.cos(a + 0.12) * 0.053 - 0.012], [Math.sin(a - 0.06) * 0.054, F + 0.06, Math.cos(a - 0.06) * 0.054 - 0.012], [Math.sin(a) * 0.056, F + 0.084, Math.cos(a) * 0.056 - 0.012]], 0.0022, C.timber, 14, 6))
      // A pond with lilies, a path, beds and urns.
      const pond = curve([[0.056, 0.03], [0.09, 0.02], [0.114, 0.034], [0.1, 0.054], [0.07, 0.06], [0.05, 0.048]], 36)
      g.add(plate(pond, 0.0036, C.waterBody, Y - 0.001))
      pond.forEach(([x, z], k) => { if (k % 2 === 0) g.add(at(ball(0.0034, k % 4 ? C.stone : C.rock), x, Y + 0.0014, z)) })
      for (const [x, z, c] of [[0.074, 0.036, C.pink], [0.09, 0.032, C.white], [0.084, 0.05, C.coral], [0.1, 0.044, C.white], [0.066, 0.048, C.pink]] as const) {
        g.add(lathe([[0.0052, 0], [0, 0.0004]], C.green, x, Y + 0.0032, z, 12))
        for (let k = 0; k < 6; k++) g.add(at(spin(bead(0.0014, c), 0, 0, 0), x + Math.cos(k * 1.05) * 0.0017, Y + 0.0046, z + Math.sin(k * 1.05) * 0.0017))
      }
      for (let k = 0; k < 7; k++) g.add(at(plate(curve([[-0.008, -0.003], [0.007, -0.004], [0.0085, 0.003], [-0.006, 0.0042]], 14), 0.0014, C.stone), -0.004 + Math.sin(k * 0.7) * 0.006, Y, 0.062 + k * 0.0002 - k * 0.0014))
      const beds: P2[] = []
      for (let k = 0; k < 24; k++) beds.push([-0.112 + (k % 8) * 0.0074 + random() * 0.003, 0.022 + Math.floor(k / 8) * 0.011 + random() * 0.003])
      g.add(blooms(beds, Y + 0.0045, [p.trim, C.white, C.pink, C.jellyGlow], 0.0044), tree(0.1, 0.034, -0.098, -0.03, Y, GREENS, { seed: 9, tufts: 26 }), feather(0.1, 0.1, -0.03, Y, 6), cypress(0.09, 0.076, -0.048, Y), cypress(0.08, -0.066, -0.054, Y), urn(0.018, p.roof, -0.036, Y, 0.052, C.pink), urn(0.018, p.roof, 0.034, Y, 0.054, C.pink))
      return g.add(at(group(bit(0.026, 0.002, 0.008, p.roof, 0, 0.009, 0), bit(0.026, 0.008, 0.0016, p.roof, 0, 0.0145, -0.004), bit(0.0022, 0.009, 0.007, p.roof, -0.011, 0.0045, 0), bit(0.0022, 0.009, 0.007, p.roof, 0.011, 0.0045, 0)), 0, F, -0.026)) as Model
    },
  },
  {
    id: 'arboreto', name: 'Arboretum', from: 5, note: 'A palm house and rare trees from everywhere the ships have been, along a winding path.', paint: paint(C.white, C.violet, C.leaf),
    build: (p) => {
      const g = body({ w: 0.29, h: 0.17, d: 0.15, flat: true }, plate(curve([[-0.14, -0.056], [-0.05, -0.076], [0.06, -0.074], [0.14, -0.05], [0.146, 0.03], [0.09, 0.072], [-0.02, 0.078], [-0.12, 0.066], [-0.148, 0.01]], 48), 0.005, C.grass))
      const Y = 0.005
      // The palm house: glass on white ribs, with the tallest palms inside it.
      const [bx, bz] = [0.008, -0.034]
      g.add(at(rbox(0.1, 0.008, 0.05, C.stone, 0, 0.004, 0, 0.001), bx, Y, bz))
      const vault = (r: number, long: number, x: number, y: number, n: number) => {
        for (let k = 0; k < n; k++) for (let j = 0; j < 9; j++) {
          const [a, b] = [(j / 9) * Math.PI, ((j + 1) / 9) * Math.PI]
          const [px, py, pz] = [x + ((k + 0.5) / n - 0.5) * long, y + Math.sin((a + b) / 2) * r, -Math.cos((a + b) / 2) * r]
          const m = lit(0.93 * (long / n), (r * Math.PI) / 9 - 0.0006, j % 3 === 1)
          m.position.set(bx + px, py, bz + pz)
          m.rotation.x = Math.PI / 2 - (a + b) / 2
          m.rotation.x = -(Math.PI / 2 - (a + b) / 2)
          g.add(m)
        }
        for (let k = 0; k <= n; k++) g.add(tube([...Array(13)].map((_, j): P3 => [bx + x + (k / n - 0.5) * long, y + Math.sin((j / 12) * Math.PI) * r * 1.02, bz - Math.cos((j / 12) * Math.PI) * r * 1.02]), 0.0012, p.wall, 16, 5))
        for (const j of [2, 4.5, 7]) g.add(bit(long, 0.0016, 0.0016, p.wall, bx + x, y + Math.sin((j / 9) * Math.PI) * r * 1.02, bz - Math.cos((j / 9) * Math.PI) * r * 1.02))
      }
      const lit = (w: number, h: number, late: boolean): THREE.Mesh => {
        const m = made(new THREE.BoxGeometry(w, h, 0.0012), late ? C.mint : C.paleBlue)
        m.castShadow = false
        return m
      }
      vault(0.021, 0.034, -0.032, Y + 0.02, 4)
      vault(0.021, 0.034, 0.032, Y + 0.02, 4)
      for (const s of [-1, 1]) {
        g.add(bit(0.034, 0.013, 0.042, C.paleBlue, bx + s * 0.032, Y + 0.0145, bz))
        for (let k = 0; k < 5; k++) g.add(bit(0.0014, 0.014, 0.0436, p.wall, bx + s * 0.032 + (k - 2) * 0.0084, Y + 0.0145, bz))
        g.add(lathe([[0.021, 0], [0.0215, 0.001], [0, 0.001]], p.wall, bx + s * 0.049, Y + 0.02, bz, 12))
      }
      g.add(lathe([[0.023, 0], [0.023, 0.03]], C.paleBlue, bx, Y + 0.008, bz, 16), lathe([[0.0245, 0], [0.0245, 0.003], [0.022, 0.004]], p.wall, bx, Y + 0.037, bz, 16), cupola(0.023, C.mint, p.wall, bx, Y + 0.04, bz, { tall: 1.05, ribs: 14 }))
      for (let k = 0; k < 14; k++) g.add(bit(0.0016, 0.03, 0.0016, p.wall, bx + Math.sin((k / 14) * TAU) * 0.0235, Y + 0.023, bz + Math.cos((k / 14) * TAU) * 0.0235))
      g.add(at(pierced(0.018, 0.026, 0.006, p.wall, [{ x: 0, w: 0.0115, h: 0.021 }]), bx, Y + 0.004, bz + 0.026), bit(0.011, 0.02, 0.002, C.green, bx, Y + 0.0145, bz + 0.024), steps(0.02, 2, 0.003, 0.005, C.stone, bx, Y, bz + 0.032))
      // Paths of pale gravel, a pond with a red bridge.
      const path: P2[] = [[-0.13, 0.05], [-0.09, 0.036], [-0.05, 0.05], [-0.01, 0.046], [0.012, 0.018], [0.05, 0.03], [0.09, 0.05], [0.13, 0.03]]
      const way = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z)))
      g.add(sheet((u, v) => {
        const at0 = way.getPoint(u)
        const t = way.getTangent(u)
        return [at0.x - t.z * (v - 0.5) * 0.012, Y + 0.0012, at0.z + t.x * (v - 0.5) * 0.012]
      }, 50, 1, C.sand))
      const pond = curve([[0.03, 0.052], [0.056, 0.044], [0.084, 0.06], [0.064, 0.072], [0.034, 0.07]], 30)
      g.add(plate(pond, 0.0026, C.waterBody, Y - 0.0006))
      pond.forEach(([x, z], k) => { if (k % 2) g.add(at(ball(0.003, k % 4 === 1 ? C.stone : C.rock), x, Y + 0.001, z)) })
      const arc = (t: number, z: number): P3 => [0.03 + t * 0.05, Y + 0.003 + Math.sin(t * Math.PI) * 0.011, z]
      g.add(sheet((u, v) => arc(u, 0.056 + v * 0.01), 12, 1, C.timber))
      for (const z of [0.056, 0.066]) {
        g.add(tube([0, 0.25, 0.5, 0.75, 1].map((t): P3 => [arc(t, z)[0], arc(t, z)[1] + 0.0085, z]), 0.0009, C.signalRed, 14, 5))
        for (let k = 0; k < 7; k++) g.add(bit(0.0011, 0.0085, 0.0011, C.signalRed, arc(k / 6, z)[0], arc(k / 6, z)[1] + 0.0042, z))
      }
      // Trees. The great fig, with buttress roots and roots let down from its boughs.
      g.add(tree(0.115, 0.05, -0.1, -0.026, Y, [C.moss, C.weed, C.leaf], { seed: 5, boughs: 6, tufts: 34, size: 0.52, bark: C.rock }))
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU
        g.add(sheet((u, v) => [-0.1 + Math.cos(a) * (0.003 + u * 0.017), Y + v * (1 - u) ** 1.8 * 0.027, -0.026 + Math.sin(a) * (0.003 + u * 0.017)], 7, 1, C.rock))
        if (k < 6) g.add(tube([[-0.1 + Math.cos(a) * 0.033, Y + 0.074, -0.026 + Math.sin(a) * 0.026], [-0.1 + Math.cos(a) * 0.031, Y + 0.03, -0.026 + Math.sin(a) * 0.024], [-0.1 + Math.cos(a) * 0.032, Y, -0.026 + Math.sin(a) * 0.025]], 0.0009, C.rock, 8, 4))
      }
      // The dragon tree: an umbrella on a bundle of bare arms.
      const [dx, dz] = [-0.044, 0.018]
      g.add(tube([[dx, Y, dz], [dx, Y + 0.028, dz]], 0.0052, C.rock, 3, 8))
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU
        const r = k % 3 ? 0.019 : 0.009
        g.add(tube([[dx, Y + 0.024, dz], [dx + Math.cos(a) * r * 0.5, Y + 0.036, dz + Math.sin(a) * r * 0.5], [dx + Math.cos(a) * r, Y + 0.05, dz + Math.sin(a) * r]], 0.0024, C.rock, 6, 6))
        for (let j = 0; j < 14; j++) {
          const b = j * 2.4
          const up = 0.35 + (j % 3) * 0.3
          g.add(bar([dx + Math.cos(a) * r, Y + 0.05, dz + Math.sin(a) * r], [dx + Math.cos(a) * r + Math.cos(b) * 0.0115, Y + 0.05 + up * 0.0105, dz + Math.sin(a) * r + Math.sin(b) * 0.0115], 0.0009, j % 2 ? C.green : C.weed, 3))
        }
      }
      // A monkey puzzle, tier on tier.
      const [mx, mz] = [0.076, -0.036]
      g.add(lathe([[0.0042, 0], [0.0018, 0.124]], C.timber, mx, Y, mz, 7))
      for (let f = 0; f < 8; f++) for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU + f * 0.5
        const [r, y] = [0.031 * (1 - f / 8.6), Y + 0.032 + f * 0.0122]
        g.add(tube([[mx, y, mz], [mx + Math.cos(a) * r * 0.6, y - 0.002, mz + Math.sin(a) * r * 0.6], [mx + Math.cos(a) * r, y + 0.0055, mz + Math.sin(a) * r]], 0.0023, f % 2 ? C.moss : C.green, 8, 5))
      }
      // A jacaranda in flower, a palm from the south, a traveller's fan, bamboo.
      g.add(tree(0.08, 0.034, 0.114, 0.012, Y, [p.trim, C.jellyGlow, p.trim], { seed: 12, tufts: 28 }), feather(0.13, -0.05, -0.052, Y, 4), feather(0.075, 0.134, -0.02, Y, 11))
      for (let k = 0; k < 9; k++) {
        const a = -1.15 + k * 0.2875
        g.add(tube([[-0.124, Y, 0.032], [-0.124 + Math.sin(a) * 0.02, Y + Math.cos(a) * 0.02, 0.032]], 0.0011, C.leafLight, 3, 5), at(spin(sheet((u, v) => [(v - 0.5) * 0.0085 * Math.sin(Math.PI * (0.06 + u * 0.92)), 0.018 + u * 0.026, Math.abs(v - 0.5) * 0.003], 6, 2, k % 2 ? C.leaf : C.weed), 0, 0, -a), -0.124, Y, 0.032))
      }
      const random = rand(17)
      for (let k = 0; k < 16; k++) {
        const [x, z, h] = [0.03 + random() * 0.03 + 0.016, -0.066 + random() * 0.012, 0.05 + random() * 0.03]
        g.add(bar([x, Y, z], [x + (random() - 0.5) * 0.014, Y + h, z], 0.0009, k % 2 ? C.leafLight : C.ochre, 5), bead(0.0034, C.leaf, x + (random() - 0.5) * 0.012, Y + h * 0.9, z), bead(0.003, C.leafLight, x + (random() - 0.5) * 0.012, Y + h * 0.7, z))
      }
      // Beds along the path, each with a little label.
      for (const [x, z, c] of [[-0.082, 0.058, [C.coral, C.signalRed, C.white]], [-0.018, 0.064, [C.signalYellow, C.orange, C.white]], [0.104, 0.046, [C.berry, C.pink, C.white]], [-0.014, 0.012, [C.white, p.trim, C.jellyGlow]]] as [number, number, string[]][]) {
        g.add(blooms([...Array(13)].map((_, k): P2 => [x + Math.cos(k * 2.4) * Math.sqrt(k) * 0.0038, z + Math.sin(k * 2.4) * Math.sqrt(k) * 0.0026]), Y + 0.004, c, 0.0036), bit(0.0008, 0.008, 0.0008, C.iron, x + 0.017, Y + 0.004, z + 0.006), spin(bit(0.0062, 0.004, 0.0008, C.white, x + 0.017, Y + 0.009, z + 0.006), -0.3))
      }
      return g.add(at(person(0, 0, C.signalBlue), -0.064, Y, 0.044, 0, 0.8), at(person(0, 0, C.coral), 0.028, Y, 0.03, 0, 0.8)) as Model
    },
  },
]
