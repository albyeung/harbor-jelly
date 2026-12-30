import * as THREE from 'three/webgpu'
import { ball, bar, bulb, chip, cone, cyl, hull, prism, rand, rbox } from '../kit'
import { C } from '../style'
import {
  TAU, arcade, around, balustrade, bead, bit, column, cornice, cupola, curve, feather, flag, gable, glassy, hedge, inset, lathe, made, pierced,
  plate, rail, scroll, sheet, statue, steps, trimmed, tube, urn, type P2, type P3,
} from './fine'
import {
  arch, at, awning, azulejos, balcony, band, barrel, body, climber, disc, dome, door, farolillo, group, hip, lamplight, palm, parasol, person,
  pot, string, table, tiles, win, windows, type Design, type Model, type Paint,
} from './parts'

const D = 0.15
const F = D / 2
const paint = (wall: string, trim: string, roof: string = C.roofTerracotta): Paint => ({ wall, trim, roof })
const box = (w: number, h: number, color: string, x = 0, y = 0, z = 0, d = D) => rbox(w, h, d, color, x, y + h / 2, z, 0.006)
// Dried palm or cane, laid in shaggy courses.
const thatch = (w: number, d: number, y: number, rise: number, color: string): Model => {
  const g = group()
  for (let k = 0; k < 4; k++) g.add(hip(w * (1 - k * 0.2), d * (1 - k * 0.2), rise * 0.42, k % 2 ? color : C.ochre, y + k * rise * 0.24, 0.72))
  return g
}
const sign = (w: number, y: number, z: number, back: string, front: string, x = 0): Model => {
  const g = group(chip(w, 0.02, 0.006, back, x, y, z))
  const n = Math.round(w / 0.013) - 1
  for (let k = 0; k < n; k++) g.add(chip(0.006, k % 3 ? 0.009 : 0.012, 0.003, front, x + (k / (n - 1) - 0.5) * (w - 0.024), y, z + 0.004))
  return g
}

