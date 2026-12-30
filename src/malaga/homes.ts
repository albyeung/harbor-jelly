import * as THREE from 'three/webgpu'
import { ball, bar, bulb, chip, cyl, hull, prism, rand, rbox } from '../kit'
import { C } from '../style'
import {
  TAU, arcade, around, balustrade, bead, bit, blooms, column, cornice, crown, cupola, curve, cypress, feather, figure, glassy, hedge, inset,
  lathe, made, oval, pierced, plate, rail, scroll, sheet, spin, statue, steps, tree, trimmed, tube, urn, type P2, type P3,
} from './fine'
import {
  arch, at, awning, azulejos, balcony, band, body, cierro, climber, disc, door, group, hip, lamplight, merlons, palm, parasol, person, pot, ring,
  spire, string, tiles, win, windows, type Design, type Model, type Paint,
} from './parts'

const D = 0.17
const F = D / 2
const paint = (wall: string, trim: string, roof: string = C.roofTerracotta): Paint => ({ wall, trim, roof })
const box = (w: number, h: number, color: string, x = 0, y = 0, z = 0, d = D) => rbox(w, h, d, color, x, y + h / 2, z, 0.006)

// A six-sided block with a top that may be smaller, twisted or pushed aside: the cut stone of the cubist house.
const shard = (w: number, d: number, h: number, color: string, o: { sx?: number; sz?: number; dx?: number; dz?: number; twist?: number; dy?: number } = {}): THREE.Mesh => {
  const { sx = 1, sz = 1, dx = 0, dz = 0, twist = 0, dy = 0 } = o
  const low = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3((a * w) / 2, 0, (b * d) / 2))
  const top = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3((a * w * sx) / 2, h + a * dy, (b * d * sz) / 2).applyAxisAngle(THREE.Object3D.DEFAULT_UP, twist).add(new THREE.Vector3(dx, 0, dz)))
  const p: number[] = []
  const face = (...v: THREE.Vector3[]) => { for (const k of [0, 1, 2, 0, 2, 3]) p.push(...v[k].toArray()) }
  face(top[3], top[2], top[1], top[0])
  for (let k = 0; k < 4; k++) face(low[(k + 1) % 4], low[k], top[k], top[(k + 1) % 4])
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  geo.computeVertexNormals()
  const mesh = made(geo, color)
  return mesh
}

