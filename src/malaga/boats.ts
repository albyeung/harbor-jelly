import * as THREE from 'three/webgpu'
import { ball, bar, bulb, chip, cyl, hull, pane, prism, rbox } from '../kit'
import { C } from '../style'
import {
  TAU, balustrade, bead, bit, column, curve, flag, hoop, lanternOf, lathe, made, pierced, plate, rail, scroll, sheet, spin, tube, type P2, type P3,
} from './fine'
import { at, body, disc, farolillo, group, lamplight, person, ring, string, type Design, type Model, type Paint } from './parts'

// Boats lie bow to the right, afloat at y = 0.
const paint = (wall: string, trim: string, roof: string = C.antifoul): Paint => ({ wall, trim, roof })
const boat = (l: number, b: number, h: number, p: Paint): Model => body({ w: l, h, d: b, flat: true }, hull(l, b, h, 0.024, p.wall, p.roof), chip(l * 0.9, 0.004, b * 0.7, C.timber, -l * 0.02, h + 0.004, 0))
const mast = (x: number, h: number, y = 0.02, color: string = C.timber) => cyl(0.0026, 0.0042, h, color, x, y + h / 2, 0, 7)
const sail = (points: [number, number][], color: string, z = 0) => at(group(prism(points, 0.005, color, 0.001)), 0, 0, z)
const eye = (x: number, y: number, z: number) => group(disc(0.009, 0.003, C.white, x, y, z, 14), disc(0.0056, 0.004, C.signalBlue, x + 0.001, y, z + 0.001, 12), disc(0.0028, 0.005, C.iron, x + 0.001, y, z + 0.0015, 10))
const oars = (xs: number[], reach: number, y: number, color: string) => {
  const g = group()
  for (const x of xs) for (const side of [-1, 1]) g.add(bar([x, y + 0.008, side * 0.012], [x - 0.02, 0.004, side * reach], 0.0018, C.timber, 5), at(chip(0.014, 0.004, 0.018, color), x - 0.022, 0.005, side * (reach + 0.004)))
  return g
}

interface Hull { l: number; b: number; high: (u: number) => number; deep: number; full?: number; rake?: number; stern?: number; bands: [from: number, to: number, color: string][]; deck?: string; deckAt?: number }
// A real hull: rounded in section, fine at the bow, with its sheer and its planks in bands of colour.
const shell = (h: Hull): { g: Model; edge: (u: number, side: number, out?: number, v?: number) => P3 } => {
  const { l, b, high, deep, full = 0.55, rake = 0.03, stern = 0.62 } = h
  const wide = (u: number) => (u > 0.55 ? Math.max(0, Math.cos(((u - 0.55) / 0.45) * 1.5708)) ** 0.75 : stern + (1 - stern) * Math.sin((u / 0.55) * 1.5708))
  const edge = (u: number, side: number, out = 0, v = 1): P3 => {
    const section = Math.min(1, 0.12 + 0.88 * Math.sin(Math.min(1, v) * 1.5708) ** full)
    return [(u - 0.5) * l + (u > 0.55 ? ((u - 0.55) / 0.45) ** 2 * rake * v : -(((0.55 - u) / 0.55) ** 3) * rake * 0.6 * v), -deep + (high(u) + deep) * v, side * ((b / 2) * wide(u) * section + out)]
  }
  const g = group()
  for (const [from, to, color] of h.bands) for (const side of [-1, 1]) g.add(sheet((u, v) => edge(u, side, 0, from + (to - from) * v), 34, 4, color))
  g.add(sheet((u, v) => edge(0, u * 2 - 1, 0, v), 8, 8, h.bands[h.bands.length - 1][2]))
  g.add(sheet((u, v) => {
    const [x, y, z] = edge(u, 1, -0.0012, h.deckAt ?? 0.9)
    return [x, y, z * (v * 2 - 1)]
  }, 30, 2, h.deck ?? C.timber))
  for (const side of [-1, 1]) g.add(tube([...Array(16)].map((_, k) => edge(k / 15, side)), 0.0019, C.timber, 40, 5))
  return { g, edge }
}
// A sail full of wind, on its yard.
const squareSail = (x: number, y: number, w: number, h: number, color: string, belly = 0.016, stripe?: string): Model => {
  const g = group()
  const panels = stripe ? 7 : 1
  for (let k = 0; k < panels; k++) g.add(sheet((u, v) => {
    const s = (k + u) / panels
    return [x + Math.sin(s * Math.PI) * 0.004 + Math.sin(v * Math.PI) * belly * 0.4 * 0 + (s - 0.5) * w * (0.88 + 0.12 * v), y - h * v + Math.sin(s * Math.PI) * h * 0.09 * v, 0.006 + Math.sin(Math.min(1, v * 1.08) * 2.6) * belly * (0.55 + 0.45 * Math.sin(s * Math.PI))]
  }, stripe ? 3 : 12, 8, stripe && k % 2 ? stripe : color))
  g.add(bar([x - w * 0.48, y + 0.0018, 0.005], [x + w * 0.48, y + 0.0018, 0.005], 0.0017, C.timber, 6))
  for (let k = 0; k <= 6; k++) g.add(bead(0.0013, C.rope, x + (k / 6 - 0.5) * w * 0.88, y + 0.0004, 0.0066))
  return g
}