export const CAFES: Design[] = [
  {
    id: 'chiringuito', name: 'Chiringuito', from: 1, note: 'The beach bar: a cane roof, stools and cold drinks.', paint: paint(C.signalBlue, C.white, C.timber),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.1, d: D, flat: false }, chip(0.24, 0.006, 0.2, C.sand, 0, 0.003, 0.02), thatch(0.24, 0.19, 0.095, 0.075, p.roof))
      for (const x of [-0.095, 0.095]) for (const z of [-0.06, 0.06]) g.add(cyl(0.004, 0.005, 0.1, C.timber, x, 0.05, z, 8))
      g.add(rbox(0.17, 0.045, 0.03, p.wall, 0, 0.023, 0.035, 0.005), chip(0.182, 0.006, 0.04, p.trim, 0, 0.048, 0.035), box(0.16, 0.085, p.trim, 0, 0, -0.045, 0.03))
      for (let k = 0; k < 9; k++) g.add(cyl(0.003, 0.0036, 0.016, [C.signalRed, C.green, C.amber][k % 3], (k / 8 - 0.5) * 0.13, 0.062, -0.026, 6))
      for (const x of [-0.06, -0.02, 0.02, 0.06]) g.add(cyl(0.009, 0.009, 0.004, p.trim, x, 0.03, 0.075, 10), cyl(0.002, 0.004, 0.03, C.iron, x, 0.015, 0.075, 6))
      return g.add(person(0, 0.005, C.white), palm(0.14, 0.122, 0.05)) as Model
    },
  },
  {
    id: 'espeto', name: 'Espeto grill', from: 1, note: 'Sardines on canes, roasted in a sand-filled boat.', paint: paint(C.signalBlue, C.white, C.signalRed),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.07, d: D, flat: false }, chip(0.24, 0.006, 0.2, C.sand, 0, 0.003, 0.01))
      const boat = hull(0.19, 0.07, 0.03, 0.014, p.wall, p.roof)
      g.add(at(group(boat), -0.02, 0.02, 0.05), chip(0.13, 0.006, 0.042, C.sand, -0.035, 0.053, 0.05), chip(0.17, 0.005, 0.066, p.trim, -0.02, 0.046, 0.05))
      for (let k = 0; k < 5; k++) {
        const x = -0.085 + k * 0.024
        const cane = bar([x, 0.05, 0.062], [x, 0.1, 0.05], 0.0014, C.timber, 5)
        g.add(cane)
        for (let f = 0; f < 4; f++) g.add(rbox(0.016, 0.005, 0.005, f % 2 ? C.herring : C.mackerel, x, 0.066 + f * 0.0085, 0.0595 - f * 0.0022, 0.0022))
      }
      for (let k = 0; k < 6; k++) g.add(bulb(0.005, k % 2 ? C.lampAmber : C.lampRed, -0.075 + k * 0.02, 0.057, 0.036, 1.1))
      for (let k = 0; k < 4; k++) g.add(ball(0.007 + k * 0.004, C.gullGrey, -0.03 + k * 0.007, 0.11 + k * 0.02, 0.03))
      return g.add(person(0.045, 0.0, C.white), parasol(0.09, -0.02, p.roof, p.trim, 0.005, 1.35), table(0.09, -0.02, p.trim, p.wall, 0.005), box(0.11, 0.06, p.trim, -0.045, 0, -0.055, 0.04), thatch(0.13, 0.065, 0.058, 0.03, C.timber).translateX(-0.045).translateZ(-0.055)) as Model
    },
  },
  {
    id: 'kiosk', name: 'Alameda kiosk', from: 1, note: 'An iron kiosk for coffee and flowers.', paint: paint(C.green, C.cream, C.tealDeep),
    build: (p) => {
      const g = body({ w: 0.12, h: 0.12, d: 0.12, flat: false }, cyl(0.058, 0.06, 0.01, C.stone, 0, 0.005, 0, 8), cyl(0.048, 0.048, 0.04, p.wall, 0, 0.03, 0, 8), cyl(0.044, 0.044, 0.05, C.glass, 0, 0.075, 0, 8), cyl(0.066, 0.05, 0.008, p.trim, 0, 0.103, 0, 8), cone(0.07, 0.036, p.roof, 0, 0.125, 0, 8), ball(0.017, p.roof, 0, 0.144, 0), cyl(0.002, 0.002, 0.024, C.ochre, 0, 0.17, 0, 6), ball(0.004, C.ochre, 0, 0.184, 0))
      for (let k = 0; k < 8; k++) g.add(cyl(0.0026, 0.0026, 0.054, p.wall, Math.cos((k / 8) * Math.PI * 2) * 0.047, 0.075, Math.sin((k / 8) * Math.PI * 2) * 0.047, 6))
      for (let k = 0; k < 7; k++) g.add(pot(-0.075 + (k % 4) * 0.022, 0.06 + Math.floor(k / 4) * 0.018, [C.signalRed, C.signalYellow, C.pink, C.coral][k % 4], 0.8))
      return g.add(lamplight(0.03, 0.02, 0.004, C.lampWarm, 0, 0.075, 0.0445), table(0.08, 0.05, p.trim, p.wall), person(0.04, 0.075, C.berry)) as Model
    },
  },
  {
    id: 'tapas', name: 'Tapas bar', from: 2, note: 'Tiled front, barrels for tables and hams in the window.', paint: paint(C.white, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.19, h: 0.13, d: D, flat: false }, box(0.19, 0.13, p.wall), at(tiles(0.19, D, 0.042, p.roof, 0), 0, 0.13, 0), azulejos(0.185, 0.032, 0, 0.018, F, p.trim), door(0.036, 0.07, 0, F + 0.002, C.timberDark, p.trim), sign(0.12, 0.1, F + 0.002, C.timberDark, C.lampWarm))
      for (const x of [-0.06, 0.06]) {
        g.add(win(0.044, 0.04, x, 0.06, F, { frame: C.timberDark }))
        for (let k = 0; k < 3; k++) g.add(ball(0.005, C.maroon, x + (k - 1) * 0.013, 0.066, F + 0.007), ball(0.0034, C.cream, x + (k - 1) * 0.013, 0.073, F + 0.007))
      }
      for (const x of [-0.07, 0.066]) g.add(barrel(x, F + 0.03), chip(0.032, 0.003, 0.026, C.timber, x, 0.028, F + 0.03), ball(0.003, C.moss, x, 0.032, F + 0.03), person(x + 0.025, F + 0.032, C.ochre))
      return g.add(person(-0.095, F + 0.036, C.teal)) as Model
    },
  },
  {
    id: 'helados', name: 'Ice cream parlour', from: 2, note: 'A giant cone and a pink striped awning.', paint: paint(C.pink, C.coral, C.white),
    build: (p) => {
      const g = body({ w: 0.17, h: 0.12, d: D, flat: true }, box(0.17, 0.12, p.wall), band(0.17, D, 0.12, p.roof, 0.012, 0.006), awning(0.16, 0, 0.09, F, p.trim, C.white), door(0.03, 0.06, 0.055, F, C.white, p.trim), chip(0.09, 0.046, 0.006, C.white, -0.025, 0.044, F), chip(0.084, 0.036, 0.008, C.glass, -0.025, 0.048, F))
      for (let k = 0; k < 6; k++) g.add(ball(0.007, [C.pink, C.mint, C.signalYellow, C.timber, C.paleBlue, C.white][k], -0.058 + k * 0.013, 0.036, F + 0.006))
      const cornet = cone(0.024, 0.062, C.ochre, 0, 0.156, 0.02, 14)
      cornet.rotation.x = Math.PI
      return g.add(cornet, ball(0.028, C.jellyBell, 0, 0.192, 0.02), ball(0.022, C.mint, 0.008, 0.216, 0.02), ball(0.016, p.trim, -0.004, 0.236, 0.022), ball(0.006, C.signalRed, 0, 0.253, 0.022), table(-0.05, F + 0.045, C.white, p.trim), table(0.02, F + 0.045, C.white, C.mint)) as Model
    },
  },
  {
    id: 'churros', name: 'Churrería', from: 2, note: 'Coils of hot churros and thick chocolate.', paint: paint(C.signalYellow, C.maroon, C.white),
    build: (p) => {
      const g = body({ w: 0.18, h: 0.115, d: D, flat: true }, box(0.18, 0.115, p.wall), band(0.18, D, 0.115, p.trim, 0.01, 0.006), awning(0.17, 0, 0.09, F, p.trim, p.roof), chip(0.15, 0.032, 0.02, p.roof, 0, 0.018, F + 0.004), chip(0.156, 0.004, 0.026, C.steel, 0, 0.036, F + 0.006), chip(0.14, 0.036, 0.004, C.glass, 0, 0.06, F))
      const wheel = (x: number, y: number, z: number, s: number) => {
        for (let k = 0; k < 34; k++) {
          const a = k * 0.42
          const r = (0.004 + k * 0.00072) * s
          g.add(ball(0.0042 * s, k % 5 ? C.amber : C.ochre, x + Math.cos(a) * r, y + Math.sin(a) * r, z))
        }
      }
      wheel(0, 0.158, 0.05, 1.45)
      g.add(cyl(0.004, 0.004, 0.03, p.trim, 0, 0.128, 0.044, 6))
      for (const x of [-0.045, 0.02]) g.add(cyl(0.006, 0.005, 0.01, C.white, x, 0.044, F + 0.012, 10), cyl(0.005, 0.005, 0.002, C.timberDark, x, 0.049, F + 0.012, 10))
      return g.add(person(0, F - 0.005, C.white, 0.02), person(0.05, F + 0.04, C.signalBlue), person(0.08, F + 0.045, C.green), table(-0.06, F + 0.05, p.roof, p.trim)) as Model
    },
  },
  {
    id: 'bodega', name: 'Bodega', from: 3, note: 'Sweet Málaga wine straight from the barrel.', paint: paint(C.cream, C.timberDark),
    build: (p) => {
      const g = body({ w: 0.21, h: 0.14, d: D, flat: false }, box(0.21, 0.14, p.wall), at(tiles(0.21, D, 0.046, p.roof, 0), 0, 0.14, 0), arch(0.12, 0.112, p.trim, -0.03, 0, F, 0.006), arch(0.108, 0.104, C.timberDark, -0.03, 0, F + 0.002, 0.007))
      for (const [x, y] of [[-0.066, 0], [-0.041, 0], [-0.016, 0], [0.009, 0], [-0.053, 0.022], [-0.028, 0.022], [-0.003, 0.022], [-0.041, 0.044], [-0.016, 0.044]] as const) g.add(barrel(x, F + 0.004, y, true))
      return g.add(win(0.024, 0.032, 0.072, 0.06, F, { grille: C.iron, box: true }), sign(0.05, 0.104, F + 0.002, p.trim, C.ochre, 0.072), barrel(0.05, F + 0.035), barrel(0.09, F + 0.035), chip(0.02, 0.012, 0.02, C.white, 0.05, 0.032, F + 0.035), person(0.07, F + 0.045, C.violet), climber(0.1, 0.05, -0.03, F + 0.002, C.violet, 8, 0.098)) as Model
    },
  },
  {
    id: 'teteria', name: 'Moorish teahouse', from: 3, note: 'Mint tea, cushions and coloured glass lamps.', paint: paint(C.tealDeep, C.ochre, C.white),
    build: (p) => {
      const g = body({ w: 0.19, h: 0.15, d: D, flat: true }, box(0.19, 0.15, p.wall), band(0.19, D, 0.15, p.trim, 0.008, 0.006), azulejos(0.18, 0.02, 0, 0.134, F, p.wall, C.white, p.trim), door(0.042, 0.082, 0, F, C.violet, p.trim, 'moor'), dome(0.034, p.trim, 0, 0.156, 0))
      for (const x of [-0.062, 0.062]) g.add(win(0.034, 0.06, x, 0.07, F, { moor: true, frame: p.trim }))
      for (const [x, c] of [[-0.036, C.lampRed], [0.036, C.lampAmber], [-0.09, C.lampGreen], [0.09, C.lampRed]] as const) g.add(bulb(0.007, c, x, 0.1, F + 0.018, 1.3), cone(0.006, 0.008, p.trim, x, 0.11, F + 0.018, 8), bar([x, 0.114, F + 0.018], [x, 0.126, F], 0.001, C.iron, 4))
      for (const x of [-0.055, 0.055]) g.add(chip(0.07, 0.004, 0.05, C.maroon, x, 0.003, F + 0.035), cyl(0.013, 0.013, 0.012, p.trim, x, 0.011, F + 0.035, 10), rbox(0.018, 0.009, 0.018, C.berry, x - 0.024, 0.009, F + 0.035, 0.004), rbox(0.018, 0.009, 0.018, C.orange, x + 0.024, 0.009, F + 0.035, 0.004), ball(0.004, C.steel, x, 0.021, F + 0.035))
      return g
    },
  },
  {
    id: 'freiduria', name: 'Fried fish shop', from: 3, note: 'Pescaíto frito under a very large anchovy.', paint: paint(C.white, C.teal, C.signalBlue),
    build: (p) => {
      const fish = prism([[-0.07, 0], [-0.03, 0.018], [0.03, 0.016], [0.058, 0.002], [0.08, 0.018], [0.076, 0], [0.08, -0.016], [0.058, -0.002], [0.03, -0.014], [-0.03, -0.016]], 0.02, C.mackerel, 0.004)
      const g = body({ w: 0.19, h: 0.12, d: D, flat: true }, box(0.19, 0.12, p.wall), rbox(0.193, 0.034, D + 0.003, p.trim, 0, 0.017, 0, 0.003), band(0.19, D, 0.12, p.roof, 0.01, 0.006), at(fish, 0, 0.156, 0.045), disc(0.0055, 0.024, C.white, -0.046, 0.16, 0.045, 12), disc(0.003, 0.026, C.iron, -0.046, 0.16, 0.045, 10), awning(0.175, 0, 0.094, F, p.roof, C.white), chip(0.1, 0.042, 0.006, C.glass, -0.03, 0.056, F), door(0.03, 0.062, 0.06, F, p.roof))
      for (const x of [-0.04, 0.04]) g.add(cyl(0.002, 0.002, 0.03, C.iron, x, 0.132, 0.045, 5))
      for (let k = 0; k < 6; k++) g.add(rbox(0.012, 0.005, 0.006, k % 2 ? C.amber : C.herring, -0.066 + k * 0.014, 0.042, F + 0.006, 0.002))
      return g.add(table(-0.06, F + 0.05, C.paleBlue, p.roof), table(0.01, F + 0.05, C.paleBlue, p.roof), person(-0.03, F + 0.055, C.signalRed)) as Model
    },
  },
  {
    id: 'grancafe', name: 'Grand café', from: 4, note: 'Marble tables and waiters in white on the main street.', paint: paint(C.cream, C.green, C.white),
    build: (p) => {
      const g = body({ w: 0.22, h: 0.18, d: D, flat: true }, rbox(0.22, 0.175, D, p.wall, 0, 0.088, 0, 0.022), rbox(0.232, 0.012, D + 0.012, p.roof, 0, 0.172, 0, 0.005), rbox(0.226, 0.008, D + 0.006, p.roof, 0, 0.094, 0, 0.003))
      for (const x of [-0.072, -0.024, 0.024, 0.072]) g.add(arch(0.038, 0.07, p.trim, x, 0, F, 0.006), arch(0.031, 0.064, C.glass, x, 0, F + 0.002, 0.006), lamplight(0.02, 0.018, 0.004, C.lampWarm, x, 0.034, F + 0.005, 0.8))
      g.add(windows(4, 1, 0.144, 0.13, 0, F, 0.02, 0.038, { frame: p.roof }), balcony(0.19, 0, 0.1, F, C.iron, 0.02), awning(0.2, 0, 0.078, F, p.trim, p.trim, 0.04), sign(0.1, 0.193, F - 0.012, p.trim, C.ochre))
      for (let k = 0; k < 4; k++) g.add(table(-0.081 + k * 0.054, F + 0.056, C.white, C.timber))
      return g.add(person(-0.054, F + 0.046, C.white), person(0.054, F + 0.07, C.berry)) as Model
    },
  },
  {
    id: 'tablao', name: 'Flamenco tablao', from: 4, note: 'A stage, a guitar and a red dress at the door.', paint: paint(C.maroon, C.ochre, C.iron),
    build: (p) => {
      const g = body({ w: 0.2, h: 0.16, d: D, flat: true }, box(0.2, 0.155, p.wall), band(0.2, D, 0.155, p.trim, 0.01, 0.008), door(0.04, 0.072, -0.06, F, C.timberDark, p.trim, 'round'), sign(0.13, 0.132, F + 0.002, p.roof, C.lampAmber), chip(0.11, 0.074, 0.006, p.roof, 0.03, 0.062, F), chip(0.018, 0.074, 0.01, C.signalRed, -0.02, 0.062, F + 0.002), chip(0.018, 0.074, 0.01, C.signalRed, 0.08, 0.062, F + 0.002), chip(0.13, 0.014, 0.055, C.timber, 0.03, 0.008, F + 0.026))
      const dancer = (x: number, z: number) => group(cone(0.019, 0.034, C.signalRed, x, 0.031, z, 14), cone(0.022, 0.012, C.berry, x, 0.02, z, 14), cyl(0.005, 0.007, 0.016, C.signalRed, x, 0.052, z, 8), ball(0.0075, C.clay, x, 0.067, z), ball(0.0066, C.rubber, x, 0.07, z - 0.003), ball(0.0035, C.signalRed, x + 0.006, 0.073, z), bar([x + 0.005, 0.058, z], [x + 0.016, 0.076, z], 0.0022, C.clay, 5), bar([x - 0.005, 0.058, z], [x - 0.014, 0.05, z], 0.0022, C.clay, 5))
      return g.add(dancer(0.052, F + 0.028), chip(0.012, 0.012, 0.012, C.timberDark, 0.0, 0.021, F + 0.02), at(person(0, 0, C.rubber), 0, 0.02, F + 0.02), disc(0.007, 0.006, C.orange, 0.004, 0.04, F + 0.033, 12), disc(0.0055, 0.006, C.orange, -0.005, 0.044, F + 0.033, 12), bar([-0.006, 0.044, F + 0.033], [-0.021, 0.054, F + 0.033], 0.0016, C.timber, 5), farolillo(-0.03, 0.105, F + 0.03, C.signalRed, 0.009), farolillo(0.09, 0.105, F + 0.03, C.white, 0.009), string([-0.1, 0.118, F + 0.012], [0.1, 0.118, F + 0.012], 9, [C.lampWarm], 0.0035, 0.008)) as Model
    },
  },
  {
    id: 'pasteleria', name: 'Cake shop', from: 4, note: 'Tortas, borrachuelos and a cake on the roof.', paint: paint(C.mint, C.white, C.coral),
    build: (p) => {
      const g = body({ w: 0.18, h: 0.14, d: D, flat: true }, box(0.18, 0.135, p.wall), band(0.18, D, 0.135, p.trim, 0.012, 0.008), awning(0.165, 0, 0.1, F, p.roof, C.white), door(0.032, 0.066, 0, F, p.trim, p.roof))
      for (const x of [-0.054, 0.054]) {
        g.add(win(0.048, 0.044, x, 0.052, F, { frame: p.trim }))
        for (let k = 0; k < 3; k++) g.add(cyl(0.0055, 0.0055, 0.007, [C.pink, C.timber, C.signalYellow][k], x + (k - 1) * 0.015, 0.036, F + 0.008, 10), ball(0.0025, C.signalRed, x + (k - 1) * 0.015, 0.042, F + 0.008))
      }
      for (const [r, y, c] of [[0.045, 0.156, C.jellyBell], [0.032, 0.181, C.white], [0.02, 0.203, C.pink]] as const) {
        g.add(cyl(r, r, 0.024, c, 0, y, 0.01, 22))
        for (let k = 0; k < 12; k++) g.add(ball(0.0045, p.roof, Math.cos((k / 12) * Math.PI * 2) * r * 0.94, y + 0.013, 0.01 + Math.sin((k / 12) * Math.PI * 2) * r * 0.94))
      }
      return g.add(ball(0.008, C.signalRed, 0, 0.222, 0.01), table(-0.055, F + 0.05, C.white, p.roof), table(0.055, F + 0.05, C.white, p.roof), person(0.02, F + 0.045, C.violet)) as Model
    },
  },
  {
    id: 'azotea', name: 'Rooftop bar', from: 5, note: 'A rounded corner house with three terraces, a pool on the edge and the port lights below.', paint: paint(C.white, C.timber, C.violet),
    build: (p) => {
      const g = body({ w: 0.25, h: 0.27, d: 0.15, flat: true })
      const shape = (w: number, d: number, x: number): P2[] => {
        const r = 0.044
        const out: P2[] = [[x - w / 2, -d / 2], [x + w / 2, -d / 2], [x + w / 2, d / 2 - r]]
        for (let k = 1; k < 12; k++) out.push([x + w / 2 - r + Math.cos((k / 12) * 1.5708) * r, d / 2 - r + Math.sin((k / 12) * 1.5708) * r])
        out.push([x + w / 2 - r, d / 2])
        for (let k = 1; k < 10; k++) out.push([x + w / 2 - r - (k / 10) * (w - r), d / 2])
        return [...out, [x - w / 2, d / 2]]
      }
      const faced = (w: number, d: number, x: number, y: number, h: number, floors: number) => {
        const wall = shape(w, d, x)
        g.add(plate(wall, h, p.wall, y, 0.001))
        const face = wall.slice(3)
        for (let f = 0; f < floors; f++) {
          const m = y + (h / floors) * (f + 0.5)
          g.add(around(face, (k) => (k % 2 ? group(glassy(0.0098, (h / floors) * 0.6, 0.004, 0, m, 0, 0, (k + f) % 3 === 0), bit(0.0118, 0.0018, 0.005, p.trim, 0, m + (h / floors) * 0.32, 0), bit(0.0118, 0.0018, 0.005, p.trim, 0, m - (h / floors) * 0.32, 0)) : bit(0.0032, h / floors, 0.007, p.trim, 0, m, 0))))
          g.add(plate(shape(w + 0.007, d + 0.007, x), 0.0036, p.wall, y + (h / floors) * (f + 1) - 0.002, 0.001))
        }
        g.add(rail(shape(w - 0.002, d - 0.002, x), y + h, 0.012, C.paleBlue, true, 1, 0.0008), plate(shape(w - 0.006, d - 0.006, x), 0.0018, C.timber, y + h + 0.0006, 0))
      }
      faced(0.22, 0.14, 0, 0.05, 0.088, 2)
      faced(0.15, 0.112, -0.034, 0.139, 0.044, 1)
      faced(0.082, 0.084, -0.066, 0.184, 0.034, 1)
      // Shops under arches, and the way up.
      g.add(plate(shape(0.21, 0.13, 0), 0.05, C.timberDark, 0, 0), at(arcade(5, 0.036, 0.05, p.wall, { back: C.glass, trim: p.trim, columns: C.cream, depth: 0.008 }), -0.02, 0, 0.069), at(arcade(2, 0.036, 0.05, p.wall, { back: C.glass, trim: p.trim, depth: 0.008 }), 0.108, 0, 0.002, Math.PI / 2), column(0.05, 0.0035, C.cream, 0.099, 0, 0.056))
      for (const x of [-0.092, -0.056, -0.02, 0.016, 0.052]) g.add(bulb(0.0026, C.lampWarm, x, 0.046, 0.078), pot(x + 0.018, 0.086, C.coral, 0.6))
      // First terrace: a pool that runs over its edge, sunbeds, a bar.
      const t1 = 0.14
      g.add(plate(curve([[0.05, 0.012], [0.082, 0.006], [0.1, 0.024], [0.092, 0.048], [0.066, 0.06], [0.05, 0.046]], 36), 0.006, p.wall, t1), plate(curve([[0.054, 0.016], [0.081, 0.01], [0.097, 0.026], [0.089, 0.046], [0.066, 0.056], [0.054, 0.044]], 36), 0.0036, C.waterBody, t1 + 0.004), person(0.074, 0.03, C.coral, t1 - 0.012), chip(0.018, 0.003, 0.008, p.roof, 0.026, t1 + 0.008, 0.06), chip(0.018, 0.003, 0.008, p.roof, 0.0, t1 + 0.008, 0.06), parasol(0.013, 0.057, p.roof, C.white, t1, 0.62), feather(0.055, 0.094, -0.03, t1, 7))
      // Second terrace: tables under a pergola with a vine.
      const t2 = 0.185
      for (const x of [-0.018, 0.034]) for (const z of [-0.036, 0.044]) g.add(bar([x, t2, z], [x, t2 + 0.036, z], 0.0016, p.trim, 6))
      for (let k = 0; k < 10; k++) g.add(bit(0.0024, 0.003, 0.092, p.trim, -0.022 + k * 0.0066, t2 + 0.038, 0.004))
      const random = rand(6)
      for (let k = 0; k < 44; k++) g.add(bead(0.003 + random() * 0.0024, [C.leaf, C.weed, C.berry, C.leafLight][k % 4], -0.024 + random() * 0.064, t2 + 0.0405 + random() * 0.002, -0.036 + random() * 0.084))
      g.add(at(table(0, 0, C.white, p.roof), 0.008, t2, 0.024, 0, 0.7), at(table(0, 0, C.white, p.roof), 0.008, t2, -0.012, 0, 0.7), person(0.03, 0.012, C.white, t2), farolillo(-0.005, t2 + 0.029, 0.034, C.lampAmber, 0.0045), farolillo(0.022, t2 + 0.029, 0.034, C.lampRed, 0.0045))
      // The top: the bar itself, its shelves lit from behind, and the sign.
      const t3 = 0.219
      g.add(rbox(0.05, 0.012, 0.012, C.timberDark, -0.068, t3 + 0.006, 0.012, 0.002), bit(0.052, 0.0016, 0.014, C.white, -0.068, t3 + 0.0125, 0.012), rbox(0.056, 0.032, 0.006, p.trim, -0.068, t3 + 0.016, -0.026, 0.001), lamplight(0.05, 0.022, 0.002, C.lampAmber, -0.068, t3 + 0.017, -0.0225, 0.8), person(-0.074, -0.008, C.white, t3), person(-0.052, 0.028, p.roof, t3), sheet((u, v) => [-0.068 + (u - 0.5) * 0.078, t3 + 0.044 + Math.sin(u * Math.PI) * 0.006, -0.008 + (v - 0.5) * 0.056], 10, 1, p.roof))
      for (let k = 0; k < 13; k++) g.add(lathe([[0.0011, 0], [0.0011, 0.004], [0.0005, 0.0065]], [C.green, C.signalRed, C.white, C.orange][k % 4], -0.091 + k * 0.0038, t3 + 0.008 + (k % 2) * 0.0095, -0.02, 5))
      for (const x of [-0.104, -0.032]) g.add(bar([x, t3, -0.03], [x, t3 + 0.044, -0.03], 0.0014, C.iron, 5), bar([x, t3, 0.016], [x, t3 + 0.044, 0.016], 0.0014, C.iron, 5))
      for (let k = 0; k < 7; k++) g.add(lamplight(0.0068, k % 3 ? 0.0085 : 0.0105, 0.0024, k % 2 ? C.lampRed : C.lampWarm, -0.095 + k * 0.0095, t3 + 0.056, 0.02, 1.2))
      g.add(bit(0.068, 0.0012, 0.0012, C.iron, -0.067, t3 + 0.049, 0.019), string([-0.03, t3 + 0.04, 0.03], [0.104, t1 + 0.052, 0.05], 13, [C.lampWarm], 0.0025, 0.016), bar([0.104, t1, 0.03], [0.104, t1 + 0.052, 0.05], 0.0012, C.iron, 5))
      return g.add(person(0.02, 0.096, C.violet), person(-0.07, 0.098, C.signalYellow), at(table(0, 0, C.white, p.roof), -0.036, 0, 0.1, 0, 0.85), at(table(0, 0, C.white, p.roof), 0.064, 0, 0.098, 0, 0.85)) as Model
    },
  },
  {
    id: 'muelle', name: 'Glass quay restaurant', from: 5, note: 'White sails stretched from masts over a glass hall, like the ones on Muelle Uno.', paint: paint(C.white, C.steel, C.signalBlue),
    build: (p) => {
      const g = body({ w: 0.27, h: 0.17, d: 0.15, flat: true })
      // A deck of boards on piles, with a glass rail and steps to the water.
      g.add(bit(0.26, 0.006, 0.19, C.timberDark, 0, 0.007, 0.012))
      for (let k = 0; k < 30; k++) g.add(bit(0.0076, 0.0022, 0.19, k % 4 ? C.timber : C.brick, -0.1257 + k * 0.00867, 0.0108, 0.012))
      for (let k = 0; k < 7; k++) g.add(lathe([[0.004, 0], [0.004, 0.008]], C.iron, -0.12 + k * 0.04, 0, 0.1, 7))
      const line: P2[] = [[-0.128, -0.03], [-0.128, 0.106], [-0.03, 0.106]]
      for (const [a, b] of [[line[0], line[1]], [line[1], line[2]], [[0.03, 0.106], [0.128, 0.106]], [[0.128, 0.106], [0.128, -0.03]]] as P2[][]) for (let k = 0; k <= 6; k++) {
        const [x, z] = [a[0] + ((b[0] - a[0]) * k) / 6, a[1] + ((b[1] - a[1]) * k) / 6]
        g.add(bit(0.0015, 0.016, 0.0015, p.trim, x, 0.02, z))
        if (k < 6) g.add(at(bit(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6 - 0.003, 0.0105, 0.001, C.paleBlue), x + (b[0] - a[0]) / 12, 0.0195, z + (b[1] - a[1]) / 12, a[0] === b[0] ? Math.PI / 2 : 0))
      }
      g.add(steps(0.052, 3, 0.0035, 0.007, C.timber, 0, 0, 0.104))
      // The hall: curved in plan, slim mullions, tables lit inside, a planted roof.
      const hall = curve([[-0.108, -0.066], [0, -0.072], [0.108, -0.066], [0.112, -0.01], [0.06, 0.018], [0, 0.026], [-0.06, 0.018], [-0.112, -0.01]], 60)
      g.add(plate(inset(hall, 0.006), 0.062, C.timberDark, 0.012, 0), around(hall, (k) => group(glassy(0.0082, 0.052, 0.002, 0, 0.04, 0, 0, k % 3 === 0), bit(0.0014, 0.062, 0.0036, p.trim, 0.0052, 0.043, 0), bit(0.0095, 0.0014, 0.0034, p.trim, 0, 0.048, 0))), plate(hall.map(([x, z]): P2 => [x * 1.05, z * 1.09 + 0.003]), 0.0062, p.wall, 0.074), plate(inset(hall, 0.005), 0.002, C.grass, 0.0795, 0))
      for (let k = 0; k < 7; k++) g.add(lathe([[0, 0], [0.0048, 0], [0.0018, 0.006], [0, 0.007]], C.lampAmber, -0.078 + k * 0.026, 0.058, 0.0235 - Math.abs(k - 3) * 0.0032, 8), lamplight(0.012, 0.009, 0.0014, C.lampWarm, -0.078 + k * 0.026, 0.05, 0.0215 - Math.abs(k - 3) * 0.0034, 0.9))
      // Three sails: each a sheet pulled tight between two high corners and two low ones.
      const sail = (x: number, w: number, d: number, low: number, high: number, turn: number, color: string) => {
        const corner: P3[] = [[-w / 2, high, -d * 0.4], [w / 2, low, -d * 0.52], [w / 2 + 0.008, high * 0.86, d * 0.5], [-w / 2 - 0.006, low, d * 0.56]]
        const at4 = (u: number, v: number): P3 => {
          const [a, b, c, e] = corner
          const pull = 0.13 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
          const side = (q: number) => 0.16 * Math.sin(Math.PI * q)
          const us = u + (0.5 - u) * side(v)
          const vs = v + (0.5 - v) * side(u)
          return [0, 1, 2].map((i) => (a[i] * (1 - us) + b[i] * us) * (1 - vs) + (e[i] * (1 - us) + c[i] * us) * vs - (i === 1 ? pull * 0.04 : 0)) as P3
        }
        const s = group(sheet(at4, 14, 14, color))
        for (const edge of [(t: number) => at4(t, 0), (t: number) => at4(1, t), (t: number) => at4(t, 1), (t: number) => at4(0, t)]) s.add(tube([...Array(9)].map((_, k) => edge(k / 8)), 0.0013, p.trim, 16, 5))
        for (const k of [0, 2]) {
          const [cx, cy, cz] = corner[k]
          s.add(bar([cx * 0.96, 0, cz], [cx * 1.12, cy + 0.03, cz * 1.05], 0.0024, C.white, 7), bar([cx * 1.12, cy + 0.03, cz * 1.05], [cx, cy, cz], 0.0008, C.iron, 4), bead(0.0032, p.roof, cx * 1.12, cy + 0.032, cz * 1.05), bar([cx * 1.12, cy + 0.03, cz * 1.05], [cx * 1.5, 0, cz * 1.2], 0.0007, C.iron, 4))
        }
        for (let k = 1; k < 5; k++) s.add(tube([...Array(7)].map((_, j): P3 => {
          const [a, b, c] = at4(k / 5, j / 6)
          return [a, b + 0.0006, c]
        }), 0.0006, C.gullGrey, 12, 4))
        g.add(at(s, x, 0.012, 0.044, turn))
      }
      sail(-0.078, 0.086, 0.094, 0.062, 0.118, 0.12, p.wall)
      sail(0.004, 0.092, 0.098, 0.078, 0.146, -0.04, p.wall)
      sail(0.084, 0.082, 0.094, 0.06, 0.122, -0.14, p.wall)
      // Dinner outside.
      for (const [x, z] of [[-0.098, 0.052], [-0.054, 0.066], [0.052, 0.066], [0.098, 0.05], [-0.082, 0.088], [0.08, 0.088]]) g.add(at(table(0, 0, C.white, p.roof), x, 0.012, z, 0.3, 0.85))
      return g.add(person(-0.03, 0.06, C.iron, 0.012), person(0.03, 0.084, C.berry, 0.012), person(-0.066, 0.07, C.white, 0.012), person(0.112, 0.068, C.signalYellow, 0.012), pot(-0.034, 0.1, C.white, 0.9, 0.012), pot(0.034, 0.1, C.white, 0.9, 0.012), at(hedge(0.07, 0.007, 0.012, 0, 0, 0), 0, 0.081, -0.046), feather(0.11, -0.12, -0.036, 0.01, 5), feather(0.095, 0.12, -0.04, 0.01, 8)) as Model
    },
  },
  {
    id: 'balneario', name: 'Seaside baths', from: 5, note: 'Domed pavilions, a pergola of white columns and striped cabins, after the Baños del Carmen.', paint: paint(C.white, C.teal, C.roofTerracotta),
    build: (p) => {
      const g = body({ w: 0.29, h: 0.2, d: 0.15, flat: false })
      g.add(rbox(0.29, 0.009, 0.2, C.stone, 0, 0.0045, 0.012, 0.002))
      for (let i = 0; i < 17; i++) for (let j = 0; j < 5; j++) g.add(bit(0.0156, 0.0012, 0.0156, (i + j) % 2 ? C.white : p.trim, (i - 8) * 0.0166, 0.0095, 0.03 + j * 0.0166))
      const Y = 0.009
      // Two long wings behind arcades, under real tiles.
      for (const s of [-1, 1]) {
        g.add(rbox(0.086, 0.062, 0.06, p.wall, s * 0.082, Y + 0.031, -0.044, 0.002), at(arcade(4, 0.0205, 0.056, p.wall, { back: C.tealDeep, columns: C.white, trim: p.trim, depth: 0.007 }), s * 0.081, Y, -0.006), bit(0.092, 0.0035, 0.022, p.wall, s * 0.081, Y + 0.058, -0.008), at(gable(0.086, 0.068, 0.022, 0, p.roof, C.roofTile, 0.006), s * 0.082, Y + 0.0615, -0.042))
        for (let k = 0; k < 4; k++) g.add(door(0.0105, 0.034, s * 0.081 + (k - 1.5) * 0.0205, -0.0135, k % 2 ? p.trim : C.coral, C.white))
        // A round pavilion at each end.
        const x = s * 0.128
        g.add(lathe([[0.024, 0], [0.024, 0.004]], C.white, x, Y, 0.012, 20), cupola(0.0205, p.trim, C.white, x, Y + 0.056, 0.012, { tall: 0.92, ribs: 8 }), lathe([[0.02, 0], [0.0245, 0.002], [0.0245, 0.006], [0.021, 0.008]], C.white, x, Y + 0.049, 0.012, 24))
        for (let k = 0; k < 8; k++) g.add(column(0.046, 0.0021, C.white, x + Math.cos((k / 8) * TAU) * 0.0195, Y + 0.004, 0.012 + Math.sin((k / 8) * TAU) * 0.0195, 7))
        g.add(statue(0.026, C.gullGrey, x, Y + 0.004, 0.012))
      }
      // The main hall: a great arch with a fan of glass, a clock, a dome with a lantern.
      g.add(rbox(0.076, 0.094, 0.078, p.wall, 0, Y + 0.047, -0.032, 0.002), at(pierced(0.078, 0.096, 0.008, p.wall, [{ x: 0, y: 0, w: 0.042, h: 0.074 }]), 0, Y, 0.01), bit(0.05, 0.08, 0.002, C.glass, 0, Y + 0.04, 0.005), trimmed({ x: 0, y: Y, w: 0.042, h: 0.074 }, 0.0036, p.trim, 0.0145))
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * Math.PI
        g.add(bar([Math.cos(a) * 0.006, Y + 0.053 + Math.sin(a) * 0.006, 0.0085], [Math.cos(a) * 0.0205, Y + 0.053 + Math.sin(a) * 0.0205, 0.0085], 0.0009, C.white, 5))
      }
      g.add(tube([...Array(9)].map((_, k): P3 => [Math.cos((k / 8) * Math.PI) * 0.0125, Y + 0.053 + Math.sin((k / 8) * Math.PI) * 0.0125, 0.0088]), 0.0009, C.white, 16, 5), bit(0.042, 0.0022, 0.003, C.white, 0, Y + 0.052, 0.0088), door(0.024, 0.046, 0, 0.0075, p.trim, C.white))
      for (const s of [-1, 1]) g.add(column(0.088, 0.0036, C.white, s * 0.0285, Y, 0.017), column(0.088, 0.0036, C.white, s * 0.0365, Y, 0.017), urn(0.013, p.trim, s * 0.034, Y + 0.106, 0.008), scroll(0.0068, p.trim, s * 0.025, Y + 0.113, 0.0125, s, 0.0012))
      g.add(at(cornice(0.078, 0.08, 0, C.white), 0, Y + 0.093, -0.03), at(pierced(0, 0, 0.008, p.wall, [], [[-0.026, 0], [0.026, 0], [0.02, 0.012], [0.012, 0.015], [0.009, 0.024], [0, 0.028], [-0.009, 0.024], [-0.012, 0.015], [-0.02, 0.012]]), 0, Y + 0.103, 0.008), disc(0.0078, 0.003, C.white, 0, Y + 0.117, 0.013), at(made(new THREE.TorusGeometry(0.0082, 0.0012, 5, 18), p.trim), 0, Y + 0.117, 0.0142), bit(0.0009, 0.0056, 0.001, C.iron, 0, Y + 0.1195, 0.0152), bit(0.0046, 0.0009, 0.001, C.iron, 0.002, Y + 0.117, 0.0152), cupola(0.029, p.trim, C.white, 0, Y + 0.103, -0.034, { tall: 0.95, drum: 0.018, wall: p.wall, ribs: 12 }))
      // The pergola by the water, and a row of striped cabins.
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) g.add(column(0.036, 0.0024, C.white, s * (0.044 + k * 0.026), Y, 0.044, 8), column(0.036, 0.0024, C.white, s * (0.044 + k * 0.026), Y, 0.07, 8))
        g.add(bit(0.086, 0.003, 0.004, C.white, s * 0.083, Y + 0.0375, 0.044), bit(0.086, 0.003, 0.004, C.white, s * 0.083, Y + 0.0375, 0.07))
        for (let k = 0; k < 12; k++) g.add(bit(0.0026, 0.003, 0.038, C.timber, s * (0.044 + k * 0.0072), Y + 0.0405, 0.057))
        const random = rand(s + 4)
        for (let k = 0; k < 26; k++) g.add(bead(0.0028 + random() * 0.002, [C.leaf, C.berry, C.weed, C.coral][k % 4], s * (0.044 + random() * 0.08), Y + 0.0425, 0.042 + random() * 0.03))
        for (const x of [0.057, 0.1]) g.add(at(table(0, 0, C.white, p.trim), s * x, Y, 0.057, 0, 0.8))
        for (let k = 0; k < 3; k++) {
          const x = s * (0.096 + k * 0.0175)
          for (let j = 0; j < 5; j++) g.add(bit(0.003, 0.026, 0.014, j % 2 ? C.white : [C.coral, p.trim, C.signalYellow][k], x + (j - 2) * 0.003, Y + 0.013, 0.094))
          g.add(lathe([[0.0115, 0], [0, 0.011]], [C.coral, p.trim, C.signalYellow][k], x, Y + 0.026, 0.094, 4), bead(0.0016, C.ochre, x, Y + 0.0375, 0.094))
        }
      }
      g.add(balustrade(0.056, -0.05, Y, 0.108, C.white, 0, 0.012), balustrade(0.056, 0.05, Y, 0.108, C.white, 0, 0.012), steps(0.036, 3, 0.003, 0.006, C.white, 0, 0, 0.11), flag(-0.034, Y + 0.12, -0.034, 0.05, 0.02, C.signalRed, C.signalYellow), flag(0.034, Y + 0.12, -0.034, 0.05, 0.02, C.white, C.green))
      return g.add(feather(0.12, -0.142, -0.03, 0, 4), feather(0.13, 0.144, -0.03, 0, 9), person(0.012, 0.06, C.signalYellow, Y), person(-0.02, 0.09, C.coral, Y), person(0.03, 0.094, p.trim, Y)) as Model
    },
  },
]