export const HOMES: Design[] = [
  // ------------------------------------------------------------------ level 1
  {
    id: 'casamata', name: 'Casa mata', from: 1, note: 'The one-storey house of the old fishing quarters.', paint: paint(C.white, C.signalBlue),
    build: (p) => body({ w: 0.21, h: 0.115, d: D, flat: true },
      box(0.21, 0.11, p.wall), rbox(0.212, 0.026, D + 0.003, p.trim, 0, 0.013, 0, 0.003), band(0.21, D, 0.111, p.wall, 0.012, 0.005), band(0.19, D - 0.02, 0.117, p.roof, 0.003, 0),
      door(0.03, 0.062, -0.012, F, p.trim), win(0.026, 0.032, 0.062, 0.064, F, { grille: C.white, box: true }), win(0.026, 0.032, -0.07, 0.064, F, { grille: C.white, box: true }),
      chip(0.02, 0.026, 0.02, p.wall, 0.07, 0.132, -0.03), pot(0.03, F + 0.018), pot(-0.045, F + 0.018, C.coral)),
  },
  {
    id: 'hut', name: 'Boat shed home', from: 1, note: 'Planks, oars and nets, right by the sand.', paint: paint(C.paleBlue, C.white, C.timber),
    build: (p) => {
      const g = body({ w: 0.18, h: 0.09, d: D, flat: false }, box(0.18, 0.09, p.wall), tiles(0.18, D, 0.07, p.roof, 0.09), door(0.052, 0.07, 0.035, F, p.trim, C.timberDark), win(0.03, 0.028, -0.045, 0.055, F, { frame: p.trim, shut: p.trim }))
      for (let k = 0; k < 11; k++) g.add(chip(0.002, 0.086, 0.003, C.herring, (k / 10 - 0.5) * 0.17, 0.045, F + 0.001))
      for (const [x, lean] of [[0.082, 0.02], [0.092, -0.01]]) g.add(bar([x, 0, F + 0.024], [x + lean, 0.12, F + 0.008], 0.003, C.timber, 6), chip(0.012, 0.03, 0.004, C.signalRed, x + lean, 0.118, F + 0.009))
      for (let k = 0; k < 4; k++) g.add(ball(0.007, k % 2 ? C.orange : C.white, -0.085 + k * 0.011, 0.075 - Math.sin((k / 3) * Math.PI) * 0.012, F + 0.008))
      const skiff = hull(0.09, 0.04, 0.012, 0.008, C.signalBlue, C.white)
      skiff.rotation.set(Math.PI, 0.25, 0)
      return g.add(at(group(skiff), -0.05, 0.016, F + 0.04)) as Model
    },
  },
  {
    id: 'cortijo', name: 'Cortijo', from: 1, note: 'A little country farmhouse under barrel tiles.', paint: paint(C.white, C.green),
    build: (p) => body({ w: 0.22, h: 0.095, d: D, flat: false },
      box(0.14, 0.1, p.wall, -0.04), at(tiles(0.14, D, 0.052, p.roof, 0), -0.04, 0.1, 0), box(0.08, 0.075, p.wall, 0.07, 0, -0.01, D - 0.02), at(tiles(0.078, D - 0.02, 0.04, p.roof, 0), 0.07, 0.075, -0.01),
      door(0.036, 0.06, -0.04, F, p.trim, C.cream, 'round'), win(0.022, 0.026, -0.088, 0.06, F, { shut: p.trim }), win(0.024, 0.026, 0.07, 0.045, F - 0.01, { shut: p.trim, box: true }),
      chip(0.022, 0.06, 0.022, p.wall, -0.09, 0.15, -0.02), chip(0.028, 0.006, 0.028, p.roof, -0.09, 0.181, -0.02), pot(0.01, F + 0.014, C.pink)),
  },
  // ------------------------------------------------------------------ level 2
  {
    id: 'pueblo', name: 'White village', from: 2, note: 'Stacked white cubes with a stair outside, as in Frigiliana.', paint: paint(C.white, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.21, h: 0.175, d: D, flat: true }, box(0.21, 0.09, p.wall), box(0.13, 0.085, p.wall, -0.04, 0.09, -0.015, D - 0.03), box(0.06, 0.04, p.wall, -0.06, 0.175, -0.03, 0.08))
      for (let k = 0; k < 7; k++) g.add(chip(0.014, 0.013 * (k + 1), 0.03, p.wall, 0.02 + (6 - k) * 0.0135, 0.0065 * (k + 1), F + 0.014), chip(0.014, 0.0025, 0.031, p.roof, 0.02 + (6 - k) * 0.0135, 0.013 * (k + 1), F + 0.014))
      return g.add(door(0.03, 0.055, -0.062, F, p.trim), at(door(0.026, 0.05, 0, 0, p.trim), 0.004, 0.09, F - 0.015 - 0.015 + 0.0), win(0.022, 0.026, -0.07, 0.135, F - 0.03, { shut: p.trim, box: true }), win(0.018, 0.02, 0.07, 0.07, F, { frame: p.trim }),
        chip(0.075, 0.012, 0.004, p.wall, 0.066, 0.096, F - 0.002), pot(-0.03, F + 0.014, C.signalRed), pot(-0.095, F + 0.014, C.coral), pot(0.05, F - 0.03, C.signalRed, 1, 0.09), pot(0.085, F - 0.03, C.pink, 1, 0.09)) as Model
    },
  },
  {
    id: 'corralon', name: 'Corralón', from: 2, note: 'Homes round a shared courtyard, as in La Trinidad and El Perchel.', paint: paint(C.cream, C.green),
    build: (p) => {
      const g = body({ w: 0.23, h: 0.15, d: D, flat: false })
      for (const x of [-0.088, 0.088]) g.add(box(0.054, 0.15, p.wall, x), at(tiles(0.054, D, 0.032, p.roof, 0), x, 0.15, 0), win(0.02, 0.024, x, 0.11, F, { shut: p.trim, box: true }), win(0.02, 0.024, x, 0.045, F, { grille: C.iron }))
      g.add(box(0.13, 0.15, p.wall, 0, 0, -0.05, 0.07), at(tiles(0.122, 0.07, 0.03, p.roof, 0), 0, 0.15, -0.05), chip(0.124, 0.006, 0.04, C.timber, 0, 0.078, 0.003), chip(0.124, 0.004, 0.004, p.trim, 0, 0.106, 0.021), chip(0.124, 0.008, 0.05, p.roof, 0, 0.152, 0.004))
      for (let k = 0; k < 13; k++) g.add(chip(0.002, 0.026, 0.002, p.trim, (k / 12 - 0.5) * 0.12, 0.093, 0.021))
      for (const x of [-0.058, 0, 0.058]) g.add(cyl(0.0035, 0.0035, 0.15, C.timberDark, x, 0.075, 0.02, 6))
      for (const x of [-0.03, 0.03]) g.add(at(door(0.02, 0.044, 0, 0, p.trim), x, 0.082, -0.013), door(0.022, 0.05, x, -0.013, p.trim))
      for (let k = 0; k < 6; k++) g.add(pot((k / 5 - 0.5) * 0.105, 0.028, [C.signalRed, C.coral, C.pink][k % 3], 0.75, 0.108))
      return g.add(cyl(0.016, 0.018, 0.018, C.stone, 0, 0.009, 0.055, 14), cyl(0.013, 0.013, 0.004, C.paleBlue, 0, 0.018, 0.055, 14), pot(-0.04, 0.06, C.coral), pot(0.04, 0.06, C.signalRed)) as Model
    },
  },
  {
    id: 'barrio', name: 'Barrio house', from: 2, note: 'Two floors, a flat parapet and an iron balcony.', paint: paint(C.ochre, C.white, C.cream),
    build: (p) => body({ w: 0.18, h: 0.17, d: D, flat: true },
      box(0.18, 0.165, p.wall), band(0.18, D, 0.088, p.trim, 0.008, 0.004), band(0.18, D, 0.166, p.trim, 0.012, 0.008), box(0.176, 0.012, p.wall, 0, 0.17), rbox(0.183, 0.02, D + 0.004, p.roof, 0, 0.01, 0, 0.003),
      door(0.034, 0.062, 0.036, F, C.green, p.trim), win(0.03, 0.034, -0.042, 0.05, F, { frame: p.trim, grille: C.iron }), at(door(0.026, 0.05, 0, 0, C.green, p.trim), 0.042, 0.094, F), at(door(0.026, 0.05, 0, 0, C.green, p.trim), -0.042, 0.094, F),
      balcony(0.05, 0.042, 0.093, F), balcony(0.05, -0.042, 0.093, F), pot(0.055, F + 0.02, C.signalRed, 0.7, 0.098), pot(-0.055, F + 0.02, C.coral, 0.7, 0.098)),
  },
  // ------------------------------------------------------------------ level 3
  {
    id: 'patio', name: 'Patio house', from: 3, note: 'An open arch onto a tiled patio with a palm in it.', paint: paint(C.white, C.signalBlue),
    build: (p) => body({ w: 0.22, h: 0.16, d: D, flat: false },
      box(0.22, 0.155, p.wall, 0, 0, -0.02, D - 0.04), at(tiles(0.22, D - 0.03, 0.04, p.roof, 0), 0, 0.155, -0.015), chip(0.22, 0.006, 0.05, C.stone, 0, 0.003, F - 0.01), arch(0.085, 0.11, C.cobble, 0, 0, F - 0.034, 0.006), arch(0.074, 0.103, C.moss, 0, 0, F - 0.032, 0.008),
      azulejos(0.05, 0.032, -0.082, 0.02, F - 0.036, p.trim), azulejos(0.05, 0.032, 0.082, 0.02, F - 0.036, p.trim),
      win(0.024, 0.032, -0.08, 0.075, F - 0.038, { grille: C.iron }), win(0.024, 0.032, 0.08, 0.075, F - 0.038, { grille: C.iron }), win(0.022, 0.026, -0.08, 0.128, F - 0.038, { shut: p.trim }), win(0.022, 0.026, 0.08, 0.128, F - 0.038, { shut: p.trim }), win(0.022, 0.024, 0, 0.13, F - 0.038, { shut: p.trim, box: true }),
      palm(0.1, 0.014, F - 0.012), cyl(0.012, 0.014, 0.016, C.stone, -0.02, 0.011, F, 8), cyl(0.009, 0.009, 0.004, C.teal, -0.02, 0.019, F, 8), pot(0.055, F + 0.002, C.coral), pot(-0.055, F + 0.002, C.signalRed)),
  },
  {
    id: 'balcones', name: 'Balcony house', from: 3, note: 'Three floors of iron balconies and tall green shutters.', paint: paint(C.pink, C.green),
    build: (p) => {
      const g = body({ w: 0.18, h: 0.225, d: D, flat: false }, box(0.18, 0.22, p.wall), at(tiles(0.18, D, 0.044, p.roof, 0), 0, 0.22, 0), rbox(0.184, 0.03, D + 0.004, C.cream, 0, 0.015, 0, 0.003), door(0.034, 0.062, 0, F, p.trim, C.cream, 'round'))
      for (const x of [-0.058, 0.058]) g.add(win(0.022, 0.034, x, 0.052, F, { frame: C.cream, grille: C.iron }))
      for (const y of [0.086, 0.153]) for (const x of [-0.052, 0.052]) g.add(win(0.02, 0.044, x, y + 0.026, F, { frame: C.cream, shut: p.trim }), balcony(0.056, x, y, F, C.iron, 0.024), pot(x - 0.018, F + 0.016, C.signalRed, 0.62, y + 0.004), pot(x + 0.018, F + 0.016, C.coral, 0.62, y + 0.004))
      return g
    },
  },
  {
    id: 'pintada', name: 'Painted façade', from: 3, note: 'False brick and frames in paint, as 18th-century Málaga wore them.', paint: paint(C.cream, C.faluRed),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.2, d: D, flat: true }, box(0.2, 0.2, p.wall), band(0.2, D, 0.2, C.white, 0.012, 0.01), band(0.2, D, 0.07, p.trim, 0.005, 0.002), band(0.2, D, 0.135, p.trim, 0.005, 0.002))
      for (let f = 0; f < 3; f++) for (let c = 0; c < 9; c++) {
        const mark = chip(0.011, 0.011, 0.002, (c + f) % 2 ? p.trim : C.ochre, (c / 8 - 0.5) * 0.18, 0.082 + f * 0.046 + (f === 2 ? 0.02 : 0), F + 0.001)
        mark.rotation.z = Math.PI / 4
        if (f !== 1) g.add(mark)
      }
      for (const x of [-0.094, 0.094]) for (let k = 0; k < 9; k++) g.add(chip(k % 2 ? 0.012 : 0.018, 0.018, 0.003, p.trim, x, 0.02 + k * 0.021, F))
      for (const x of [-0.055, 0, 0.055]) g.add(chip(0.034, 0.05, 0.002, C.ochre, x, 0.112, F + 0.001), win(0.02, 0.034, x, 0.108, F + 0.001, { frame: C.white, shut: undefined }), win(0.018, 0.024, x, 0.165, F, { frame: p.trim }))
      return g.add(balcony(0.15, 0, 0.088, F, C.iron, 0.022), door(0.036, 0.056, 0, F, C.timberDark, p.trim, 'round'), win(0.024, 0.03, -0.062, 0.036, F, { frame: p.trim, grille: C.iron }), win(0.024, 0.03, 0.062, 0.036, F, { frame: p.trim, grille: C.iron })) as Model
    },
  },
  // ------------------------------------------------------------------ level 4
  {
    id: 'cierros', name: 'Glass balconies', from: 4, note: 'Painted glass boxes, the cierros, stacked up the front.', paint: paint(C.clay, C.white),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.25, d: D, flat: true }, box(0.2, 0.245, p.wall), band(0.2, D, 0.246, p.trim, 0.014, 0.01), rbox(0.204, 0.066, D + 0.004, C.cream, 0, 0.033, 0, 0.003))
      for (const y of [0.074, 0.134, 0.19]) g.add(cierro(0.052, 0.048, -0.056, y, F, p.trim), cierro(0.052, 0.048, 0.056, y, F, p.trim), win(0.02, 0.036, 0, y + 0.024, F, { frame: p.trim }))
      for (let k = 0; k < 10; k++) g.add(chip(0.004, 0.018, 0.004, p.trim, (k / 9 - 0.5) * 0.19, 0.262, F))
      return g.add(chip(0.2, 0.005, 0.008, p.trim, 0, 0.272, F), door(0.034, 0.054, 0, F + 0.002, C.green, p.trim, 'round'), win(0.034, 0.036, -0.06, 0.036, F + 0.002, { frame: C.green }), win(0.034, 0.036, 0.06, 0.036, F + 0.002, { frame: C.green })) as Model
    },
  },
  {
    id: 'barroca', name: 'Baroque mansion', from: 4, note: 'A curled gable and a stone portal.', paint: paint(C.ochre, C.cream),
    build: (p) => {
      const gable = prism([[-0.06, 0], [-0.058, 0.016], [-0.036, 0.022], [-0.03, 0.044], [-0.012, 0.05], [0, 0.066], [0.012, 0.05], [0.03, 0.044], [0.036, 0.022], [0.058, 0.016], [0.06, 0]], 0.03, p.trim, 0.003)
      gable.position.set(0, 0.21, F - 0.014)
      const g = body({ w: 0.22, h: 0.21, d: D, flat: true }, box(0.22, 0.205, p.wall), band(0.22, D, 0.206, p.trim, 0.014, 0.01), gable, disc(0.013, 0.006, C.signalBlue, 0, 0.236, F + 0.004), ball(0.007, C.ochre, 0, 0.282, F - 0.014))
      for (const x of [-0.104, 0.104]) g.add(chip(0.014, 0.2, 0.008, p.trim, x, 0.1, F), ball(0.01, p.trim, x, 0.226, F - 0.01), cyl(0.006, 0.008, 0.012, p.trim, x, 0.216, F - 0.01, 8))
      for (const x of [-0.034, 0.034]) g.add(cyl(0.006, 0.007, 0.086, p.trim, x, 0.043, F + 0.01, 10), ball(0.007, p.trim, x, 0.103, F + 0.01))
      for (const x of [-0.068, 0.068]) g.add(win(0.026, 0.036, x, 0.05, F, { frame: p.trim, grille: C.iron }), win(0.024, 0.042, x, 0.142, F, { frame: p.trim }), balcony(0.04, x, 0.117, F, C.iron, 0.02))
      return g.add(chip(0.086, 0.01, 0.026, p.trim, 0, 0.092, F + 0.008), door(0.04, 0.076, 0, F + 0.002, C.timberDark, p.trim, 'round'), win(0.026, 0.044, 0, 0.142, F, { frame: p.trim, round: true }), balcony(0.06, 0, 0.097, F, C.iron, 0.024)) as Model
    },
  },
  {
    id: 'mirador', name: 'Merchant with a tower', from: 4, note: 'A lookout on the roof to spot your ships coming in.', paint: paint(C.white, C.signalBlue, C.roofTerracotta),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.18, d: D, flat: true }, box(0.2, 0.175, p.wall), band(0.2, D, 0.176, C.cream, 0.012, 0.008), box(0.07, 0.1, p.wall, -0.05, 0.18, -0.02, 0.07), hip(0.088, 0.088, 0.034, p.roof, 0.28, 0.05, -0.05, -0.02), ball(0.005, C.ochre, -0.05, 0.318, -0.02))
      for (const x of [-0.066, -0.034]) g.add(arch(0.02, 0.04, C.glass, x, 0.225, 0.0155, 0.004))
      g.add(band(0.07, 0.07, 0, C.cream, 0.006, 0.004).translateX(-0.05).translateY(0.216).translateZ(-0.02))
      for (let k = 0; k < 8; k++) g.add(chip(0.005, 0.016, 0.005, p.wall, 0.0 + k * 0.0135, 0.19, F))
      return g.add(chip(0.1, 0.005, 0.008, C.cream, 0.048, 0.2, F), windows(3, 1, 0.13, 0.13, 0, F, 0.022, 0.04, { frame: C.cream, shut: p.trim }), balcony(0.17, 0, 0.1, F, C.iron, 0.022), door(0.036, 0.066, 0, F, p.trim, C.cream, 'round'), win(0.026, 0.034, -0.064, 0.05, F, { grille: C.iron }), win(0.026, 0.034, 0.064, 0.05, F, { grille: C.iron }),
        bar([0.07, 0.18, -0.03], [0.07, 0.25, -0.03], 0.002, C.white, 5), chip(0.03, 0.016, 0.002, C.signalRed, 0.086, 0.24, -0.03)) as Model
    },
  },
  // ------------------------------------------------------------------ level 5
  {
    id: 'larios', name: 'Larios corner', from: 5, note: 'Curved corners and even rows, after Strachan’s Calle Larios.', paint: paint(C.cream, C.white, C.slate),
    build: (p) => {
      const g = body({ w: 0.21, h: 0.285, d: D, flat: true })
      const block = (h: number, y: number, grow: number, color: string) => g.add(rbox(0.21 + grow, h, D + grow, color, 0, y + h / 2, 0, 0.036))
      block(0.275, 0, 0, p.wall)
      block(0.012, 0.062, 0.012, p.trim)
      block(0.014, 0.248, 0.022, p.trim)
      block(0.026, 0.262, -0.014, p.roof)
      for (const y of [0.074, 0.132, 0.19]) g.add(windows(4, 1, 0.145, y + 0.026, 0, F, 0.018, 0.038, { frame: p.trim }), balcony(0.162, 0, y, F, C.iron, 0.016))
      for (const x of [-0.058, 0, 0.058]) g.add(arch(0.038, 0.05, C.timberDark, x, 0, F, 0.006), arch(0.03, 0.044, C.glass, x, 0, F + 0.002, 0.007))
      return g.add(awning(0.044, -0.058, 0.05, F, C.green, C.green, 0.026), awning(0.044, 0.058, 0.05, F, C.green, C.green, 0.026)) as Model
    },
  },
  {
    id: 'modernista', name: 'Modernista', from: 5, note: 'Flowing lines, coloured tile and a wavy roofline.', paint: paint(C.mint, C.white, C.tealDeep),
    build: (p) => {
      const top: [number, number][] = [[-0.1, 0]]
      for (let k = 0; k <= 20; k++) top.push([-0.1 + k * 0.01, 0.022 + Math.sin((k / 20) * Math.PI * 3 - 0.6) * 0.012 + Math.sin((k / 20) * Math.PI) * 0.018])
      top.push([0.1, 0])
      const wave = prism(top, 0.05, p.roof, 0.004)
      wave.position.set(0, 0.22, F - 0.024)
      const g = body({ w: 0.2, h: 0.225, d: D, flat: true }, box(0.2, 0.225, p.wall), wave)
      const random = rand(11)
      for (let k = 0; k < 44; k++) g.add(disc(0.0045, 0.003, [C.teal, C.pink, C.signalYellow, C.white][k % 4], (random() - 0.5) * 0.18, 0.075 + random() * 0.14, F + 0.001, 8))
      for (const y of [0.085, 0.153]) for (const x of [-0.05, 0.05]) g.add(arch(0.046, 0.054, p.trim, x, y, F, 0.006), arch(0.036, 0.046, C.glass, x, y, F + 0.003, 0.006), rbox(0.056, 0.016, 0.026, p.roof, x, y, F + 0.012, 0.007))
      return g.add(arch(0.056, 0.068, p.trim, 0, 0, F, 0.007), arch(0.044, 0.06, C.timberDark, 0, 0, F + 0.003, 0.007), disc(0.017, 0.006, p.trim, -0.066, 0.042, F), disc(0.012, 0.008, C.glass, -0.066, 0.042, F), disc(0.017, 0.006, p.trim, 0.066, 0.042, F), disc(0.012, 0.008, C.glass, 0.066, 0.042, F)) as Model
    },
  },
  {
    id: 'neomudejar', name: 'Neo-Mudéjar', from: 5, note: 'Striped brick and horseshoe arches, like La Malagueta.', paint: paint(C.brick, C.cream, C.green),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.22, d: D, flat: true }, box(0.2, 0.215, p.wall))
      for (let k = 0; k < 9; k++) g.add(rbox(0.202, 0.007, D + 0.002, p.trim, 0, 0.018 + k * 0.024, 0, 0.002))
      for (const x of [-0.06, 0, 0.06]) g.add(win(0.028, 0.05, x, 0.146, F + 0.002, { moor: true, frame: p.trim }))
      for (const x of [-0.064, 0.064]) g.add(win(0.028, 0.046, x, 0.046, F + 0.002, { moor: true, frame: p.trim }))
      return g.add(band(0.2, D, 0.108, p.roof, 0.008, 0.004), azulejos(0.19, 0.02, 0, 0.198, F + 0.003, p.roof), door(0.042, 0.076, 0, F + 0.003, p.roof, p.trim, 'moor'), band(0.2, D, 0.217, p.trim, 0.01, 0.008), merlons(0.2, 0, 0.222, F - 0.004, p.wall), merlons(0.15, -0.096, 0.222, 0, p.wall, Math.PI / 2), merlons(0.15, 0.096, 0.222, 0, p.wall, Math.PI / 2)) as Model
    },
  },
  // ------------------------------------------------------------------ level 6
  {
    id: 'limonar', name: 'Limonar villa', from: 6, note: 'A regionalist villa with its tower, from the hill east of town.', paint: paint(C.white, C.ochre, C.roofTerracotta),
    build: (p) => {
      const g = body({ w: 0.24, h: 0.15, d: D, flat: false }, box(0.17, 0.145, p.wall, 0.03), hip(0.2, D + 0.03, 0.046, p.roof, 0.145, 0.42, 0.03), box(0.074, 0.23, p.wall, -0.082, 0, 0.012, 0.09), hip(0.1, 0.112, 0.042, p.roof, 0.23, 0.04, -0.082, 0.012), ball(0.006, C.green, -0.082, 0.276, 0.012))
      for (const x of [-0.098, -0.066]) g.add(arch(0.022, 0.044, p.trim, x, 0.176, 0.0585, 0.004), arch(0.016, 0.038, C.glass, x, 0.176, 0.06, 0.005))
      g.add(azulejos(0.07, 0.014, -0.082, 0.162, 0.058), win(0.024, 0.036, -0.082, 0.11, 0.058, { frame: p.trim, box: true }), win(0.024, 0.034, -0.082, 0.045, 0.058, { grille: C.iron }))
      for (const x of [-0.012, 0.03, 0.072]) g.add(arch(0.036, 0.062, p.trim, x, 0, F + 0.022, 0.012), arch(0.028, 0.055, C.timberDark, x, 0, F + 0.024, 0.012))
      return g.add(chip(0.14, 0.066, 0.02, p.wall, 0.03, 0.033, F + 0.01), chip(0.146, 0.006, 0.03, C.cream, 0.03, 0.068, F + 0.012), balcony(0.14, 0.03, 0.07, F, C.white, 0.026), windows(3, 1, 0.09, 0.104, 0, F, 0.02, 0.034, { frame: p.trim, shut: C.green }).translateX(0.03), climber(0.05, 0.13, 0.108, F + 0.008)) as Model
    },
  },
  {
    id: 'nazari', name: 'Nasrid house', from: 6, note: 'A pool, slim columns and carved arches, after the Alcazaba.', paint: paint(C.sand, C.white, C.green),
    build: (p) => {
      const g = body({ w: 0.23, h: 0.15, d: D, flat: false }, box(0.23, 0.12, p.wall, 0, 0, -0.045, 0.08), at(tiles(0.23, 0.12, 0.034, p.roof, 0), 0, 0.12, -0.026), box(0.07, 0.07, p.wall, 0, 0.12, -0.05, 0.06), hip(0.09, 0.08, 0.034, p.roof, 0.19, 0.04, 0, -0.05), chip(0.23, 0.022, 0.012, p.trim, 0, 0.108, 0.026))
      for (let k = 0; k < 5; k++) g.add(arch(0.036, 0.066, C.timberDark, (k - 2) * 0.044, 0.02, -0.004, 0.004, true))
      for (let k = 0; k < 6; k++) g.add(cyl(0.0034, 0.004, 0.096, p.trim, (k - 2.5) * 0.044, 0.05, 0.026, 8), chip(0.012, 0.008, 0.01, p.trim, (k - 2.5) * 0.044, 0.094, 0.026))
      g.add(azulejos(0.22, 0.018, 0, 0.014, -0.004, C.green), win(0.02, 0.036, -0.016, 0.155, -0.019, { moor: true }), win(0.02, 0.036, 0.016, 0.155, -0.019, { moor: true }))
      return g.add(chip(0.24, 0.008, 0.075, C.stone, 0, 0.004, 0.062), chip(0.13, 0.004, 0.032, C.teal, 0, 0.0085, 0.065), spire(0.085, -0.095, 0.068), spire(0.085, 0.095, 0.068), chip(0.05, 0.01, 0.012, C.moss, -0.02, 0.01, 0.092), chip(0.05, 0.01, 0.012, C.moss, 0.04, 0.01, 0.092)) as Model
    },
  },
  {
    id: 'caleta', name: 'Seaside villa', from: 6, note: 'A summer house from La Caleta with a round porch.', paint: paint(C.pink, C.white, C.tealDeep),
    build: (p) => {
      const g = body({ w: 0.21, h: 0.17, d: D, flat: false }, box(0.19, 0.165, p.wall, 0, 0, -0.01), hip(0.215, D + 0.02, 0.05, p.roof, 0.165, 0.5, 0, -0.01), chip(0.1, 0.004, 0.09, p.trim, 0, 0.217, -0.01), cyl(0.05, 0.054, 0.012, C.stone, 0, 0.006, F, 20), cyl(0.05, 0.05, 0.008, p.trim, 0, 0.08, F, 20))
      for (let k = 0; k < 6; k++) {
        const a = (k / 5) * Math.PI
        g.add(cyl(0.0036, 0.0036, 0.07, p.trim, Math.cos(a) * 0.043, 0.045, F + Math.sin(a) * 0.043, 8), cyl(0.002, 0.002, 0.022, p.trim, Math.cos(a) * 0.045, 0.094, F + Math.sin(a) * 0.045, 6))
      }
      g.add(ring(0.045, 0.0024, p.trim, 0, 0.105, F, true), door(0.032, 0.06, 0, F - 0.01, p.roof, p.trim), at(door(0.03, 0.05, 0, 0, p.roof, p.trim, 'round'), 0, 0.085, F - 0.01))
      for (const x of [-0.068, 0.068]) g.add(win(0.026, 0.036, x, 0.05, F - 0.01, { frame: p.trim, shut: p.roof }), win(0.026, 0.036, x, 0.12, F - 0.01, { frame: p.trim, shut: p.roof, box: true }))
      return g.add(palm(0.13, 0.112, F + 0.01), pot(-0.07, F + 0.02, C.coral)) as Model
    },
  },
  // ------------------------------------------------------------------ level 7
  {
    id: 'relax', name: 'Costa sixties', from: 7, note: 'A tower of waves on slanting legs: the Costa del Sol ‘relax’ style, pool and all.', paint: paint(C.white, C.coral, C.teal),
    build: (p) => {
      const g = body({ w: 0.24, h: 0.34, d: D, flat: true })
      const wave = (f: number, grow = 0): P2[] => curve([...Array(14)].map((_, k): P2 => {
        const a = (k / 14) * TAU
        const r = 1 + 0.13 * Math.sin(a * 3 + f * 1.05) + 0.05 * Math.sin(a * 5 - f)
        return [Math.cos(a) * (0.086 + grow) * r - 0.012, Math.sin(a) * (0.056 + grow) * r - 0.008]
      }), 56)
      // Legs in a V, a glazed hall behind them, and the pool in front.
      g.add(plate(oval(0.115, 0.082, 0, 0.004), 0.005, C.cream), plate(wave(0, -0.03), 0.054, C.glass, 0.005))
      for (const x of [-0.072, -0.024, 0.026, 0.07]) for (const s of [-1, 1]) g.add(bar([x, 0.004, 0.03], [x + s * 0.014, 0.062, 0.034], 0.0034, C.white, 7))
      g.add(plate(curve([[0.028, 0.056], [0.066, 0.05], [0.094, 0.062], [0.086, 0.08], [0.056, 0.078], [0.034, 0.084], [0.018, 0.072]], 40), 0.0035, C.white, 0.005), plate(curve([[0.031, 0.059], [0.066, 0.054], [0.089, 0.063], [0.082, 0.077], [0.056, 0.074], [0.036, 0.08], [0.022, 0.071]], 40), 0.0026, C.waterBody, 0.0066))
      for (let f = 0; f < 6; f++) {
        const y = 0.058 + f * 0.044
        const edge = wave(f)
        const front = edge.filter(([, z]) => z > -0.02).sort((a, b) => a[0] - b[0])
        const tint = [p.trim, p.roof, C.signalYellow][f % 3]
        g.add(plate(edge, 0.006, p.wall, y), plate(wave(f, -0.018), 0.04, p.wall, y + 0.003), rail(edge, y + 0.006, 0.013, tint, true, 1, 0.0013))
        g.add(around(inset(edge, 0.0165).filter(([, z]) => z > -0.02), (k) => (k % 3 ? glassy(0.0078, 0.026, 0.003, 0, y + 0.021, 0, 0, k % 2 === 0) : bit(0.0035, 0.032, 0.004, p.wall, 0, y + 0.021, 0))))
        for (let k = 0; k < 3; k++) g.add(at(crown(0.0052, 0, 0, 0, [C.leaf, C.leafLight, k % 2 ? C.berry : C.leaf], f * 3 + k, 9, 0.8, 0.4), front[Math.floor(front.length * (0.2 + k * 0.27))][0] * 0.95, y + 0.012, front[Math.floor(front.length * (0.2 + k * 0.27))][1] * 0.9))
      }
      // The stair tower, with a screen of cast rings.
      const rings = pierced(0.034, 0.3, 0.006, p.trim, [...Array(26)].map((_, k) => ({ x: (k % 2 ? 0.0076 : -0.0076), y: 0.012 + Math.floor(k / 2) * 0.0218, w: 0.0118, h: 0.0118, kind: 'eye' as const })))
      g.add(rbox(0.036, 0.318, 0.05, p.wall, 0.088, 0.159, -0.034, 0.004), at(rings, 0.088, 0.004, -0.007), bit(0.028, 0.29, 0.002, C.lampWarm, 0.088, 0.152, -0.0095))
      // A butterfly roof, a sun deck and the hotel's sign.
      const top = 0.324
      g.add(plate(wave(6, 0.004), 0.007, p.wall, top - 0.002), rail(wave(6), top + 0.005, 0.012, p.roof, true, 1, 0.0011))
      for (const s of [-1, 1]) g.add(sheet((u, v) => [-0.034 + s * u * 0.042, top + 0.032 + u * u * 0.018, -0.034 + (v - 0.5) * 0.056], 6, 1, p.roof), bar([-0.034 + s * 0.026, top, -0.024], [-0.034 + s * 0.026, top + 0.038, -0.024], 0.0016, C.white, 5))
      g.add(chip(0.036, 0.016, 0.018, C.timber, -0.034, top + 0.013, -0.036), parasol(0.03, 0.012, p.trim, C.white, top + 0.004, 0.7), chip(0.02, 0.003, 0.008, C.signalYellow, 0.012, top + 0.01, 0.018), chip(0.02, 0.003, 0.008, p.roof, -0.014, top + 0.01, 0.022))
      ;[...'RELAX'].forEach((_, k) => g.add(lamplight(0.0085, 0.0085, 0.003, k % 2 ? C.lampRed : C.lampWarm, 0.099, 0.29 - k * 0.0125, -0.005, 1.1)))
      return g.add(feather(0.13, -0.108, 0.05, 0, 6), feather(0.1, 0.116, 0.034, 0, 3), parasol(-0.04, 0.072, C.signalYellow, C.white, 0, 0.8), chip(0.022, 0.003, 0.009, p.trim, -0.012, 0.009, 0.074), person(-0.07, 0.074, C.signalBlue)) as Model
    },
  },
  {
    id: 'streamline', name: 'Ship house', from: 7, note: 'A 1930s house built like a liner: promenade decks, lifeboats and two raked funnels.', paint: paint(C.white, C.signalBlue, C.signalRed),
    build: (p) => {
      const g = body({ w: 0.27, h: 0.27, d: D, flat: true })
      const deckOf = (l: number, b: number, x: number): P2[] => {
        const side: P2[] = []
        for (let k = 0; k <= 22; k++) {
          const t = k / 22
          side.push([x - l / 2 + t * l, (b / 2) * (t < 0.12 ? 0.72 + 0.28 * Math.sin((t / 0.12) * 1.57) : t > 0.55 ? Math.cos(((t - 0.55) / 0.45) * 1.52) ** 0.72 : 1)])
        }
        return [...side, ...side.slice(1).reverse().map(([a, b]): P2 => [a, -b])]
      }
      // The hull, raked at the bow, standing in a bed of agaves and spray.
      g.add(plate(oval(0.14, 0.076), 0.004, C.sand), sheet((u, v) => {
        const line = deckOf(0.236 + v * 0.026, 0.108 + v * 0.012, v * 0.012)
        const k = Math.min(line.length - 1, Math.round(u * line.length)) % line.length
        return [line[k][0], v * 0.056, line[k][1]]
      }, 45, 4, p.wall, true), sheet((u, v) => {
        const line = deckOf(0.238 + v * 0.007, 0.11 + v * 0.003, v * 0.003)
        const k = Math.round(u * line.length) % line.length
        return [line[k][0], v * 0.014 + 0.001, line[k][1] * 1.01]
      }, 45, 1, p.roof, true))
      const levels: [number, number, number, number][] = [[0.26, 0.12, 0.012, 0.056], [0.2, 0.1, -0.012, 0.1], [0.146, 0.084, -0.026, 0.142], [0.086, 0.066, -0.026, 0.182]]
      levels.forEach(([l, b, x, y], f) => {
        const edge = deckOf(l, b, x)
        g.add(plate(edge, 0.005, C.timber, y - 0.001), plate(deckOf(l + 0.003, b + 0.003, x), 0.0028, p.trim, y - 0.004), rail(edge, y + 0.004, 0.013, C.white, true, 1, 0.0008, 3))
        if (f === 3) return
        const [nl, nb, nx] = levels[f + 1]
        const wall = deckOf(nl - 0.018, nb - 0.02, nx)
        g.add(plate(wall, levels[f + 1][3] - y - 0.004, p.wall, y + 0.003))
        g.add(around(wall.filter(([wx]) => wx > nx + nl * 0.12), (k) => group(glassy(0.0096, 0.02, 0.003, 0, y + 0.024, 0, 0, k % 2 === 0), bit(0.0018, 0.022, 0.004, p.trim, 0.0052, y + 0.024, 0))))
        for (let k = 0; k < 6 - f; k++) for (const s of [-1, 1]) g.add(disc(0.0062, 0.003, p.trim, nx - nl * 0.36 + k * 0.017, y + 0.025, s * (nb / 2 - 0.0095)), disc(0.0044, 0.0044, C.glass, nx - nl * 0.36 + k * 0.017, y + 0.025, s * (nb / 2 - 0.0095)))
      })
      for (let k = 0; k < 11; k++) g.add(disc(0.0058, 0.003, p.trim, -0.09 + k * 0.0165, 0.037, 0.0588 + (k > 7 ? -(k - 7) * 0.0042 : 0)), disc(0.004, 0.0044, C.glass, -0.09 + k * 0.0165, 0.037, 0.059 + (k > 7 ? -(k - 7) * 0.0042 : 0)))
      // The bridge, with wings; lifeboats on davits; two funnels leaning back.
      g.add(plate(deckOf(0.05, 0.05, -0.012), 0.026, p.wall, 0.186), plate(deckOf(0.058, 0.074, -0.012), 0.0035, p.trim, 0.211), around(deckOf(0.052, 0.052, -0.012).filter(([x]) => x > -0.022), (k) => glassy(0.0056, 0.012, 0.003, 0, 0.202, 0, 0, k % 2 === 0)))
      for (const [x, s] of [[-0.052, 1], [-0.09, 0.82]] as const) {
        const funnel = group(lathe([[0.0125, 0], [0.0125, 0.02]], p.roof, 0, 0, 0, 20), lathe([[0.0125, 0.02], [0.0125, 0.034]], C.white, 0, 0, 0, 20), lathe([[0.0125, 0.034], [0.013, 0.05], [0.011, 0.05], [0.0105, 0.044]], p.roof, 0, 0, 0, 20), lathe([[0.013, 0.0185], [0.0134, 0.0205], [0.013, 0.0225]], C.ochre, 0, 0, 0, 20))
        funnel.scale.set(1.25 * s, 1.1 * s, 0.9 * s)
        g.add(at(spin(funnel, 0, 0, 0.16), x, 0.184, 0))
      }
      for (const x of [-0.06, -0.022]) for (const s of [-1, 1]) {
        const boat = plate(curve([[-0.016, 0], [-0.008, 0.0058], [0.008, 0.0058], [0.017, 0], [0.008, -0.0058], [-0.008, -0.0058]], 22), 0.006, C.white)
        g.add(at(group(boat, plate(curve([[-0.014, 0], [0, 0.0045], [0.014, 0], [0, -0.0045]], 18), 0.0022, C.orange, 0.006)), x, 0.156, s * 0.048), tube([[x - 0.011, 0.146, s * 0.04], [x - 0.011, 0.168, s * 0.041], [x - 0.011, 0.171, s * 0.048]], 0.0011, C.steel, 8, 5), tube([[x + 0.011, 0.146, s * 0.04], [x + 0.011, 0.168, s * 0.041], [x + 0.011, 0.171, s * 0.048]], 0.0011, C.steel, 8, 5))
      }
      g.add(bar([0.014, 0.186, 0], [0.008, 0.286, 0], 0.0018, C.white, 6), bar([-0.004, 0.256, 0], [0.024, 0.258, 0], 0.001, C.white, 5), bar([0.008, 0.284, 0], [0.13, 0.062, 0], 0.0006, C.iron, 4), bar([0.008, 0.284, 0], [-0.112, 0.19, 0], 0.0006, C.iron, 4))
      for (let k = 0; k < 13; k++) {
        const t = (k + 0.5) / 13
        g.add(bit(0.006, 0.0058, 0.001, [C.signalRed, C.signalYellow, C.signalBlue, C.white][k % 4], t < 0.5 ? 0.008 - 0.12 * (1 - t * 2) : 0.008 + 0.122 * (t * 2 - 1), t < 0.5 ? 0.187 + 0.094 * t * 2 : 0.281 - 0.222 * (t * 2 - 1), 0))
      }
      // The way in is a gangway, and an anchor hangs at the bow.
      const way = group(bit(0.052, 0.002, 0.016, C.timber), bit(0.052, 0.001, 0.001, C.white, 0, 0.012, 0.0078), bit(0.052, 0.001, 0.001, C.white, 0, 0.012, -0.0078))
      for (let k = 0; k < 6; k++) way.add(bit(0.001, 0.012, 0.001, C.white, -0.024 + k * 0.0096, 0.006, 0.0078), bit(0.002, 0.0014, 0.015, C.rope, -0.024 + k * 0.0096, 0.0016, 0))
      g.add(at(spin(way, 0, 0, -0.62), -0.062, 0.03, 0.072), tube([[0.112, 0.036, 0.026], [0.112, 0.022, 0.0275]], 0.0013, C.iron, 2, 5), tube([[0.106, 0.024, 0.029], [0.109, 0.02, 0.0285], [0.112, 0.0195, 0.028], [0.115, 0.02, 0.027], [0.118, 0.024, 0.0255]], 0.0013, C.iron, 8, 5))
      return g.add(blooms([[0.07, 0.062], [0.085, 0.056], [0.1, 0.048], [0.115, 0.038], [0.128, 0.024], [-0.115, 0.056], [-0.1, 0.062]], 0.007, [C.white, C.coral, C.signalYellow], 0.0052), person(-0.03, 0.074, C.navy), person(0.06, 0.045, C.white, 0.06), lathe([[0.004, 0], [0.004, 0.003]], p.trim, -0.02, 0.215, 0, 10)) as Model
    },
  },
  {
    id: 'mural', name: 'Soho mural', from: 7, note: 'An artists’ block in Soho: a painting five floors high, sawtooth studios and a garden on the roof.', paint: paint(C.rope, C.coral, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.25, h: 0.33, d: D, flat: true })
      // The painted block, with a cornice; the lower wing of studios with a sawtooth roof.
      g.add(rbox(0.15, 0.286, 0.14, p.wall, -0.046, 0.143, -0.014, 0.003), at(cornice(0.15, 0.14, 0, C.steel), -0.046, 0.286, -0.014), rbox(0.096, 0.13, 0.13, C.faluRed, 0.077, 0.065, -0.018, 0.003))
      for (let k = 0; k < 3; k++) g.add(at(sheet((u, v) => [(u - 0.5) * 0.031, u * 0.026, (v - 0.5) * 0.128], 1, 1, C.slate), 0.046 + k * 0.031, 0.131, -0.018), glassy(0.0022, 0.022, 0.12, 0.0608 + k * 0.031, 0.143, -0.018, 0, k % 2 === 0), at(sheet((u, v) => [(u - 0.5) * 0.031, u * v * 0.026, 0], 1, 1, C.faluRed), 0.046 + k * 0.031, 0.131, 0.046))
      for (let f = 0; f < 6; f++) for (let k = 0; k < 8; k++) g.add(bit(0.0106, 0.0013, 0.002, C.antifoul, 0.0345 + k * 0.0122 + (f % 2) * 0.004, 0.066 + f * 0.0105, 0.0475))
      for (const x of [0.052, 0.077, 0.102]) g.add(win(0.017, 0.032, x, 0.09, 0.048, { frame: C.iron }), bit(0.017, 0.001, 0.012, C.iron, x, 0.09, 0.0485), bit(0.017, 0.001, 0.012, C.iron, x, 0.099, 0.0485))
      // The painting: a woman with jasmine in hair that turns into the sea.
      const wall = 0.0565
      const paint = group()
      paint.add(bit(0.142, 0.222, 0.002, p.roof, -0.046, 0.172, wall))
      const flat = (points: P2[], color: string, z: number, n = 40) => {
        paint.add(at(group(figure(n ? curve(points, n) : points, 0.0016, color, 0, 0)), -0.046, 0, wall + z))
      }
      const moon = oval(0.03, 0.03, 0.036, 0.25)
      flat(moon, C.signalYellow, 0.001, 0)
      flat(oval(0.024, 0.024, 0.036, 0.25), C.lampAmber, 0.0016, 0)
      const locks = [p.trim, C.violet, C.signalYellow, C.white, C.teal, C.coral, C.navy, C.orange, C.pink, C.violet, C.teal, p.trim, C.signalYellow, C.navy, C.white, C.coral]
      locks.forEach((color, k) => {
        const t = k / (locks.length - 1)
        const points: P3[] = [[-0.05 + 0.028 * Math.cos(2.7 - t * 2.4), 0.212 + 0.036 * Math.sin(2.7 - t * 2.4), 0], [-0.082 - t * 0.018 + (t > 0.5 ? (t - 0.5) * 0.17 : 0), 0.2 - t * 0.03, 0], [-0.112 + t * 0.09, 0.15 - Math.sin(t * 5) * 0.01, 0], [-0.098 + t * 0.075, 0.112, 0], [-0.116 + t * 0.12, 0.088, 0], [-0.1 + t * 0.108, 0.066, 0]]
        const lock = tube(points, 0.0031, color, 34, 6)
        lock.scale.z = 0.45
        paint.add(at(lock, 0, 0, wall + 0.0022))
      })
      flat([[-0.012, 0.236], [0.006, 0.24], [0.02, 0.232], [0.024, 0.216], [0.0225, 0.208], [0.033, 0.193], [0.0275, 0.19], [0.0285, 0.183], [0.0255, 0.18], [0.027, 0.174], [0.021, 0.164], [0.008, 0.16], [0.0, 0.148], [-0.004, 0.126], [-0.026, 0.126], [-0.024, 0.16], [-0.026, 0.19], [-0.026, 0.222]], C.clay, 0.004, 70)
      flat([[-0.024, 0.18], [-0.006, 0.17], [0.006, 0.161], [-0.001, 0.148], [-0.005, 0.127], [-0.025, 0.127]], C.coral, 0.0052, 36)
      flat(oval(0.0068, 0.0032, 0.013, 0.209), C.white, 0.0055, 0)
      flat(oval(0.0028, 0.003, 0.0155, 0.209), C.iron, 0.0062, 0)
      flat([[0.019, 0.183], [0.029, 0.1855], [0.0265, 0.181], [0.027, 0.1765], [0.02, 0.1775]], C.signalRed, 0.0056, 24)
      flat(oval(0.0062, 0.0062, 0.007, 0.19), p.trim, 0.0052, 0)
      paint.add(tube([[-0.042, 0.216, wall + 0.0065], [-0.033, 0.2205, wall + 0.0065], [-0.024, 0.2165, wall + 0.0065]], 0.0012, C.iron, 8, 5))
      for (const [x, y, s] of [[-0.066, 0.216, 1], [-0.058, 0.236, 0.85], [-0.074, 0.196, 0.75], [-0.044, 0.247, 0.7]] as const) {
        for (let k = 0; k < 7; k++) paint.add(at(spin(bit(0.0105 * s, 0.0036 * s, 0.0016, C.white), 0, 0, (k / 7) * TAU), x + Math.cos((k / 7) * TAU) * 0.006 * s, y + Math.sin((k / 7) * TAU) * 0.006 * s, wall + 0.0066))
        paint.add(bead(0.0024 * s, C.signalYellow, x, y, wall + 0.0074))
      }
      for (const [x, y] of [[-0.004, 0.22], [0.016, 0.176], [-0.106, 0.262], [0.008, 0.106]]) for (const s of [-1, 1]) paint.add(tube([[x, y, wall + 0.0036], [x + s * 0.005, y + 0.0042, wall + 0.0036], [x + s * 0.0105, y + 0.0014, wall + 0.0036]], 0.0011, C.white, 8, 4))
      for (let r = 0; r < 3; r++) paint.add(tube([...Array(15)].map((_, k): P3 => [-0.114 + k * 0.0097, 0.073 + r * 0.008 + Math.sin(k * 1.3 + r) * 0.0028, wall + 0.0052]), 0.0016, [C.white, C.teal, C.paleBlue][r], 50, 5))
      g.add(paint)
      // Street level: a gallery, a shutter with a tag on it, a lamp over each.
      g.add(bit(0.148, 0.052, 0.003, C.iron, -0.046, 0.028, 0.0565), glassy(0.05, 0.036, 0.004, -0.09, 0.03, 0.058), bit(0.0016, 0.036, 0.006, C.iron, -0.09, 0.03, 0.058), door(0.022, 0.042, -0.046, 0.0575, C.signalYellow, C.iron), awning(0.058, -0.09, 0.056, 0.058, p.trim, C.white, 0.026))
      for (let k = 0; k < 9; k++) g.add(bit(0.044, 0.0032, 0.003, k % 2 ? C.steel : C.gullGrey, -0.003, 0.008 + k * 0.0042, 0.0585))
      g.add(tube([[-0.02, 0.016, 0.061], [-0.013, 0.034, 0.061], [-0.006, 0.016, 0.061], [0, 0.034, 0.061], [0.006, 0.02, 0.061], [0.013, 0.032, 0.061]], 0.0015, C.coral, 26, 5), tube([[-0.018, 0.012, 0.061], [0.014, 0.013, 0.061]], 0.0012, C.teal, 4, 5))
      g.add(rbox(0.094, 0.004, 0.022, C.iron, 0.077, 0.056, 0.056, 0.001), glassy(0.036, 0.04, 0.004, 0.06, 0.025, 0.048), door(0.024, 0.044, 0.1, 0.0475, p.roof, C.white))
      // An iron stair zigzags down the side, and the roof has a tank, a trellis and beds.
      for (let f = 0; f < 4; f++) {
        const y = 0.158 + f * 0.034
        const s = f % 2 ? -1 : 1
        g.add(bit(0.028, 0.0018, 0.05, C.iron, 0.045, y, -0.012), at(spin(bit(0.012, 0.0018, 0.056, C.iron), s * 0.68), 0.045, y - 0.017, -0.012))
        for (const z of [-0.036, -0.012, 0.012]) g.add(bit(0.001, 0.014, 0.001, C.iron, 0.0585, y + 0.007, z))
        g.add(bit(0.001, 0.001, 0.05, C.iron, 0.0585, y + 0.014, -0.012))
      }
      const roof = 0.297
      g.add(lathe([[0.0165, 0], [0.0172, 0.014], [0.0165, 0.03]], C.timber, -0.088, roof + 0.018, -0.044, 14), lathe([[0.0195, 0], [0, 0.015]], C.timberDark, -0.088, roof + 0.048, -0.044, 14))
      for (const y of [0.006, 0.022]) g.add(at(made(new THREE.TorusGeometry(0.0173, 0.0008, 4, 18).rotateX(Math.PI / 2), C.iron), -0.088, roof + 0.018 + y, -0.044))
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bar([-0.088 + a * 0.013, roof - 0.002, -0.044 + b * 0.013], [-0.088 + a * 0.01, roof + 0.02, -0.044 + b * 0.01], 0.0016, C.iron, 5))
      g.add(hedge(0.056, 0.012, 0.012, -0.01, roof, 0.046, 0, 4), hedge(0.046, 0.012, 0.012, -0.088, roof, 0.046, 0, 7), tree(0.05, 0.022, -0.004, -0.03, roof, [C.weed, C.leaf, C.leafLight], { boughs: 4, tufts: 18 }), string([-0.115, roof + 0.034, 0.05], [0.024, roof + 0.034, 0.05], 11, [C.lampWarm], 0.0024, 0.01))
      for (const x of [-0.115, 0.024]) g.add(bar([x, roof, 0.05], [x, roof + 0.036, 0.05], 0.0012, C.iron, 5))
      return g.add(person(-0.066, 0.078, C.violet), person(0.036, 0.074, C.signalYellow), pot(0.122, 0.064, C.coral)) as Model
    },
  },
  // ------------------------------------------------------------------ level 8
  {
    id: 'jardines', name: 'Hanging gardens', from: 8, note: 'Turning white terraces, a tree on every floor and water falling all the way down.', paint: paint(C.white, C.timber, C.leaf),
    build: (p) => {
      const g = body({ w: 0.25, h: 0.37, d: D, flat: true })
      const FLOORS = 8
      const floor = (f: number, grow = 0): P2[] => curve([...Array(10)].map((_, k): P2 => {
        const a = (k / 10) * TAU
        const r = 1 + 0.17 * Math.cos(2 * a - f * 0.62) + 0.06 * Math.sin(3 * a + f)
        const s = 1 - f * 0.035
        return [Math.cos(a) * (0.092 * s + grow) * r, Math.sin(a) * (0.064 * s + grow) * r - 0.006]
      }), 52)
      g.add(plate(oval(0.122, 0.084), 0.005, C.grass), plate(oval(0.052, 0.02, 0.036, 0.062), 0.0036, C.white, 0.004), plate(oval(0.048, 0.017, 0.036, 0.062), 0.0024, C.waterBody, 0.006))
      for (let f = 0; f < FLOORS; f++) {
        const y = 0.006 + f * 0.0425
        const [edge, core] = [floor(f + 1), floor(f, -0.026)]
        g.add(plate(core, 0.04, C.glass, y), around(core, (k) => (k % 2 ? glassy(0.007, 0.03, 0.003, 0, y + 0.02, 0, 0, k % 4 === 1) : bit(0.0017, 0.038, 0.004, p.trim, 0, y + 0.02, 0))))
        g.add(plate(edge, 0.0072, p.wall, y + 0.0345, 0.0028), plate(inset(edge, 0.005), 0.0032, C.timberDark, y + 0.0402, 0))
        if (f === FLOORS - 1) continue
        // What grows over the edge.
        const random = rand(20 + f)
        const bed = inset(edge, 0.0045)
        bed.forEach(([x, z], k) => {
          if (z < -0.045 || random() < 0.12) return
          const part = bead(0.0046 + random() * 0.0034, [C.leaf, C.weed, C.leafLight, p.roof][Math.floor(random() * 4)], x, y + 0.0455, z)
          part.scale.y = 0.82
          g.add(part)
          if (random() < 0.3) g.add(bead(0.0024, [C.berry, C.white, C.coral, C.signalYellow][k % 4], x * 1.02, y + 0.0515, z * 1.03))
          if (random() < 0.34) {
            const long = 0.008 + random() * 0.018
            for (let j = 0; j < long / 0.0036; j++) g.add(bead(0.0026 - j * 0.0002, j % 2 ? C.leaf : C.weed, x * 1.045, y + 0.041 - j * 0.0036, z * 1.05))
          }
        })
        const [tx, tz] = bed[(f * 19 + 9) % 26]
        if (f % 2 === 0) g.add(tree(0.034, 0.014, tx * 0.9, Math.max(tz, 0.012) * 0.94, y + 0.043, [C.weed, C.leaf, C.leafLight], { seed: f + 3, boughs: 4, tufts: 14, size: 0.55 }))
        g.add(rail(inset(edge, 0.0015).filter(([, z]) => z > 0.02).sort((a, b) => a[0] - b[0]), y + 0.041, 0.01, C.white, false, 2, 0.0006))
      }
      // White ribs that wind round it from the ground to the top.
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
        const line: P3[] = []
        for (let j = 0; j <= 12; j++) {
          const f = (j / 12) * FLOORS
          const a = (k / 7) * TAU + s * j * 0.115
          const n = floor(f, 0.002)
          const [x, z] = n[Math.round((((a % TAU) + TAU) % TAU) / TAU * 52) % 52]
          line.push([x, 0.004 + f * 0.0425, z])
        }
        if (line[6][2] > -0.03) g.add(tube(line, 0.0015, p.wall, 40, 5))
      }
      // The fall, from floor to floor into the pool.
      for (let f = 0; f < FLOORS - 1; f++) {
        const x = 0.034 + Math.sin(f) * 0.004
        for (let j = 0; j < 4; j++) g.add(bar([x + (j - 1.5) * 0.0032, 0.05 + f * 0.0425, 0.0585 - f * 0.0022], [x + (j - 1.5) * 0.0035, 0.008 + f * 0.0425, 0.0615 - f * 0.0022], 0.0013, j % 2 ? C.white : C.paleBlue, 5))
      }
      const top = 0.348
      g.add(feather(0.052, 0.018, 0.004, top, 9), tree(0.046, 0.022, -0.032, 0, top, [C.weed, C.leaf, C.leafLight], { seed: 5, tufts: 20, fruit: C.orange }), hedge(0.05, 0.008, 0.009, -0.004, top, 0.034, 0.1), arcade(3, 0.014, 0.03, C.white, { kind: 'round', depth: 0.004 }).translateY(top).translateX(0.044).translateZ(-0.02))
      return g.add(steps(0.034, 2, 0.003, 0.007, C.white, -0.03, 0.004, 0.062), door(0.022, 0.032, -0.028, 0.049, p.trim, C.white), tree(0.07, 0.03, -0.1, 0.05, 0.004, [C.weed, C.leaf, C.leafLight], { seed: 8, tufts: 20 }), person(-0.052, 0.078, C.coral), person(0.098, 0.068, C.signalBlue), blooms([[0.088, 0.044], [0.1, 0.05], [0.106, 0.038], [-0.075, 0.066]], 0.008, [C.coral, C.white], 0.005)) as Model
    },
  },
  {
    id: 'picasso', name: 'Cubist house', from: 8, note: 'Tilted planes, a guitar, two eyes and a harlequin wall, for Málaga’s most famous painter.', paint: paint(C.signalBlue, C.ochre, C.signalRed),
    build: (p) => {
      const g = body({ w: 0.26, h: 0.34, d: D, flat: true })
      const slabs = (w: number, d: number, h: number, color: string, x: number, y: number, z: number, turn: number, o = {}) => {
        const m = at(group(shard(w, d, h, color, o)), x, y, z, turn)
        g.add(m)
        return m
      }
      slabs(0.25, 0.15, 0.006, C.cream, 0, 0, 0, 0.03, { sx: 0.98, sz: 0.98 })
      const left = slabs(0.1, 0.1, 0.13, p.wall, -0.058, 0.004, -0.006, 0.2, { sx: 0.86, sz: 0.9, dx: -0.008, dy: 0.008 })
      const right = slabs(0.098, 0.1, 0.112, p.trim, 0.052, 0.004, 0, -0.22, { sx: 1.1, sz: 0.92, dx: 0.008, dy: -0.01 })
      const middle = slabs(0.07, 0.096, 0.17, C.white, -0.003, 0.004, 0.01, 0.06, { sx: 0.82, sz: 0.9, twist: 0.16 })
      const upper = slabs(0.09, 0.088, 0.092, C.violet, -0.05, 0.13, -0.012, -0.12, { sx: 0.7, sz: 0.8, dx: 0.016, dy: 0.012 })
      const crownPiece = slabs(0.086, 0.084, 0.088, p.roof, 0.05, 0.108, -0.01, 0.24, { sx: 0.74, sz: 0.76, dx: -0.014, dy: -0.014 })
      const head = slabs(0.066, 0.07, 0.094, C.signalYellow, 0.0, 0.17, -0.006, -0.2, { sx: 0.72, sz: 0.7, twist: -0.24, dy: 0.01 })
      slabs(0.034, 0.04, 0.07, C.tealDeep, -0.054, 0.216, -0.016, 0.5, { sx: 0.34, sz: 0.4, dx: 0.004, dy: 0.006 })
      slabs(0.036, 0.038, 0.06, p.wall, 0.044, 0.19, -0.014, -0.4, { sx: 0.3, sz: 0.4, dx: 0.01 })
      // Wedges that lean out between them, each with a shaded side.
      slabs(0.024, 0.05, 0.11, C.navy, -0.102, 0.004, 0.022, 0.5, { sx: 0.2, sz: 0.5, dx: 0.02 })
      slabs(0.028, 0.05, 0.094, C.signalRed, 0.102, 0.004, 0.018, -0.5, { sx: 0.25, sz: 0.5, dx: -0.02 })
      slabs(0.026, 0.03, 0.05, C.orange, 0.018, 0.004, 0.056, 0.5, { sx: 0.4, sz: 0.4, dx: -0.004, dz: -0.01 })
      // Harlequin diamonds on the left, newsprint on the right.
      for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 0) left.add(at(spin(bit(0.0106, 0.0106, 0.002, [C.white, C.signalYellow, C.coral][(i + j * 2) % 3]), -0.04, 0, Math.PI / 4), (i - 2) * 0.0145 - j * 0.0012, 0.022 + j * 0.0165, 0.0507 - j * 0.00078))
      for (let k = 0; k < 7; k++) right.add(spin(bit(0.05 - (k % 3) * 0.012, 0.0016, 0.0022, C.iron, 0.012 - (k % 3) * 0.005, 0.066 + k * 0.0056, 0.0486), -0.036))
      // The guitar on the middle block: half of it seen from the side.
      const bout = curve([[0, -0.03], [0.014, -0.028], [0.0185, -0.016], [0.0135, -0.004], [0.012, 0.004], [0.015, 0.014], [0.009, 0.024], [0, 0.025]], 40)
      const half = figure(bout, 0.007, C.timber, 0, 0.001)
      const other = figure(bout.map(([x, y]): P2 => [-x * 0.82, y * 1.08 + 0.003]), 0.0045, C.ochre, 0, 0.001)
      const guitar = group(half, other)
      const neck = group(guitar, bit(0.0052, 0.052, 0.004, C.timberDark, 0, 0.05, 0.007), bit(0.0088, 0.013, 0.004, C.iron, 0.001, 0.081, 0.007), disc(0.0062, 0.002, C.iron, 0.0005, 0.004, 0.0078), bit(0.014, 0.0024, 0.003, C.iron, 0, -0.017, 0.008))
      for (let k = 0; k < 4; k++) neck.add(bit(0.0006, 0.094, 0.0006, C.white, (k - 1.5) * 0.0012, 0.03, 0.0097))
      middle.add(at(spin(neck, -0.03, 0, 0.2), 0.004, 0.066, 0.0475))
      // Two eyes that disagree, a nose, windows cut on the slant.
      const eyeOf = (r: number, iris: string, look: number) => {
        const g2 = group(at(made(new THREE.SphereGeometry(r, 16, 10), C.white), 0, 0, 0), disc(r * 0.52, 0.004, iris, look, 0, r * 0.38), disc(r * 0.26, 0.005, C.iron, look, 0, r * 0.4))
        g2.children[0].scale.set(1.5, 0.82, 0.42)
        for (const s of [-1, 1]) g2.add(tube([[-r * 1.55, 0, 0], [0, s * r * 0.98, r * 0.18], [r * 1.55, 0, 0]], r * 0.1, C.iron, 14, 5))
        return g2
      }
      head.add(at(spin(eyeOf(0.0125, C.signalBlue, 0.004), -0.14, 0, 0.2), 0.006, 0.058, 0.0305))
      upper.add(at(spin(eyeOf(0.0105, p.trim, -0.003), -0.1, 0, -0.3), 0.004, 0.056, 0.039))
      for (const [m, x, y, z, w, h, roll, c] of [[left, 0.022, 0.028, 0.0506, 0.02, 0.032, -0.1, C.signalYellow], [upper, 0.02, 0.022, 0.0428, 0.018, 0.026, 0.14, C.white], [upper, -0.02, 0.024, 0.0428, 0.013, 0.026, -0.1, C.signalYellow], [crownPiece, 0.016, 0.03, 0.0395, 0.019, 0.03, -0.18, C.white], [crownPiece, -0.017, 0.034, 0.0395, 0.014, 0.024, 0.12, C.signalYellow], [right, -0.03, 0.082, 0.0482, 0.015, 0.022, 0.08, C.white]] as const) m.add(at(spin(win(w, h, 0, 0, 0, { frame: c }), -0.06, 0, roll), x, y, z))
      right.add(at(door(0.026, 0.05, 0, 0, C.iron, C.white), 0.012, 0, 0.051), steps(0.036, 2, 0.003, 0.006, C.white, 0.012, 0, 0.052))
      // A dove on the highest point.
      const dove = group(ball(0.0075, C.white, 0, 0, 0), bead(0.0046, C.white, 0.0085, 0.0056, 0), bit(0.004, 0.0015, 0.0015, C.orange, 0.0136, 0.0052, 0))
      dove.children[0].scale.set(1.5, 0.8, 0.8)
      for (const s of [-1, 1]) dove.add(sheet((u, v) => [-0.004 + v * 0.0105 - u * 0.006, 0.003 + Math.sin(u * 1.5) * 0.012, s * u * 0.019], 6, 2, C.white))
      dove.add(sheet((u, v) => [-0.009 - u * 0.011, 0.001 + u * 0.002, (v - 0.5) * 0.013 * (0.3 + u)], 3, 2, C.white))
      return g.add(bar([0.002, 0.255, -0.004], [0.004, 0.292, -0.004], 0.0014, C.iron, 5), at(dove, 0.004, 0.298, -0.004, -0.4), person(0.088, 0.074, C.white), at(tree(0.07, 0.026, 0, 0, 0, [C.tealDeep, C.green, C.leaf], { seed: 4, tufts: 18 }), -0.112, 0.004, 0.058), pot(-0.03, 0.074, C.signalYellow)) as Model
    },
  },
  {
    id: 'palacio', name: 'Little palace', from: 8, note: 'Twin belfries, a ribbed blue dome, a loggia on marble columns and a double staircase.', paint: paint(C.white, C.ochre, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.29, h: 0.3, d: D, flat: true })
      const [B, Z] = [0.016, 0.034]
      g.add(rbox(0.29, B, 0.13, C.stone, 0, B / 2, -0.026, 0.002), rbox(0.24, 0.146, 0.1, p.wall, 0, B + 0.073, -0.036, 0.002), at(cornice(0.24, 0.1, 0, p.trim), 0, B + 0.142, -0.036), bit(0.243, 0.0045, 0.104, p.trim, 0, B + 0.07, -0.036))
      for (const s of [-1, 1]) g.add(balustrade(0.052, s * 0.058, B + 0.153, 0.012, p.wall, 0, 0.015))
      // The middle: a loggia below, a balcony and tall windows above, a pediment with the family's arms.
      g.add(rbox(0.1, 0.156, 0.03, p.wall, 0, B + 0.078, 0.016, 0.002), at(arcade(3, 0.031, 0.066, p.wall, { back: C.timberDark, columns: C.white, trim: p.trim, depth: 0.01 }), 0, B, Z + 0.008), bit(0.106, 0.004, 0.028, p.trim, 0, B + 0.069, Z + 0.002), balustrade(0.1, 0, B + 0.071, Z + 0.012, p.wall, 0, 0.014))
      for (const x of [-0.031, 0, 0.031]) g.add(arch(0.019, 0.046, C.glass, x, B + 0.076, 0.0315, 0.004), trimmed({ x, y: B + 0.076, w: 0.019, h: 0.046 }, 0.0028, p.trim, 0.0325), bit(0.0014, 0.044, 0.003, p.trim, x, B + 0.098, 0.0335))
      for (const x of [-0.0465, -0.0155, 0.0155, 0.0465]) g.add(column(0.07, 0.0026, C.white, x, B + 0.074, 0.036, 8))
      g.add(at(cornice(0.1, 0.03, 0, p.trim), 0, B + 0.15, 0.018), at(pierced(0, 0, 0.012, p.wall, [], [[-0.05, 0], [0.05, 0], [0.034, 0.012], [0.022, 0.014], [0.012, 0.028], [0, 0.034], [-0.012, 0.028], [-0.022, 0.014], [-0.034, 0.012]]), 0, B + 0.161, 0.028), tube([[-0.05, 0.001, 0], [-0.034, 0.013, 0], [-0.022, 0.015, 0], [-0.012, 0.029, 0], [0, 0.035, 0], [0.012, 0.029, 0], [0.022, 0.015, 0], [0.034, 0.013, 0], [0.05, 0.001, 0]], 0.0018, p.trim, 40, 5).translateY(B + 0.161).translateZ(0.034))
      g.add(disc(0.0092, 0.004, p.roof, 0, B + 0.176, 0.035), at(made(new THREE.TorusGeometry(0.0096, 0.0014, 5, 20), C.ochre), 0, B + 0.176, 0.036), bit(0.008, 0.0015, 0.0015, C.ochre, 0, B + 0.176, 0.0375), bit(0.0015, 0.009, 0.0015, C.ochre, 0, B + 0.176, 0.0375), scroll(0.0052, p.trim, -0.019, B + 0.17, 0.0345, 1, 0.001), scroll(0.0052, p.trim, 0.019, B + 0.17, 0.0345, -1, 0.001))
      for (const [x, y] of [[-0.05, 0.164], [0.05, 0.164], [0, 0.197]]) g.add(urn(0.013, p.trim, x, B + y, 0.028))
      // Wings: tall windows with little gables, and iron balconies.
      for (const x of [-0.071]) for (const s of [1, -1]) for (const [y, h] of [[0.02, 0.034], [0.084, 0.042]] as const) g.add(win(0.017, h, s * x, B + y + h / 2, 0.0145, { frame: p.trim, grille: y < 0.05 ? C.iron : undefined }), at(pierced(0, 0, 0.004, p.trim, [], [[-0.0125, 0], [0.0125, 0], [0, 0.0072]]), s * x, B + y + h + 0.006, 0.0165))
      for (const s of [-1, 1]) g.add(balcony(0.028, s * 0.071, B + 0.08, 0.014, C.iron, 0.014))
      // Towers with a clock, a belfry open on all sides and a tiled dome.
      for (const s of [-1, 1]) {
        const x = s * 0.112
        g.add(rbox(0.046, 0.184, 0.054, p.wall, x, B + 0.092, -0.006, 0.002), at(cornice(0.046, 0.054, 0, p.trim, 0.9), x, B + 0.182, -0.006), bit(0.0485, 0.004, 0.0565, p.trim, x, B + 0.07, -0.006))
        for (const [dx, c] of [[-0.0205, p.trim], [0.0205, p.trim]] as const) for (let k = 0; k < 14; k++) g.add(bit(k % 2 ? 0.0062 : 0.0044, 0.0088, 0.0024, c, x + dx, B + 0.008 + k * 0.0128, 0.0218))
        g.add(win(0.016, 0.032, x, B + 0.038, 0.0215, { frame: p.trim, grille: C.iron }), arch(0.016, 0.042, C.glass, x, B + 0.086, 0.022, 0.003), trimmed({ x, y: B + 0.086, w: 0.016, h: 0.042 }, 0.0026, p.trim, 0.0225), balcony(0.026, x, B + 0.082, 0.022, C.iron, 0.011), disc(0.0088, 0.003, C.white, x, B + 0.156, 0.022), at(made(new THREE.TorusGeometry(0.0092, 0.0012, 5, 20), C.ochre), x, B + 0.156, 0.0232), bit(0.0009, 0.006, 0.001, C.iron, x, B + 0.159, 0.0242), bit(0.0045, 0.0009, 0.001, C.iron, x + 0.002, B + 0.156, 0.0242))
        const belfry = group(bit(0.026, 0.034, 0.026, C.timberDark, 0, 0.017, 0))
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2
          belfry.add(at(pierced(0.038, 0.038, 0.005, p.wall, [{ x: 0, y: 0.005, w: 0.017, h: 0.028 }]), Math.sin(a) * 0.0165, 0, Math.cos(a) * 0.0165, a), at(trimmed({ x: 0, y: 0.005, w: 0.017, h: 0.028 }, 0.0022, p.trim, 0), Math.sin(a) * 0.0195, 0.005, Math.cos(a) * 0.0195, a), column(0.036, 0.0022, C.white, Math.sin(a + 0.785) * 0.0275, 0, Math.cos(a + 0.785) * 0.0275, 7))
        }
        g.add(at(belfry, x, B + 0.193, -0.006), lathe([[0, 0], [0.007, 0], [0.0052, 0.004], [0.0036, 0.009], [0, 0.011]], C.ochre, x, B + 0.204, 0.0075, 10), at(cornice(0.038, 0.038, 0, p.trim, 0.8), x, B + 0.23, -0.006), cupola(0.0205, p.roof, p.trim, x, B + 0.239, -0.006, { tall: 1.15, ribs: 8 }))
      }
      // The great dome in the middle.
      g.add(rbox(0.07, 0.016, 0.07, p.wall, 0, B + 0.16, -0.036, 0.002), cupola(0.033, p.roof, p.trim, 0, B + 0.167, -0.036, { tall: 1.06, drum: 0.026, wall: p.wall, ribs: 12 }))
      // Two flights of steps meet at the door, over a small fountain, between clipped box and lemons.
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        const a = 0.2 + k * 0.28
        g.add(at(bit(0.012, B - k * 0.0031, 0.026, k % 2 ? C.white : C.cream), s * (0.012 + Math.sin(a) * 0.036), (B - k * 0.0031) / 2, Z + 0.03 + (1 - Math.cos(a)) * 0.022, s * a * 0.7))
      }
      g.add(bit(0.03, B, 0.02, C.white, 0, B / 2, Z + 0.026), balustrade(0.03, 0, B, Z + 0.037, p.wall, 0, 0.011), lathe([[0.012, 0], [0.013, 0.005], [0.011, 0.006]], C.stone, 0, 0, F + 0.004, 14), lathe([[0.0115, 0.0046], [0, 0.0048]], C.waterBody, 0, 0, F + 0.004, 14), bead(0.003, C.ochre, 0, 0.011, F - 0.006))
      for (const s of [-1, 1]) g.add(hedge(0.05, 0.009, 0.009, s * 0.1, 0, F - 0.004, 0, 3), hedge(0.03, 0.009, 0.009, s * 0.126, 0, F - 0.024, Math.PI / 2, 5), cypress(0.07, s * 0.09, 0.056), urn(0.016, C.white, s * 0.066, 0, F - 0.006, C.signalRed), statue(0.022, C.white, s * 0.0465, B + 0.0, Z + 0.024))
      return g.add(azulejos(0.05, 0.0105, -0.09, B + 0.008, 0.0145, p.roof), azulejos(0.05, 0.0105, 0.09, B + 0.008, 0.0145, p.roof), bulb(0.003, C.lampWarm, -0.05, B + 0.05, Z + 0.016), bulb(0.003, C.lampWarm, 0.05, B + 0.05, Z + 0.016)) as Model
    },
  },
]