export const BOATS: Design[] = [
  {
    id: 'jabega', name: 'Jábega', from: 1, note: 'Málaga’s own fishing boat, with the painted eye on its bow.', paint: paint(C.white, C.signalBlue, C.signalRed),
    build: (p) => boat(0.27, 0.07, 0.03, p).add(chip(0.21, 0.007, 0.074, p.trim, -0.03, 0.022, 0), chip(0.21, 0.004, 0.075, C.signalYellow, -0.03, 0.014, 0), eye(0.088, 0.021, 0.031), eye(0.088, 0.021, -0.031), bar([0.128, 0.03, 0], [0.15, 0.068, 0], 0.0042, p.trim, 7), ball(0.006, C.signalRed, 0.151, 0.071, 0), oars([-0.08, -0.035, 0.01], 0.075, 0.034, p.trim), chip(0.034, 0.014, 0.034, C.orange, -0.108, 0.04, 0)) as Model,
  },
  { id: 'bote', name: 'Rowing boat', from: 1, note: 'Small, bright and always a bit crooked.', paint: paint(C.signalYellow, C.white, C.tealDeep), build: (p) => boat(0.17, 0.068, 0.024, p).add(chip(0.14, 0.004, 0.07, p.trim, -0.015, 0.02, 0), chip(0.014, 0.006, 0.056, p.trim, -0.03, 0.032, 0), chip(0.014, 0.006, 0.05, p.trim, 0.026, 0.032, 0), oars([0.004], 0.062, 0.028, p.trim), at(person(0, 0, C.signalBlue), -0.03, 0.034, 0)) as Model },
  { id: 'patin', name: 'Pedal boat', from: 1, note: 'Two floats, a slide and no hurry at all.', paint: paint(C.coral, C.signalYellow, C.white), build: (p) => {
    const g = body({ w: 0.15, h: 0.06, d: 0.09, flat: true })
    for (const z of [-0.034, 0.034]) g.add(rbox(0.16, 0.022, 0.024, p.wall, 0, 0.008, z, 0.01))
    const slide = chip(0.075, 0.005, 0.022, p.trim, -0.035, 0.052, 0)
    slide.rotation.z = 0.62
    return g.add(chip(0.11, 0.006, 0.07, p.roof, 0.004, 0.022, 0), slide, chip(0.004, 0.05, 0.004, C.steel, -0.004, 0.048, 0.01), chip(0.004, 0.05, 0.004, C.steel, -0.004, 0.048, -0.01), rbox(0.02, 0.02, 0.022, p.trim, 0.024, 0.034, 0.016, 0.005), rbox(0.02, 0.02, 0.022, p.trim, 0.024, 0.034, -0.016, 0.005), at(person(0, 0, C.teal), 0.026, 0.036, 0.016), at(person(0, 0, C.violet), 0.026, 0.036, -0.016)) as Model
  } },
  {
    id: 'pesquero', name: 'Fishing boat', from: 2, note: 'White wheelhouse, orange nets.', paint: paint(C.signalBlue, C.white, C.antifoul),
    build: (p) => boat(0.29, 0.1, 0.04, p).add(chip(0.24, 0.006, 0.104, p.trim, -0.025, 0.036, 0), rbox(0.07, 0.056, 0.066, p.trim, -0.05, 0.072, 0, 0.008), pane(0.074, 0.018, 0.07, -0.05, 0.082, 0), chip(0.084, 0.007, 0.078, p.wall, -0.05, 0.103, 0), mast(-0.02, 0.13, 0.04), mast(0.075, 0.09, 0.04), bar([-0.02, 0.15, 0], [0.11, 0.09, 0], 0.002, C.timber, 5), ball(0.013, C.orange, -0.115, 0.052, 0.015), ball(0.015, C.orange, -0.112, 0.053, -0.014), bulb(0.005, C.lampGreen, -0.02, 0.172, 0), chip(0.03, 0.02, 0.03, C.timber, 0.05, 0.055, 0), ring(0.009, 0.003, C.orange, -0.05, 0.07, 0.036)) as Model,
  },
  { id: 'snipe', name: 'Sailing dinghy', from: 2, note: 'One red sail, one very keen sailor.', paint: paint(C.white, C.signalRed, C.navy), build: (p) => boat(0.19, 0.062, 0.022, p).add(mast(0.02, 0.23, 0.02, C.steel), sail([[0.014, 0.05], [-0.082, 0.056], [0.014, 0.238]], p.trim), sail([[0.026, 0.042], [0.082, 0.036], [0.026, 0.2]], C.white), bar([0.018, 0.05, 0], [-0.084, 0.054, 0], 0.0024, C.steel, 5), disc(0.012, 0.007, C.white, -0.02, 0.11, 0), at(person(0, 0, C.signalYellow), -0.055, 0.024, 0.016)) as Model },
  { id: 'llaut', name: 'Picnic boat', from: 2, note: 'A striped canopy and lunch on board.', paint: paint(C.tealDeep, C.signalYellow, C.white), build: (p) => {
    const g = boat(0.23, 0.086, 0.03, p)
    g.add(chip(0.19, 0.005, 0.089, C.white, -0.018, 0.026, 0))
    for (const x of [-0.08, 0.035]) for (const z of [-0.032, 0.032]) g.add(cyl(0.002, 0.002, 0.06, C.white, x, 0.062, z, 6))
    for (let k = 0; k < 9; k++) g.add(chip(0.0145, 0.005, 0.084, k % 2 ? C.white : p.trim, -0.08 + k * 0.0145, 0.094, 0))
    return g.add(chip(0.05, 0.004, 0.022, C.white, -0.02, 0.05, 0), chip(0.004, 0.018, 0.004, C.timber, -0.02, 0.041, 0), at(person(0, 0, C.coral), -0.052, 0.034, 0.01), at(person(0, 0, C.signalBlue), 0.012, 0.034, -0.01), ball(0.004, C.orange, -0.02, 0.055, 0)) as Model
  } },
  { id: 'latina', name: 'Lateen sailboat', from: 3, note: 'The long slanting sail of the old Mediterranean.', paint: paint(C.timberDark, C.sand, C.antifoul), build: (p) => boat(0.27, 0.078, 0.03, p).add(chip(0.21, 0.005, 0.08, C.ochre, -0.024, 0.027, 0), mast(0.01, 0.19), bar([0.112, 0.062, 0], [-0.085, 0.29, 0], 0.0034, C.timber, 6), sail([[0.108, 0.064], [-0.082, 0.284], [-0.105, 0.058]], p.trim, 0.006), chip(0.004, 0.13, 0.008, C.signalRed, -0.045, 0.12, 0.006), rbox(0.034, 0.016, 0.03, C.timber, -0.03, 0.042, 0, 0.004), at(person(0, 0, C.white), -0.105, 0.034, 0)) as Model },
  {
    id: 'regata', name: 'Racing jábega', from: 3, note: 'Seven rowers and a drumbeat, for the summer league.', paint: paint(C.green, C.signalYellow, C.white),
    build: (p) => {
      const g = boat(0.32, 0.066, 0.028, p)
      g.add(chip(0.25, 0.006, 0.07, p.trim, -0.034, 0.02, 0), eye(0.112, 0.02, 0.029), eye(0.112, 0.02, -0.029), bar([0.152, 0.03, 0], [0.176, 0.076, 0], 0.0042, p.trim, 7), oars([-0.1, -0.066, -0.032, 0.002, 0.036, 0.07], 0.082, 0.032, p.trim))
      for (let k = 0; k < 6; k++) g.add(at(person(0, 0, k % 2 ? p.trim : C.white), -0.1 + k * 0.034, 0.028, 0))
      return g.add(at(person(0, 0, C.signalRed), -0.138, 0.032, 0)) as Model
    },
  },
  { id: 'cristal', name: 'Glass-bottom boat', from: 3, note: 'For looking at the fish, and being looked at by them.', paint: paint(C.signalYellow, C.signalBlue, C.teal), build: (p) => {
    const g = boat(0.23, 0.1, 0.03, p)
    g.add(rbox(0.13, 0.045, 0.07, C.glass, -0.02, 0.056, 0, 0.01), chip(0.15, 0.008, 0.084, C.white, -0.02, 0.083, 0))
    for (let k = 0; k < 5; k++) g.add(chip(0.004, 0.046, 0.074, C.white, -0.082 + k * 0.031, 0.056, 0))
    for (const x of [-0.06, 0.0, 0.06]) g.add(disc(0.009, 0.004, C.white, x, 0.014, 0.05), disc(0.0065, 0.006, p.roof, x, 0.014, 0.05))
    const fish = prism([[-0.03, 0], [-0.008, 0.013], [0.014, 0.003], [0.03, 0.013], [0.03, -0.01], [0.014, -0.001], [-0.008, -0.011]], 0.012, C.orange, 0.003)
    return g.add(at(fish, -0.02, 0.103, 0), chip(0.05, 0.006, 0.09, p.trim, 0.07, 0.034, 0)) as Model
  } },
  {
    id: 'golondrina', name: 'Harbour ferry', from: 4, note: 'The little two-deck boat that tours the port.', paint: paint(C.white, C.signalRed, C.navy),
    build: (p) => {
      const g = boat(0.33, 0.11, 0.036, p)
      g.add(chip(0.28, 0.006, 0.114, p.trim, -0.022, 0.03, 0), rbox(0.21, 0.042, 0.08, C.white, -0.03, 0.062, 0, 0.006), chip(0.23, 0.006, 0.096, p.trim, -0.03, 0.086, 0), rbox(0.05, 0.036, 0.06, C.white, 0.05, 0.107, 0, 0.006), pane(0.053, 0.014, 0.064, 0.05, 0.112, 0), chip(0.06, 0.006, 0.07, p.trim, 0.05, 0.127, 0))
      for (let k = 0; k < 7; k++) g.add(pane(0.02, 0.02, 0.084, -0.12 + k * 0.029, 0.066, 0, k % 2 > 0))
      for (let k = 0; k < 5; k++) g.add(at(person(0, 0, [C.teal, C.ochre, C.berry, C.green, C.violet][k]), -0.115 + k * 0.027, 0.089, k % 2 ? 0.02 : -0.018))
      for (const z of [-0.046, 0.046]) g.add(chip(0.15, 0.003, 0.003, C.white, -0.07, 0.112, z))
      return g.add(string([-0.135, 0.13, 0], [0.026, 0.14, 0], 7, [C.lampWarm], 0.0035, 0.01), cyl(0.002, 0.002, 0.05, C.white, -0.135, 0.11, 0, 5)) as Model
    },
  },
  { id: 'catamaran', name: 'Catamaran', from: 4, note: 'Two hulls, a net to lie on, and music at sunset.', paint: paint(C.white, C.violet, C.steel), build: (p) => {
    const g = body({ w: 0.27, h: 0.03, d: 0.14, flat: true })
    for (const z of [-0.05, 0.05]) g.add(at(hull(0.27, 0.036, 0.03, 0.018, p.wall, p.roof), 0, 0, z))
    return g.add(rbox(0.13, 0.012, 0.1, p.wall, -0.045, 0.034, 0, 0.005), chip(0.06, 0.003, 0.08, C.rope, 0.055, 0.03, 0), rbox(0.08, 0.026, 0.07, p.wall, -0.04, 0.052, 0, 0.01), chip(0.084, 0.01, 0.074, C.glass, -0.038, 0.054, 0), mast(0.004, 0.27, 0.04, C.steel), sail([[-0.002, 0.08], [-0.115, 0.086], [-0.002, 0.305]], p.trim), sail([[0.01, 0.06], [0.115, 0.046], [0.01, 0.25]], C.white), at(person(0, 0, C.coral), 0.05, 0.032, 0.018), at(person(0, 0, C.teal), 0.07, 0.032, -0.02)) as Model
  } },
  {
    id: 'yate', name: 'Motor yacht', from: 4, note: 'Three decks, a pool, a helipad and somewhere to keep the smaller boat.', paint: paint(C.navy, C.white, C.signalRed),
    build: (p) => {
      const g = body({ w: 0.34, h: 0.05, d: 0.1, flat: true })
      const high = (u: number) => 0.027 + Math.max(0, u - 0.3) ** 1.6 * 0.024
      const { g: h, edge } = shell({ l: 0.32, b: 0.088, high, deep: 0.014, rake: 0.03, stern: 0.84, full: 0.42, bands: [[0, 0.3, p.roof], [0.3, 0.36, C.white], [0.36, 0.94, p.wall], [0.94, 1, C.white]], deck: C.ochre, deckAt: 0.96 })
      g.add(h)
      // A long dark window and a row of portholes in the side; the swimming step and a tender behind.
      for (const s of [-1, 1]) {
        for (let k = 0; k < 9; k++) {
          const [x, y, z] = edge(0.3 + k * 0.045, s, 0.0006, 0.72)
          g.add(at(pane(0.0085, 0.0042, 0.0016, 0, 0, 0, k % 2 === 0), x, y, z))
        }
        for (let k = 0; k < 6; k++) {
          const [x, y, z] = edge(0.08 + k * 0.034, s, 0.0006, 0.7)
          g.add(disc(0.0019, 0.0016, C.white, x, y, z, 12), at(pane(0.0022, 0.0022, 0.002, 0, 0, 0), x, y, z + s * 0.0004))
        }
      }
      g.add(rbox(0.022, 0.0036, 0.062, C.ochre, -0.166, 0.0035, 0, 0.0014), rbox(0.022, 0.003, 0.064, C.white, -0.166, 0.0008, 0, 0.0012))
      // A deck of the house: walls of glass between a white floor and a white roof that flies out aft on two struts.
      const storey = (x0: number, x1: number, wide: number, y: number, tall: number, over: number, late: boolean): void => {
        const line = (grow: number, back: number): P2[] => curve([[x0 - back, -wide / 2 - grow], [x0 - back, wide / 2 + grow], [(x0 + x1) / 2, wide / 2 + grow], [x1 - 0.022 + grow, wide * 0.36 + grow], [x1 + grow, 0], [x1 - 0.022 + grow, -wide * 0.36 - grow], [(x0 + x1) / 2, -wide / 2 - grow]], 44)
        g.add(plate(line(-0.0012, 0), tall, C.glass, y), plate(line(0, 0), tall * 0.26, p.trim, y), plate(line(0.003, over), 0.0042, p.trim, y + tall))
        for (const s of [-1, 1]) {
          for (let k = 0; k < Math.round((x1 - x0) / 0.016) - 1; k++) g.add(at(pane(0.0112, tall * 0.5, 0.0014, 0, 0, 0, late), x0 + 0.009 + k * 0.016, y + tall * 0.58, s * (wide / 2 - 0.0003)))
          g.add(bar([x0 - over + 0.004, y, s * (wide / 2 - 0.002)], [x0 - over + 0.012, y + tall, s * (wide / 2 - 0.002)], 0.0013, p.trim, 6))
          for (let k = 0; k < 4; k++) g.add(bulb(0.0011, C.lampWarm, x0 - over + 0.006 + k * 0.007, y + tall - 0.0008, s * wide * 0.3, 1.6))
        }
      }
      const D1 = 0.0295
      storey(-0.086, 0.082, 0.07, D1, 0.0165, 0.034, false)
      const D2 = D1 + 0.0207
      storey(-0.07, 0.05, 0.058, D2, 0.0145, 0.034, true)
      const D3 = D2 + 0.0187
      storey(-0.034, 0.016, 0.042, D3, 0.012, 0.018, false)
      const D4 = D3 + 0.0162
      const deckRail = (y: number, from: number, to: number, wide: number) => g.add(rail(curve([[from, -wide / 2], [from, wide / 2], [(from + to) / 2, wide / 2], [to, wide * 0.34], [to + 0.01, 0], [to, -wide * 0.34], [(from + to) / 2, -wide / 2]], 40), y, 0.0072, C.steel, true, 1, 0.0005, 1))
      deckRail(D2, -0.118, 0.078, 0.074)
      deckRail(D3, -0.102, 0.046, 0.062)
      // Forward: the helipad, with its ring and letter, and a rail round the bow.
      const PAD = 0.0385
      g.add(at(made(new THREE.CylinderGeometry(0.0245, 0.0245, 0.0028, 32), C.slate), 0.108, PAD, 0), hoop(0.0195, 0.0009, C.signalYellow, 0.108, PAD + 0.0016, 0, true, 32), bit(0.0026, 0.0008, 0.0165, C.white, 0.1025, PAD + 0.0018, 0), bit(0.0026, 0.0008, 0.0165, C.white, 0.1135, PAD + 0.0018, 0), bit(0.009, 0.0008, 0.0026, C.white, 0.108, PAD + 0.0018, 0))
      for (let k = 0; k < 8; k++) g.add(bulb(0.0009, C.lampGreen, 0.108 + Math.cos((k / 8) * TAU) * 0.0232, PAD + 0.0022, Math.sin((k / 8) * TAU) * 0.0232, 1.8))
      for (const s of [-1, 1]) g.add(tube([...Array(9)].map((_, k): P3 => { const [x, y, z] = edge(0.7 + k * 0.036, s, -0.001); return [x, y + 0.008, z] }), 0.0006, C.steel, 24, 4), ...[...Array(7)].map((_, k) => { const [x, y, z] = edge(0.71 + k * 0.045, s, -0.001); return bar([x, y, z], [x, y + 0.008, z], 0.0005, C.steel, 4) }))
      // Aft: a pool let into the deck, sunbeds, a table laid for eight, and the tender on its cradle.
      g.add(rbox(0.03, 0.003, 0.034, C.white, -0.132, D1 + 0.001, 0, 0.0012), rbox(0.025, 0.002, 0.029, C.waterBody, -0.132, D1 + 0.0024, 0, 0.0008))
      for (const z of [-0.026, 0.026]) for (const x of [-0.142, -0.128]) g.add(bit(0.0105, 0.0022, 0.0056, C.white, x, D1 + 0.0018, z), at(spin(bit(0.0045, 0.0018, 0.0056, p.trim === C.white ? C.signalBlue : p.trim), 0, 0, -0.7), x + 0.0062, D1 + 0.0036, z))
      g.add(rbox(0.018, 0.0016, 0.01, C.timber, -0.088, D2 + 0.0065, 0, 0.0005), bar([-0.088, D2, 0], [-0.088, D2 + 0.006, 0], 0.0012, C.steel, 6))
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.add(bit(0.003, 0.0042, 0.003, C.cream, -0.0945 + k * 0.0044, D2 + 0.002, s * 0.0085))
      g.add(at(plate(curve([[-0.012, 0], [-0.0085, 0.0045], [0.006, 0.0042], [0.013, 0], [0.006, -0.0042], [-0.0085, -0.0045]], 20), 0.0044, C.signalRed), -0.062, D3 + 0.001, 0.011), bit(0.012, 0.0014, 0.0052, C.white, -0.062, D3 + 0.0056, 0.011))
      // On top: a mast raked back, with radar bars, two white domes and a flag aft.
      g.add(at(spin(rbox(0.012, 0.026, 0.0085, p.trim, 0, 0.012, 0, 0.002), 0, 0, 0.42), -0.012, D4, 0), bit(0.004, 0.0016, 0.03, p.trim, -0.02, D4 + 0.019, 0), bit(0.0024, 0.0016, 0.019, C.steel, -0.013, D4 + 0.0145, 0), ball(0.0046, C.white, -0.02, D4 + 0.0225, 0.0115), ball(0.0046, C.white, -0.02, D4 + 0.0225, -0.0115), bar([-0.022, D4 + 0.02, 0], [-0.026, D4 + 0.04, 0], 0.0007, C.steel, 5), bulb(0.0013, C.lampWhite, -0.026, D4 + 0.041, 0, 2))
      g.add(bulb(0.0013, C.lampRed, 0.044, D2 + 0.0115, -0.0225, 2), bulb(0.0013, C.lampGreen, 0.044, D2 + 0.0115, 0.0225, 2), flag(-0.156, D1, 0, 0.026, 0.017, C.signalRed, C.signalYellow))
      return g.add(at(person(0, 0, C.coral), -0.112, D1, 0.012, 0, 0.7), at(person(0, 0, C.white), -0.106, D1, -0.008, 0, 0.7), at(person(0, 0, C.navy), -0.05, D3, -0.012, 0, 0.7), at(person(0, 0, C.signalYellow), 0.074, D1 + 0.006, 0.02, 0, 0.7)) as Model
    },
  },
  {
    id: 'goleta', name: 'Tall ship', from: 5, note: 'Three masts, fourteen sails, gunports, a gilded stern and a golden lady at the bow.', paint: paint(C.timberDark, C.cream, C.antifoul),
    build: (p) => {
      const g = body({ w: 0.36, h: 0.05, d: 0.09, flat: true })
      const high = (u: number) => 0.036 + (u - 0.45) ** 2 * 0.1 + (u < 0.24 ? 0.012 : 0)
      const { g: h, edge } = shell({ l: 0.33, b: 0.082, high, deep: 0.02, rake: 0.036, stern: 0.7, bands: [[0, 0.42, p.roof], [0.42, 0.62, p.wall], [0.62, 0.76, C.ochre], [0.76, 1, p.wall]], deckAt: 0.93 })
      g.add(h)
      for (const side of [-1, 1]) {
        for (let k = 0; k < 11; k++) {
          const [x, y, z] = edge(0.14 + k * 0.066, side, 0.0008, 0.69)
          g.add(at(bit(0.0072, 0.0068, 0.0022, C.maroon), x, y, z), at(spin(bit(0.0072, 0.0062, 0.0014, C.signalRed), side * -0.9), x, y + 0.005, z + side * 0.0026), bar([x, y, z], [x, y, z + side * 0.0042], 0.0014, C.iron, 6))
        }
        for (const v of [0.62, 0.76]) g.add(tube([...Array(14)].map((_, k) => edge(0.02 + k * 0.074, side, 0.0006, v)), 0.0013, C.white, 40, 5))
        for (let k = 0; k < 24; k++) {
          const [x, y, z] = edge(0.02 + k * 0.038, side)
          g.add(bit(0.0013, 0.0085, 0.0013, C.cream, x, y + 0.004, z))
        }
        g.add(tube([...Array(14)].map((_, k): P3 => { const [x, y, z] = edge(0.02 + k * 0.0672, side); return [x, y + 0.0085, z] }), 0.0011, C.timber, 40, 5))
      }
      // The stern: a gallery of lit windows between gilded pilasters, and three lanterns.
      const back = -0.176
      g.add(rbox(0.05, 0.016, 0.056, C.timber, -0.142, 0.062, 0, 0.002), bit(0.056, 0.0024, 0.062, C.ochre, -0.142, 0.0712, 0), balustrade(0.05, -0.142, 0.0724, 0.0275, C.cream, 0, 0.009), balustrade(0.05, -0.142, 0.0724, -0.0275, C.cream, 0, 0.009))
      for (let k = 0; k < 5; k++) for (const side of [-1, 1]) g.add(lamplight(0.0066, 0.0085, 0.0016, C.lampWarm, -0.158 + k * 0.0095, 0.062, side * 0.0285, 0.9), bit(0.0014, 0.0115, 0.003, C.ochre, -0.1628 + k * 0.0095, 0.062, side * 0.0286))
      for (let k = 0; k < 4; k++) g.add(lamplight(0.0016, 0.0085, 0.0085, C.lampWarm, back + 0.0085, 0.062, (k - 1.5) * 0.0125, 0.9))
      for (const z of [-0.02, 0, 0.02]) g.add(bar([-0.166, 0.071, z], [-0.17, 0.085, z], 0.0012, C.ochre, 5), at(lanternOf(0.0125, C.ochre, C.ochre, (x, y, w) => bulb(0.0028, C.lampWarm, x, y, w, 1.6), 6), -0.17, 0.084, z))
      g.add(bar([-0.158, 0.072, 0.0], [-0.176, 0.112, 0], 0.0011, C.timber, 5), at(sheet((u, v) => [-u * 0.036, 0.112 - v * 0.02 - u * 0.004, Math.sin(u * 7) * 0.003 * u], 10, 2, C.signalRed), -0.174, 0, 0), at(sheet((u, v) => [-u * 0.036, 0.107 - v * 0.0095 - u * 0.004, 0.0006 + Math.sin(u * 7) * 0.003 * u], 10, 1, C.signalYellow), -0.174, 0, 0.0002))
      // Bowsprit, with the figurehead under it.
      const nose: P3 = [0.27, 0.098, 0]
      g.add(bar([0.142, 0.06, 0], nose, 0.0027, C.timber, 7), at(spin(group(lathe([[0, 0], [0.0036, 0.001], [0.0028, 0.008], [0.0044, 0.0135], [0.0015, 0.0165], [0, 0.0165]], C.ochre, 0, 0, 0, 8), bead(0.0032, C.ochre, 0, 0.0192, 0)), 0, 0, -0.75), 0.199, 0.043, 0))
      for (const s of [-1, 1]) g.add(scroll(0.0068, C.ochre, 0.187, 0.05, s * 0.004, 1, 0.0013))
      const masts: [x: number, top: number, sails: [y: number, w: number, h: number][]][] = [
        [-0.105, 0.24, [[0.156, 0.066, 0.05], [0.205, 0.05, 0.043], [0.235, 0.034, 0.026]]],
        [-0.012, 0.31, [[0.156, 0.1, 0.066], [0.222, 0.08, 0.058], [0.268, 0.058, 0.04], [0.3, 0.038, 0.027]]],
        [0.084, 0.285, [[0.15, 0.088, 0.06], [0.21, 0.07, 0.054], [0.252, 0.05, 0.037], [0.279, 0.034, 0.023]]],
      ]
      masts.forEach(([x, top, sails], m) => {
        g.add(lathe([[0.0038, 0], [0.003, (top - 0.04) * 0.5], [0.0014, top - 0.036]], C.timber, x, 0.036, 0, 8), lathe([[0.0055, 0], [0.0078, 0.003], [0.0078, 0.005], [0, 0.005]], C.timberDark, x, 0.158, 0, 10), at(sheet((u, v) => [-u * 0.026, (0.5 - v) * 0.0085 * (1 - u * 0.8), Math.sin(u * 8) * 0.002], 9, 1, [C.signalBlue, C.signalRed, C.white][m]), x, top - 0.001, 0))
        for (const [y, w, tall] of sails) g.add(squareSail(x, y, w, tall, p.trim, w * 0.19))
        // Shrouds with their rope ladders.
        for (const s of [-1, 1]) {
          const u = (x + 0.165) / 0.33
          const feet = [-0.05, 0, 0.05].map((d) => edge(u - 0.04 + d, s, 0.001))
          const head: P3 = [x, 0.156, s * 0.003]
          for (const foot of feet) g.add(bar(foot, head, 0.0006, C.iron, 4))
          for (let k = 1; k < 9; k++) {
            const t = k / 9.6
            g.add(bar([0, 1, 2].map((i) => feet[0][i] + (head[i] - feet[0][i]) * t) as P3, [0, 1, 2].map((i) => feet[2][i] + (head[i] - feet[2][i]) * t) as P3, 0.0004, C.rope, 3))
          }
        }
      })
      // Jibs, the spanker, stays with lights along them.
      for (const [t, k] of [[1, 0], [0.74, 1], [0.5, 2]]) g.add(sheet((u, v) => {
        const [ax, ay] = [0.142 + (nose[0] - 0.142) * t, 0.062 + (nose[1] - 0.062) * t]
        const [bx, by] = [0.09, 0.262 - k * 0.052]
        const foot: P2 = [0.108 + k * 0.004, 0.082 + k * 0.004]
        const a = [ax + (bx - ax) * u, ay + (by - ay) * u]
        return [a[0] + (foot[0] + (bx - foot[0]) * u - a[0]) * v, a[1] + (foot[1] + (by - foot[1]) * u - a[1]) * v, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.014]
      }, 10, 6, p.trim))
      g.add(sheet((u, v) => [-0.109 - u * (0.056 - v * 0.02), 0.082 + v * 0.07 + u * v * 0.016, -Math.sin(u * 3) * Math.sin(v * 3) * 0.009 - 0.004], 8, 6, p.trim), bar([-0.107, 0.081, -0.004], [-0.172, 0.083, -0.004], 0.0014, C.timber, 5), string(nose, [0.084, 0.285, 0], 9, [C.lampWarm], 0.002, 0), string([0.084, 0.285, 0], [-0.012, 0.31, 0], 5, [C.lampWarm], 0.002, 0.006), string([-0.012, 0.31, 0], [-0.105, 0.24, 0], 5, [C.lampWarm], 0.002, 0.006), string([-0.105, 0.24, 0], [-0.168, 0.086, 0], 8, [C.lampWarm], 0.002, 0))
      // On deck: a boat, hatches, the wheel, sailors.
      g.add(at(plate(curve([[-0.016, 0], [-0.006, 0.0062], [0.008, 0.006], [0.017, 0], [0.008, -0.006], [-0.006, -0.0062]], 22), 0.006, C.white), 0.036, 0.044, 0), bit(0.018, 0.004, 0.014, C.timberDark, -0.055, 0.042, 0), hoop(0.0055, 0.0009, C.ochre, -0.112, 0.0815, 0.0), at(person(0, 0, C.navy), -0.128, 0.072, 0.008, 0, 0.62), at(person(0, 0, C.white), 0.062, 0.04, 0.016, 0, 0.62), at(person(0, 0, C.white), -0.05, 0.04, 0.018, 0, 0.62), tube([[0.17, 0.052, 0.014], [0.172, 0.036, 0.015]], 0.0009, C.iron, 2, 4), tube([[0.166, 0.038, 0.0155], [0.169, 0.034, 0.0155], [0.172, 0.033, 0.0155], [0.175, 0.034, 0.0155], [0.178, 0.038, 0.0155]], 0.001, C.iron, 8, 5))
      return g
    },
  },
  {
    id: 'fenicio', name: 'Phoenician ship', from: 5, note: 'A horse at the bow, shields along the rail, two banks of oars: how the founders arrived 2,800 years ago.', paint: paint(C.maroon, C.violet, C.ochre),
    build: (p) => {
      const g = body({ w: 0.32, h: 0.04, d: 0.09, flat: true })
      const high = (u: number) => 0.028 + Math.max(0, u - 0.72) ** 2 * 0.36 + Math.max(0, 0.26 - u) ** 2 * 0.56
      const { g: h, edge } = shell({ l: 0.27, b: 0.08, high, deep: 0.018, rake: 0.02, stern: 0.3, bands: [[0, 0.44, p.roof], [0.44, 0.7, p.wall], [0.7, 0.82, C.white], [0.82, 1, p.wall]], deckAt: 0.9 })
      g.add(h)
      // The horse: an arched neck with a mane, ears, a bridle.
      const neck: P3[] = [[0.13, 0.03, 0], [0.15, 0.052, 0], [0.156, 0.078, 0], [0.166, 0.096, 0], [0.176, 0.098, 0]]
      const curveOf = new THREE.CatmullRomCurve3(neck.map((v) => new THREE.Vector3(...v)))
      g.add(sheet((u, v) => {
        const c = curveOf.getPoint(u)
        const t = curveOf.getTangent(u)
        const r = 0.0125 - u * 0.0055
        const a = v * TAU
        return [c.x - t.y * Math.cos(a) * r * 1.25, c.y + t.x * Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.72]
      }, 14, 12, p.roof), at(spin(lathe([[0, -0.001], [0.0074, 0.002], [0.0062, 0.012], [0.0046, 0.02], [0.0052, 0.025], [0, 0.028]], p.roof, 0, 0, 0, 12), 0, 0, -2.05), 0.169, 0.1, 0))
      for (const s of [-1, 1]) g.add(at(spin(lathe([[0.0026, 0], [0, 0.0105]], p.roof, 0, 0, 0, 6), s * 0.25, 0, 0.25), 0.167, 0.105, s * 0.004), bead(0.0017, C.iron, 0.18, 0.0985, s * 0.006), tube([[0.187, 0.096, s * 0.0062], [0.176, 0.092, s * 0.007], [0.166, 0.09, s * 0.0066]], 0.0008, C.signalRed, 8, 4), bead(0.0012, C.iron, 0.1935, 0.0895, s * 0.003))
      for (let k = 0; k < 11; k++) {
        const c = curveOf.getPoint(0.08 + k * 0.083)
        const t = curveOf.getTangent(0.08 + k * 0.083)
        g.add(at(spin(bit(0.0095, 0.0062, 0.0038, k % 2 ? p.trim : C.ochre), 0, 0, Math.atan2(t.x, -t.y)), c.x - t.y * 0.0165, c.y + t.x * 0.0165, 0))
      }
      // The stern curls over like a wave, above a tent for the captain.
      const tail: P3[] = [[-0.128, 0.034, 0], [-0.15, 0.056, 0], [-0.16, 0.09, 0], [-0.148, 0.114, 0], [-0.13, 0.116, 0], [-0.126, 0.104, 0], [-0.134, 0.099, 0]]
      g.add(tube(tail, 0.0044, p.wall, 40, 7), tube(tail.map(([x, y]): P3 => [x - 0.0012, y + 0.0014, 0.0036]), 0.0011, C.ochre, 40, 5), tube(tail.map(([x, y]): P3 => [x - 0.0012, y + 0.0014, -0.0036]), 0.0011, C.ochre, 40, 5))
      for (let k = 0; k < 4; k++) g.add(tube([[-0.15 - k * 0.003, 0.058 + k * 0.012, 0], [-0.164 - k * 0.002, 0.066 + k * 0.012, 0], [-0.168, 0.076 + k * 0.011, 0]], 0.0018, C.ochre, 8, 5))
      g.add(sheet((u, v) => [-0.132 + u * 0.048, 0.072 + Math.sin(v * Math.PI) * 0.013, (v - 0.5) * 0.05], 1, 12, p.trim))
      for (let k = 0; k < 4; k++) g.add(sheet((u, v) => [-0.129 + k * 0.0125 + u * 0.005, 0.0727 + Math.sin(v * Math.PI) * 0.013, (v - 0.5) * 0.0506], 1, 12, C.ochre))
      for (const x of [-0.13, -0.086]) for (const s of [-1, 1]) g.add(bar([x, 0.034, s * 0.023], [x, 0.073, s * 0.0245], 0.0014, C.timber, 5), bead(0.0024, C.ochre, x, 0.0745, s * 0.025))
      // Shields, eyes and oars.
      for (const s of [-1, 1]) {
        for (let k = 0; k < 11; k++) {
          const [x, y, z] = edge(0.25 + k * 0.05, s, 0.0026)
          g.add(at(group(disc(0.0068, 0.0024, k % 2 ? C.ochre : C.signalRed, 0, 0, 0, 16), disc(0.0046, 0.0032, k % 2 ? p.trim : C.white, 0, 0, 0, 14), bead(0.0017, C.ochre, 0, 0, s * 0.0018)), x, y + 0.001, z))
          const [ox, oy, oz] = edge(0.24 + k * 0.05, s, 0, 0.8)
          g.add(bar([ox, oy, oz], [ox - 0.013, -0.004, oz + s * 0.036], 0.0011, C.timber, 5), at(spin(bit(0.0056, 0.0014, 0.014, k % 2 ? C.ochre : C.timber), s * 0.75), ox - 0.0145, -0.006, oz + s * 0.0415))
          if (k % 2 === 0) g.add(bead(0.0036, C.clay, x, y + 0.0085, z - s * 0.009), bead(0.0029, C.timberDark, x, y + 0.0105, z - s * 0.0095))
        }
        const [ex, ey, ez] = edge(0.9, s, 0.0014, 0.76)
        const eye = group(disc(0.0076, 0.0016, C.white, 0, 0, 0, 18), disc(0.0048, 0.0024, C.signalBlue, 0.0006, 0, 0, 14), disc(0.0024, 0.0032, C.iron, 0.0006, 0, 0, 10), tube([[-0.0105, -0.001, 0], [-0.004, 0.0085, s * 0.0008], [0.006, 0.0078, s * 0.0008], [0.0115, 0.002, 0]], 0.0011, C.iron, 12, 5))
        g.add(at(spin(eye, 0, s * 0.52, 0), ex, ey, ez), bar([-0.108, 0.05, s * 0.026], [-0.142, -0.008, s * 0.042], 0.0016, C.timber, 6), at(spin(bit(0.0095, 0.024, 0.0014, C.timber), 0, 0, -0.5), -0.139, 0.0, s * 0.0415))
      }
      // Sail, striped and full, with a winged sun; amphorae and cedar in the hold.
      g.add(lathe([[0.0036, 0], [0.0018, 0.176]], C.timber, 0, 0.024, 0, 8), squareSail(0, 0.178, 0.15, 0.108, C.white, 0.026, p.trim), at(group(disc(0.0115, 0.0024, p.roof, 0, 0, 0, 22), disc(0.0078, 0.0034, C.signalRed, 0, 0, 0, 18), ...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => sheet((u, v) => [s * (0.011 + u * (0.03 - k * 0.006)), 0.004 - k * 0.0048 + v * 0.0038 + u * 0.004, 0.001 - u * 0.007], 5, 1, p.roof)))), 0.003, 0.126, 0.036), bead(0.003, C.ochre, 0, 0.202, 0), bar([0, 0.198, 0], [0.156, 0.08, 0], 0.0006, C.iron, 4), bar([0, 0.198, 0], [-0.152, 0.11, 0], 0.0006, C.iron, 4))
      for (const s of [-1, 1]) g.add(bar([s * 0.066, 0.18, 0.005], [-0.1, 0.05, 0.026 * s], 0.0005, C.rope, 4))
      for (let k = 0; k < 6; k++) g.add(lathe([[0, 0], [0.0032, 0.003], [0.0046, 0.0095], [0.002, 0.014], [0.0016, 0.0175], [0.0026, 0.0185]], k % 2 ? C.roofTerracotta : C.clay, 0.022 + (k % 3) * 0.0095, 0.028, (k > 2 ? 1 : -1) * 0.007, 8))
      for (let k = 0; k < 3; k++) g.add(bar([-0.062, 0.031 + (k === 2 ? 0.005 : 0), (k === 2 ? 0 : k * 2 - 1) * 0.0034], [-0.018, 0.031 + (k === 2 ? 0.005 : 0), (k === 2 ? 0 : k * 2 - 1) * 0.0034], 0.0032, C.brick, 7))
      return g.add(at(person(0, 0, p.trim), -0.104, 0.036, 0, 0, 0.72), at(person(0, 0, C.white), 0.084, 0.034, 0, 0, 0.66)) as Model
    },
  },
  {
    id: 'verbena', name: 'Party boat', from: 5, note: 'Two decks of lanterns, a band on the bow, a bar, a chequered dance floor and a mirror ball.', paint: paint(C.violet, C.coral, C.signalYellow),
    build: (p) => {
      const g = body({ w: 0.32, h: 0.05, d: 0.12, flat: true })
      const { g: h, edge } = shell({ l: 0.29, b: 0.12, high: (u) => 0.026 + Math.max(0, u - 0.6) ** 2 * 0.09, deep: 0.014, rake: 0.016, stern: 0.9, full: 0.4, bands: [[0, 0.42, C.navy], [0.42, 0.62, p.wall], [0.62, 0.78, p.trim], [0.78, 1, p.wall]], deckAt: 0.97 })
      g.add(h)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 9; k++) {
          const [x, y, z] = edge(0.08 + k * 0.088, s, 0.001, 0.5)
          g.add(disc(0.0046, 0.002, C.ochre, x, y + 0.001, z), disc(0.0032, 0.003, C.lampWarm, x, y + 0.001, z))
        }
        g.add(tube([...Array(30)].map((_, k): P3 => { const [x, y, z] = edge(0.02 + k * 0.0325, s, 0.0014, 0.9); return [x, y - Math.abs(Math.sin(k * 1.05)) * 0.0066, z] }), 0.0011, C.white, 90, 4))
      }
      const D1 = 0.027
      // A floor of black and white squares; the bar aft, with bottles; the band forward.
      for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) g.add(bit(0.0118, 0.0014, 0.0118, (i + j) % 2 ? C.white : C.iron, -0.054 + i * 0.012, D1 + 0.001, (j - 3) * 0.012))
      g.add(rbox(0.012, 0.015, 0.06, p.trim, -0.084, D1 + 0.0075, 0, 0.002), bit(0.016, 0.0018, 0.064, C.white, -0.084, D1 + 0.0158, 0), rbox(0.01, 0.044, 0.074, C.timberDark, -0.118, D1 + 0.022, 0, 0.001))
      for (let r = 0; r < 3; r++) {
        g.add(lamplight(0.0014, 0.0014, 0.064, C.lampAmber, -0.1122, D1 + 0.0125 + r * 0.011, 0, 1.2))
        for (let k = 0; k < 12; k++) g.add(lathe([[0.0014, 0], [0.0014, 0.0046], [0.0005, 0.0066], [0.0005, 0.0084]], [C.green, C.signalRed, C.white, C.orange, C.signalBlue][(k + r * 2) % 5], -0.11, D1 + 0.0135 + r * 0.011, (k - 5.5) * 0.0054, 5))
      }
      for (let k = 0; k < 4; k++) g.add(lathe([[0.0024, 0], [0.0007, 0.001], [0.0007, 0.009], [0.0034, 0.0095], [0.0034, 0.011], [0, 0.011]], C.signalRed, -0.0715, D1, (k - 1.5) * 0.015, 8))
      const stage = 0.088
      g.add(plate(curve([[0.068, -0.044], [0.068, 0.044], [0.09, 0.038], [0.116, 0.018], [0.124, 0], [0.116, -0.018], [0.09, -0.038]], 40), 0.006, C.timber, D1), lathe([[0.0066, 0], [0.0066, 0.0085], [0, 0.0085]], C.signalRed, stage + 0.02, D1 + 0.007, 0, 14), lathe([[0.004, 0], [0.004, 0.006], [0, 0.006]], C.white, stage + 0.013, D1 + 0.011, -0.0095, 12), lathe([[0.004, 0], [0.004, 0.006], [0, 0.006]], C.white, stage + 0.013, D1 + 0.011, 0.0095, 12), lathe([[0.0048, 0], [0, 0.0006]], C.ochre, stage + 0.022, D1 + 0.02, 0.0115, 12), lathe([[0.0048, 0], [0, 0.0006]], C.ochre, stage + 0.022, D1 + 0.02, -0.0115, 12))
      for (const s of [-1, 1]) g.add(rbox(0.0125, 0.027, 0.0125, C.iron, 0.066, D1 + 0.0195, s * 0.041, 0.001), disc(0.0042, 0.0014, C.slate, 0.066, D1 + 0.014, s * 0.0476), disc(0.0028, 0.0014, C.slate, 0.066, D1 + 0.025, s * 0.0476))
      const man = (x: number, z: number, color: string, y: number) => at(person(0, 0, color), x, y, z, 0, 0.72)
      g.add(man(stage + 0.031, 0, C.white, D1 + 0.007), man(stage, -0.018, C.signalYellow, D1 + 0.006), man(stage - 0.004, 0.018, C.berry, D1 + 0.006), at(spin(group(disc(0.0042, 0.0022, C.orange, 0, 0, 0, 12), disc(0.0033, 0.0022, C.orange, 0, 0.0052, 0, 12), bit(0.0012, 0.015, 0.0012, C.timberDark, 0, 0.0135, 0)), 0, 0.3, 1.1), stage - 0.004, D1 + 0.018, 0.0265), bar([stage - 0.012, D1 + 0.006, 0], [stage - 0.012, D1 + 0.026, 0], 0.0007, C.steel, 4), bead(0.0018, C.iron, stage - 0.012, D1 + 0.027, 0), man(stage - 0.018, 0, C.signalRed, D1 + 0.006))
      // Turned posts and arches carry the top deck.
      const D2 = 0.078
      for (const s of [-1, 1]) {
        for (let k = 0; k < 6; k++) g.add(column(D2 - D1, 0.0021, C.white, -0.122 + k * 0.0365, D1, s * 0.05, 8))
        for (let k = 0; k < 5; k++) g.add(at(pierced(0.0365, 0.014, 0.002, p.trim, [{ x: 0, y: -0.006, w: 0.031, h: 0.0165 }]), -0.1038 + k * 0.0365, D2 - 0.0145, s * 0.05), farolillo(-0.1038 + k * 0.0365, D2 - 0.0125, s * 0.0525, [C.signalRed, p.roof, C.green, C.white, C.signalBlue][k], 0.0062))
      }
      const top = curve([[-0.132, -0.054], [-0.132, 0.054], [0.03, 0.054], [0.06, 0.04], [0.068, 0], [0.06, -0.04], [0.03, -0.054]], 52)
      g.add(plate(top, 0.0044, C.white, D2 - 0.001), plate(top.map(([x, z]): P2 => [x * 0.985, z * 0.97]), 0.0012, C.timber, D2 + 0.0032, 0), rail(top, D2 + 0.0034, 0.012, C.white, true, 1, 0.0008, 2))
      for (let k = 0; k < 40; k++) if (k % 2) g.add(bulb(0.0014, C.lampWarm, top[k][0] * 1.012, D2 + 0.0005, top[k][1] * 1.02, 1.5))
      g.add(at(made(new THREE.IcosahedronGeometry(0.0088, 1), C.gullGrey), 0.0, D2 - 0.016, 0), bar([0, D2 - 0.008, 0], [0, D2, 0], 0.0005, C.iron, 4))
      for (let k = 0; k < 16; k++) g.add(bead(0.0011, [C.white, C.lampAmber, C.jellyGlow][k % 3], Math.cos(k * 2.4) * 0.0088 * Math.sqrt(1 - ((k - 8) / 8.5) ** 2), D2 - 0.016 + ((k - 8) / 8.5) * 0.0088, Math.sin(k * 2.4) * 0.0088 * Math.sqrt(1 - ((k - 8) / 8.5) ** 2)))
      // Upstairs: a scalloped awning on hoops, tables, a wheelhouse with a heart of bulbs.
      const D3 = D2 + 0.004
      for (let k = 0; k < 8; k++) g.add(sheet((u, v) => [-0.124 + ((k + u) / 8) * 0.112, D3 + 0.034 + Math.sin(v * Math.PI) * 0.013, (v - 0.5) * 0.1], 1, 12, k % 2 ? C.white : p.trim))
      for (const s of [-1, 1]) for (let k = 0; k < 16; k++) g.add(at(spin(disc(0.0036, 0.001, k % 4 < 2 ? p.trim : C.white, 0, 0, 0, 10), 0, 0, 0), -0.1205 + k * 0.007, D3 + 0.0335, s * 0.0502))
      for (const x of [-0.122, -0.068, -0.014]) for (const s of [-1, 1]) g.add(bar([x, D3, s * 0.047], [x, D3 + 0.034, s * 0.049], 0.0011, C.white, 5))
      for (const [x, z] of [[-0.1, 0.022], [-0.064, -0.02], [-0.034, 0.024]]) g.add(lathe([[0.004, 0], [0.0008, 0.001], [0.0008, 0.0125], [0.0082, 0.013], [0.0082, 0.0145], [0, 0.0145]], C.white, x, D3, z, 12), bead(0.0016, C.lampAmber, x, D3 + 0.0162, z), man(x - 0.012, z, [C.teal, C.coral, C.green][Math.round(-x * 30) % 3], D3), man(x + 0.012, z, [C.orange, C.violet, C.signalBlue][Math.round(-x * 30) % 3], D3))
      g.add(rbox(0.03, 0.024, 0.036, C.white, 0.024, D3 + 0.012, 0, 0.003), bit(0.031, 0.0095, 0.03, C.glass, 0.0244, D3 + 0.015, 0), bit(0.027, 0.0095, 0.037, C.glass, 0.024, D3 + 0.015, 0), rbox(0.038, 0.003, 0.044, p.roof, 0.024, D3 + 0.0255, 0, 0.001), lathe([[0.0044, 0], [0.0044, 0.018], [0.0052, 0.018], [0.0052, 0.021], [0, 0.021]], p.trim, 0.014, D3 + 0.026, 0, 12))
      for (let k = 0; k < 20; k++) {
        const t = (k / 20) * TAU
        g.add(bulb(0.0015, C.lampRed, 0.031 + 16 * Math.sin(t) ** 3 * 0.0007, D3 + 0.0445 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.0007, 0.004, 1.6))
      }
      // Dancers, and strings of lights from mast to mast.
      for (const [k, [x, z]] of [[-0.046, 0.026], [-0.032, 0.022], [-0.012, -0.014], [0.004, -0.008], [0.026, 0.028], [0.04, 0.022], [-0.03, -0.026], [0.03, -0.024]].entries()) g.add(man(x, z, [C.signalRed, C.white, C.teal, C.signalYellow, C.berry, C.green, C.orange, C.violet][k], D1 + 0.001))
      g.add(man(-0.1, 0.008, C.white, D1), bar([-0.128, D2, 0], [-0.134, D2 + 0.072, 0], 0.0014, C.white, 5), string([-0.134, D2 + 0.072, 0], [0.02, D3 + 0.05, 0], 11, [C.lampWarm], 0.0021, 0.008), string([0.03, D3 + 0.03, 0.004], [0.142, 0.042, 0], 9, [C.lampWarm, C.lampAmber], 0.0021, 0.004), flag(0.136, 0.036, 0, 0.034, 0.018, C.signalRed, C.signalYellow))
      return g
    },
  },
]
