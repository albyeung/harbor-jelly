import * as THREE from 'three/webgpu'
import { ball, bar, bulb, chip, cone, cyl, glow, rand, rbox } from '../kit'
import { C } from '../style'
import {
  TAU, bead, bit, crown, curve, figure, hoop, lanternOf, lathe, made, plate, raceme, scroll, sheet, spin, star, tile, tube, type P2, type P3,
} from './fine'
import {
  at, awning, azulejos, body, dome, farolillo, group, lamplight, palm, parasol, person, pot, ring, string, type Design, type Model, type Paint,
} from './parts'

// Lamps: `wall` is the metal, `trim` the light. One post each; `span` hangs something from post to post.
const lamp = (wall: string, trim: string = C.lampWarm, roof: string = C.ochre): Paint => ({ wall, trim, roof })
const post = (...parts: Parameters<typeof group>) => body({ w: 0.05, h: 0.2, d: 0.05, flat: true }, ...parts)
const lantern = (p: Paint, x: number, y: number, z = 0, s = 1): Model => at(group(
  lamplight(0.017, 0.022, 0.017, p.trim, 0, 0, 0), chip(0.022, 0.003, 0.022, p.wall, 0, -0.0125, 0), cone(0.018, 0.012, p.wall, 0, 0.018, 0, 4).rotateY(Math.PI / 4), ball(0.0028, p.roof, 0, 0.026, 0),
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => chip(0.002, 0.024, 0.002, p.wall, a * 0.0095, 0, b * 0.0095)),
), x, y, z, 0, s)

// The grand ones, all in the old manner.
const grandPost = (...parts: Parameters<typeof group>) => body({ w: 0.06, h: 0.24, d: 0.05, flat: true }, ...parts)
const flame = (p: Paint, r: number) => (x: number, y: number, z: number): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), glow(p.trim, 1.4))
  m.position.set(x, y, z)
  m.scale.y = 1.35
  return m
}
const plinth = (p: Paint, stone: string): Model => group(
  lathe([[0.0195, 0], [0.0195, 0.005], [0.0165, 0.007]], stone, 0, 0, 0, 8), lathe([[0.0145, 0.007], [0.0135, 0.026], [0.0155, 0.0285], [0.0155, 0.031], [0.0095, 0.034]], p.wall, 0, 0, 0, 8),
  ...[0, 1, 2, 3].flatMap((k) => {
    const a = (k * Math.PI) / 2
    return [at(group(hoop(0.0056, 0.0009, p.roof, 0, 0, 0, false, 14), bead(0.0022, p.roof)), Math.sin(a) * 0.0135, 0.017, Math.cos(a) * 0.0135, a), at(scroll(0.0042, p.roof, 0, 0, 0, 1, 0.0008), Math.sin(a + 0.785) * 0.0145, 0.0305, Math.cos(a + 0.785) * 0.0145, a)]
  }),
)
const shaft = (p: Paint, from: number, to: number, r: number): Model => {
  const g = group(lathe([[r * 1.9, from], [r * 2.1, from + 0.003], [r * 1.3, from + 0.0065], [r * 1.5, from + 0.012], [r, from + 0.017], [r * 0.82, to - 0.012], [r * 1.5, to - 0.008], [r * 1.1, to - 0.005], [r * 1.7, to]], p.wall, 0, 0, 0, 12))
  for (let k = 0; k < 8; k++) g.add(bar([Math.cos(k * 0.785) * r, from + 0.018, Math.sin(k * 0.785) * r], [Math.cos(k * 0.785) * r * 0.86, to - 0.014, Math.sin(k * 0.785) * r * 0.86], r * 0.2, p.wall, 4))
  // Leaves round the foot of it, and a gilded ring halfway.
  for (let k = 0; k < 8; k++) g.add(sheet((u, v) => {
    const a = (k / 8) * TAU + (v - 0.5) * 0.7 * (1 - u * 0.7)
    const s = r * (1.25 + Math.sin(u * 2.6) * 0.75)
    return [Math.cos(a) * s, from + 0.013 + u * 0.018, Math.sin(a) * s]
  }, 5, 2, k % 2 ? p.roof : p.wall))
  return g.add(lathe([[r, 0], [r * 1.7, 0.002], [r * 1.7, 0.004], [r, 0.006]], p.roof, 0, (from + to) / 2 + 0.01, 0, 12)) as Model
}

export const LAMPS: Design[] = [
  { id: 'hierro', name: 'Plain iron', from: 1, note: 'A simple post. The whole city gets light.', paint: lamp(C.iron), build: (p) => post(cyl(0.004, 0.006, 0.16, p.wall, 0, 0.08, 0, 8), bar([0, 0.155, 0], [0.026, 0.166, 0], 0.003, p.wall, 6), cone(0.014, 0.012, p.wall, 0.028, 0.163, 0, 12), bulb(0.0085, p.trim, 0.028, 0.154, 0)) },
  { id: 'marinero', name: 'Fishing lanterns', from: 1, note: 'Boat lamps on driftwood poles.', paint: lamp(C.timber, C.lampAmber, C.signalBlue), build: (p) => post(bar([0, 0, 0], [0.004, 0.17, 0], 0.0055, p.wall, 7), bar([0.004, 0.158, 0], [0.034, 0.164, 0], 0.003, p.wall, 6), cyl(0.0008, 0.0008, 0.014, C.iron, 0.032, 0.156, 0, 4), cyl(0.008, 0.01, 0.004, p.roof, 0.032, 0.146, 0, 10), bulb(0.0085, p.trim, 0.032, 0.137, 0), cyl(0.01, 0.01, 0.004, p.roof, 0.032, 0.127, 0, 10), ring(0.007, 0.0022, C.rope, 0.0, 0.1, 0.004)) },
  { id: 'verbenas', name: 'Bulb strings', from: 1, note: 'Bare bulbs swinging from pole to pole.', paint: lamp(C.white, C.lampWarm), build: (p) => post(cyl(0.0035, 0.005, 0.18, p.wall, 0, 0.09, 0, 8), ball(0.006, p.roof, 0, 0.184, 0)), span: (p, a, b) => string([a[0], a[1] + 0.176, a[2]], [b[0], b[1] + 0.176, b[2]], 11, [p.trim], 0.0055, 0.035) },
  { id: 'fernandina', name: 'Fernandina', from: 2, note: 'The classic Spanish iron lamp with a square lantern.', paint: lamp(C.moss), build: (p) => post(cyl(0.013, 0.016, 0.02, p.wall, 0, 0.01, 0, 8), cyl(0.007, 0.011, 0.016, p.wall, 0, 0.028, 0, 8), cyl(0.0042, 0.0058, 0.12, p.wall, 0, 0.09, 0, 8), ball(0.0075, p.roof, 0, 0.05, 0), chip(0.034, 0.003, 0.003, p.wall, 0, 0.136, 0), cyl(0.007, 0.004, 0.008, p.wall, 0, 0.152, 0, 8), lantern(p, 0, 0.17, 0, 1.15)) },
  { id: 'doble', name: 'Twin lanterns', from: 2, note: 'Two lanterns on curled arms, as on the Alameda.', paint: lamp(C.iron), build: (p) => {
    const g = post(cyl(0.012, 0.015, 0.024, p.wall, 0, 0.012, 0, 8), cyl(0.0042, 0.006, 0.16, p.wall, 0, 0.1, 0, 8), ball(0.006, p.roof, 0, 0.182, 0))
    for (const side of [-1, 1]) g.add(bar([0, 0.14, 0], [side * 0.02, 0.128, 0], 0.0024, p.wall, 6), bar([side * 0.02, 0.128, 0], [side * 0.034, 0.142, 0], 0.0024, p.wall, 6), ring(0.007, 0.0014, p.wall, side * 0.012, 0.15, 0), lantern(p, side * 0.034, 0.157, 0, 0.92))
    return g
  } },
  { id: 'azulejo', name: 'Tiled lamps', from: 2, note: 'Painted tile bases, for a street that feels like a patio.', paint: lamp(C.signalBlue, C.lampWarm), build: (p) => post(rbox(0.036, 0.044, 0.036, C.white, 0, 0.022, 0, 0.003), azulejos(0.034, 0.038, 0, 0.022, 0.017, p.wall), at(azulejos(0.034, 0.038, 0, 0.022, 0.017, p.wall), 0, 0, 0, Math.PI / 2), chip(0.04, 0.005, 0.04, C.roofTerracotta, 0, 0.046, 0), cyl(0.004, 0.005, 0.1, p.wall, 0, 0.098, 0, 8), lantern(p, 0, 0.162, 0, 1.1)) },
  { id: 'nazari', name: 'Moorish glass', from: 3, note: 'Star lamps of red, amber and green glass.', paint: lamp(C.ochre, C.lampRed), build: (p) => {
    const g = post(cyl(0.004, 0.006, 0.18, p.wall, 0, 0.09, 0, 8), bar([-0.03, 0.176, 0], [0.03, 0.176, 0], 0.0026, p.wall, 6), dome(0.006, p.wall, 0, 0.182, 0))
    for (const [x, c, y] of [[-0.028, p.trim, 0.148], [0.028, C.lampAmber, 0.142]] as const) g.add(cyl(0.0008, 0.0008, 0.03, p.wall, x, y + 0.018, 0, 4), bulb(0.0095, c, x, y, 0, 1.4), cone(0.0085, 0.01, p.wall, x, y + 0.012, 0, 8), cone(0.0065, 0.009, p.wall, x, y - 0.011, 0, 8).rotateX(Math.PI), ring(0.0098, 0.0012, p.wall, x, y, 0, true))
    return g
  } },
  { id: 'globos', name: 'Triple globes', from: 3, note: 'Three milk-glass globes on a green stem.', paint: lamp(C.green, C.lampWhite), build: (p) => {
    const g = post(cyl(0.011, 0.015, 0.03, p.wall, 0, 0.015, 0, 10), cyl(0.004, 0.006, 0.15, p.wall, 0, 0.1, 0, 8), bulb(0.0125, p.trim, 0, 0.19, 0, 1.1))
    for (const side of [-1, 1]) g.add(bar([0, 0.13, 0], [side * 0.026, 0.142, 0], 0.0024, p.wall, 6), cyl(0.006, 0.003, 0.006, p.wall, side * 0.026, 0.146, 0, 8), bulb(0.0105, p.trim, side * 0.026, 0.157, 0, 1.1))
    return g
  } },
  { id: 'macetas', name: 'Flower lamps', from: 3, note: 'Geraniums hanging under every light.', paint: lamp(C.iron, C.lampWarm, C.signalRed), build: (p) => {
    const g = post(cyl(0.0042, 0.0062, 0.16, p.wall, 0, 0.08, 0, 8), lantern({ ...p, roof: C.ochre }, 0, 0.176, 0, 1.05))
    for (const side of [-1, 1]) {
      g.add(bar([0, 0.126, 0], [side * 0.028, 0.132, 0], 0.002, p.wall, 5), ball(0.012, C.leaf, side * 0.028, 0.116, 0), cyl(0.0008, 0.0008, 0.014, p.wall, side * 0.028, 0.126, 0, 4))
      for (let k = 0; k < 7; k++) g.add(ball(0.0045, k % 3 ? p.roof : C.coral, side * 0.028 + Math.cos(k * 0.9) * 0.011, 0.114 - (k % 3) * 0.004, Math.sin(k * 0.9) * 0.011))
    }
    return g
  } },
  { id: 'modernista', name: 'Art nouveau stems', from: 4, note: 'Iron that grows like a plant, with a drooping flower of light.', paint: lamp(C.tealDeep, C.lampAmber), build: (p) => {
    const g = post(cyl(0.008, 0.014, 0.02, p.wall, 0, 0.01, 0, 10))
    const curve: [number, number, number][] = [[0, 0.01, 0], [-0.006, 0.07, 0], [0.002, 0.135, 0], [0.018, 0.176, 0], [0.038, 0.184, 0], [0.05, 0.17, 0]]
    for (let k = 0; k < 5; k++) g.add(bar(curve[k], curve[k + 1], 0.0046 - k * 0.0005, p.wall, 7), ball(0.0044 - k * 0.0005, p.wall, ...curve[k + 1]))
    for (const [x, y, a] of [[-0.014, 0.075, 0.7], [0.012, 0.11, -0.7]] as const) {
      const leaf = ball(0.011, p.wall, x, y, 0)
      leaf.scale.set(0.4, 1.3, 0.25)
      leaf.rotation.z = a
      g.add(leaf)
    }
    g.add(bulb(0.0085, p.trim, 0.05, 0.156, 0, 1.4))
    for (let k = 0; k < 6; k++) g.add(cone(0.0055, 0.017, p.roof, 0.05 + Math.cos(k * 1.047) * 0.007, 0.163, Math.sin(k * 1.047) * 0.007, 6))
    return g
  } },
  { id: 'feria', name: 'Fair lanterns', from: 4, note: 'Paper lanterns over the street, as in the August fair.', paint: lamp(C.white, C.signalRed, C.green), build: (p) => {
    const g = post(cyl(0.006, 0.006, 0.19, p.wall, 0, 0.095, 0, 10), ball(0.008, p.trim, 0, 0.194, 0))
    for (let k = 0; k < 7; k++) g.add(cyl(0.0064, 0.0064, 0.009, k % 2 ? p.roof : p.trim, 0, 0.016 + k * 0.026, 0, 10))
    return g
  }, span: (p, a, b) => {
    const g = group()
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6
      const x = a[0] + (b[0] - a[0]) * t
      const y = a[1] + 0.185 - Math.sin(t * Math.PI) * 0.03
      g.add(farolillo(x, y - 0.016, a[2] + (b[2] - a[2]) * t, [p.trim, C.white, p.roof][k % 3], 0.0125))
    }
    for (let k = 0; k < 8; k++) g.add(bar([a[0] + (b[0] - a[0]) * (k / 8), a[1] + 0.185 - Math.sin((k / 8) * Math.PI) * 0.03, a[2]], [a[0] + (b[0] - a[0]) * ((k + 1) / 8), a[1] + 0.185 - Math.sin(((k + 1) / 8) * Math.PI) * 0.03, b[2]], 0.0012, C.iron, 4))
    return g
  } },
  { id: 'mastil', name: 'Ship masts', from: 4, note: 'White masts with rigging lights and little flags.', paint: lamp(C.white, C.lampWhite, C.signalBlue), build: (p) => post(cyl(0.003, 0.0058, 0.23, p.wall, 0, 0.115, 0, 8), bar([-0.034, 0.165, 0], [0.034, 0.165, 0], 0.0022, p.wall, 6), bar([-0.034, 0.165, 0], [0, 0.222, 0], 0.0008, C.iron, 4), bar([0.034, 0.165, 0], [0, 0.222, 0], 0.0008, C.iron, 4), bulb(0.006, p.trim, -0.034, 0.157, 0), bulb(0.006, p.trim, 0.034, 0.157, 0), bulb(0.005, C.lampRed, 0, 0.234, 0), chip(0.02, 0.012, 0.0016, p.roof, 0.011, 0.21, 0), chip(0.02, 0.012, 0.0016, C.signalYellow, 0.011, 0.196, 0), cyl(0.012, 0.014, 0.012, p.roof, 0, 0.006, 0, 12)) },
  {
    id: 'candelabro', name: 'Alameda candelabra', from: 5, note: 'Five lanterns on scrolled iron arms, with gilded leaves. The grandest lamps of the old paseo.', paint: lamp(C.iron, C.lampWarm, C.ochre),
    build: (p) => {
      const g = grandPost(plinth(p, C.stone), shaft(p, 0.033, 0.142, 0.0042))
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + (k % 2 ? 0 : 0)
        const long = k % 2 ? 0.018 : 0.039
        const arm = group(tube([[0.003, 0.132, 0], [long * 0.34, 0.122, 0], [long * 0.8, 0.125, 0], [long, 0.142, 0]], 0.0018, p.wall, 18, 6), lathe([[0.001, 0], [0.0048, 0.003], [0.0036, 0.005]], p.roof, long, 0.1405, 0, 8), at(lanternOf(0.034, p.wall, p.roof, flame(p, 0.0052), 6), long, 0.145, 0))
        if (k % 2 === 0) arm.add(scroll(0.0082, p.wall, long * 0.44, 0.1365, 0, 1, 0.0012), scroll(0.0052, p.roof, long * 0.72, 0.1345, 0, -1, 0.0009), scroll(0.006, p.wall, long * 0.3, 0.1145, 0, -1, 0.0011), bead(0.002, p.roof, long * 0.62, 0.121, 0), tube([[long * 0.98, 0.139, 0], [long * 1.14, 0.134, 0], [long * 1.12, 0.128, 0]], 0.0011, p.roof, 8, 5))
        g.add(at(arm, 0, 0, 0, a))
      }
      return g.add(lathe([[0.007, 0.142], [0.0045, 0.147], [0.0032, 0.152], [0.0032, 0.168], [0.0062, 0.172], [0.003, 0.175]], p.wall, 0, 0, 0, 10), at(lanternOf(0.044, p.wall, p.roof, flame(p, 0.0068), 6), 0, 0.174, 0), lathe([[0.0018, 0], [0.0034, 0.003], [0, 0.0095]], p.roof, 0, 0.218, 0, 8)) as Model
    },
  },
  {
    id: 'farolon', name: 'Cathedral lanterns', from: 5, note: 'One great lantern, hung from a crook of wrought iron with flowers worked into it.', paint: lamp(C.moss, C.lampAmber, C.ochre),
    build: (p) => {
      const g = grandPost(at(group(rbox(0.032, 0.03, 0.032, C.stone, 0, 0.019, 0, 0.002), bit(0.038, 0.005, 0.038, C.rock, 0, 0.0025, 0), bit(0.036, 0.004, 0.036, C.rock, 0, 0.036, 0), azulejos(0.024, 0.021, 0, 0.019, 0.016, C.signalBlue), at(azulejos(0.024, 0.021, 0, 0.019, 0.016, C.signalBlue), 0, 0, 0, Math.PI / 2)), -0.012, 0, 0))
      const x0 = -0.012
      g.add(at(shaft(p, 0.038, 0.168, 0.0038), x0, 0, 0))
      // The crook, doubled, with scrolls filling the bend.
      g.add(tube([[x0, 0.164, 0], [x0 + 0.001, 0.2, 0], [x0 + 0.014, 0.224, 0], [x0 + 0.036, 0.226, 0], [x0 + 0.05, 0.212, 0], [x0 + 0.044, 0.2, 0], [x0 + 0.036, 0.205, 0]], 0.0022, p.wall, 40, 7), tube([[x0, 0.176, 0], [x0 + 0.01, 0.196, 0], [x0 + 0.026, 0.212, 0], [x0 + 0.038, 0.2235, 0]], 0.0013, p.wall, 20, 5))
      g.add(scroll(0.0088, p.wall, x0 + 0.0105, 0.206, 0, 1, 0.0013, 1.8), scroll(0.0066, p.roof, x0 + 0.0125, 0.186, 0, -1, 0.001), scroll(0.0072, p.wall, x0 - 0.009, 0.182, 0, -1, 0.0012), scroll(0.005, p.roof, x0 - 0.007, 0.198, 0, 1, 0.0009), scroll(0.0056, p.wall, x0 + 0.03, 0.2155, 0, 1, 0.001))
      for (const [x, y] of [[x0 + 0.002, 0.216], [x0 + 0.025, 0.2275], [x0 + 0.0505, 0.2135], [x0 - 0.0085, 0.171]]) {
        g.add(bead(0.0022, p.roof, x, y, 0.002))
        for (let k = 0; k < 6; k++) g.add(bead(0.0017, C.coral, x + Math.cos(k * 1.047) * 0.0031, y + Math.sin(k * 1.047) * 0.0031, 0.0014))
      }
      for (let k = 0; k < 7; k++) g.add(at(spin(sheet((u, v) => [u * 0.0095, (v - 0.5) * 0.0052 * Math.sin(u * 3.1), 0], 5, 2, C.weed), 0, 0, 0.5 + (k % 2) * 1.9), x0 + 0.002 + k * 0.0062, 0.206 + Math.sin(k * 0.55) * 0.0215, 0.0012))
      // Chain, and the lantern itself with a gallery of little gables.
      for (let k = 0; k < 3; k++) g.add(at(hoop(0.0021, 0.0006, p.wall, 0, 0, 0, false, 10), x0 + 0.043, 0.1975 - k * 0.0034, 0, k % 2 ? Math.PI / 2 : 0))
      const big = at(lanternOf(0.058, p.wall, p.roof, flame(p, 0.0088), 8), x0 + 0.043, 0.13, 0)
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * TAU
        big.add(at(figure([[-0.0066, 0], [0.0066, 0], [0, 0.0085]], 0.0012, p.roof), Math.sin(a) * 0.0195, 0.0385, Math.cos(a) * 0.0195, a), at(hoop(0.0034, 0.0006, p.wall, 0, 0, 0, false, 12), Math.sin(a) * 0.0162, 0.02, Math.cos(a) * 0.0162, a))
      }
      return g.add(big, lathe([[0.0024, 0], [0.0042, 0.003], [0.0012, 0.009], [0, 0.012]], p.roof, x0 + 0.043, 0.131, 0, 8).rotateX(Math.PI), lathe([[0.0042, 0], [0.0024, 0.004], [0, 0.014]], p.roof, x0 - 0.001, 0.2, 0, 8)) as Model
    },
  },
  {
    id: 'columnas', name: 'Marble light columns', from: 5, note: 'Fluted marble with a bronze crown of six lanterns, as if for a royal visit every night.', paint: lamp(C.white, C.lampWarm, C.ochre),
    build: (p) => {
      const metal: Paint = { ...p, wall: C.tealDeep }
      const g = grandPost(rbox(0.04, 0.006, 0.04, C.stone, 0, 0.003, 0, 0.001), rbox(0.034, 0.03, 0.034, p.wall, 0, 0.021, 0, 0.002), bit(0.038, 0.004, 0.038, p.wall, 0, 0.037, 0))
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2
        g.add(at(group(bit(0.025, 0.021, 0.001, C.cream), hoop(0.0062, 0.0011, p.roof, 0, 0.0006, 0.001, false, 16), figure([[-0.0028, -0.0032], [0.0028, -0.0032], [0.0032, 0.001], [0, 0.0044], [-0.0032, 0.001]], 0.0012, p.roof, 0.0004), tube([[-0.0105, 0.004, 0.001], [-0.0085, -0.004, 0.001], [-0.004, -0.0078, 0.001]], 0.0009, p.roof, 8, 5), tube([[0.0105, 0.004, 0.001], [0.0085, -0.004, 0.001], [0.004, -0.0078, 0.001]], 0.0009, p.roof, 8, 5)), Math.sin(a) * 0.0172, 0.021, Math.cos(a) * 0.0172, a))
      }
      // A fluted shaft, with a garland wound round it and a leafy capital.
      const flutes: P3[][] = [...Array(14)].map((_, k) => [[Math.cos((k / 14) * TAU) * 0.0086, 0.048, Math.sin((k / 14) * TAU) * 0.0086], [Math.cos((k / 14) * TAU) * 0.0072, 0.138, Math.sin((k / 14) * TAU) * 0.0072]])
      g.add(lathe([[0.0125, 0.039], [0.0128, 0.042], [0.0098, 0.0445], [0.0112, 0.047], [0.0082, 0.049], [0.0068, 0.139]], p.wall, 0, 0, 0, 14), ...flutes.map((line) => tube(line, 0.0013, p.wall, 1, 5)))
      const wind = [...Array(40)].map((_, k): P3 => [Math.cos(k * 0.34) * 0.0096, 0.054 + k * 0.0019, Math.sin(k * 0.34) * 0.0096])
      g.add(tube(wind, 0.0012, C.tealDeep, 100, 5), ...wind.filter((_, k) => k % 2 === 0).map(([x, y, z], k) => bead(0.0019, k % 3 ? C.tealDeep : p.roof, x * 1.12, y, z * 1.12)))
      g.add(lathe([[0.0075, 0.138], [0.0095, 0.14], [0.0085, 0.143], [0.0095, 0.15], [0.0145, 0.156]], p.roof, 0, 0, 0, 14), bit(0.03, 0.004, 0.03, p.wall, 0, 0.158, 0, Math.PI / 4))
      for (let k = 0; k < 8; k++) g.add(sheet((u, v) => {
        const a = (k / 8) * TAU + (v - 0.5) * 0.7
        const s = 0.0092 + u * u * 0.0085
        return [Math.cos(a) * s, 0.142 + u * 0.0135 - u ** 4 * 0.003, Math.sin(a) * s]
      }, 6, 2, k % 2 ? p.roof : C.tealDeep))
      // The crown of lanterns.
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + Math.PI / 6
        g.add(at(group(tube([[0.004, 0.163, 0], [0.013, 0.158, 0], [0.024, 0.162, 0], [0.0265, 0.172, 0]], 0.0016, metal.wall, 14, 6), scroll(0.0052, p.roof, 0.013, 0.1665, 0, 1, 0.0009), at(lanternOf(0.028, metal.wall, p.roof, flame(p, 0.0044), 6), 0.0265, 0.172, 0)), 0, 0, 0, a))
      }
      return g.add(lathe([[0.006, 0.16], [0.0036, 0.166], [0.0036, 0.188], [0.007, 0.192], [0.003, 0.195]], metal.wall, 0, 0, 0, 10), at(lanternOf(0.042, metal.wall, p.roof, flame(p, 0.0064), 8), 0, 0.194, 0), lathe([[0.0016, 0], [0.003, 0.003], [0, 0.009]], p.roof, 0, 0.236, 0, 8)) as Model
    },
  },
]

// Promenade: one stretch of it, LONG by DEEP, laid end to end. `wall` and `trim` pave it.
export const LONG = 0.56
export const DEEP = 0.128
const way = (wall: string, trim: string, roof: string = C.timber): Paint => ({ wall, trim, roof })
const ground = (color: string) => body({ w: LONG, h: 0.005, d: DEEP, flat: true }, rbox(LONG, 0.005, DEEP, color, 0, 0.0025, 0, 0.001))
const Y = 0.005
const bench = (x: number, z: number, color: string) => at(group(chip(0.056, 0.004, 0.017, color, 0, 0.015, 0), chip(0.056, 0.014, 0.004, color, 0, 0.026, -0.009), chip(0.004, 0.015, 0.015, C.iron, -0.022, 0.0075, 0), chip(0.004, 0.015, 0.015, C.iron, 0.022, 0.0075, 0)), x, Y, z)
const checks = (g: Model, s: number, color: string, on: (i: number, j: number) => boolean) => {
  const cols = Math.round(LONG / s)
  const rows = Math.floor(DEEP / s)
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (on(i, j)) g.add(chip(s * 0.96, 0.002, s * 0.96, color, ((i + 0.5) / cols - 0.5) * LONG, Y, ((j + 0.5) / rows - 0.5) * DEEP))
  return g
}

const seat = (x: number, z: number, color: string, metal: string): Model => {
  const g = group()
  for (let k = 0; k < 4; k++) g.add(bit(0.06, 0.0018, 0.0036, color, 0, 0.0155, -0.006 + k * 0.0046), bit(0.06, 0.0034, 0.0018, color, 0, 0.0205 + k * 0.0046, -0.0095 - k * 0.0006))
  for (const s of [-1, 1]) g.add(tube([[s * 0.026, 0, 0.0095], [s * 0.026, 0.011, 0.008], [s * 0.026, 0.0145, -0.002], [s * 0.026, 0.02, -0.0095], [s * 0.026, 0.037, -0.0125]], 0.0014, metal, 16, 5), tube([[s * 0.026, 0, -0.0125], [s * 0.026, 0.008, -0.009], [s * 0.026, 0.0145, -0.005]], 0.0014, metal, 8, 5), tube([[s * 0.026, 0.025, -0.0095], [s * 0.026, 0.0265, 0.003], [s * 0.026, 0.0225, 0.0085], [s * 0.026, 0.019, 0.0055]], 0.0012, metal, 12, 5))
  return at(g, x, Y, z)
}

export const PROMENADES: Design[] = [
  { id: 'arena', name: 'Sand and rope', from: 1, note: 'Packed sand behind a rope rail.', paint: way(C.sand, C.rope), build: (p) => {
    const g = ground(p.wall)
    for (let k = 0; k < 7; k++) g.add(cyl(0.004, 0.005, 0.032, p.roof, (k / 7 - 0.43) * LONG, 0.018, DEEP / 2 - 0.008, 7), bar([(k / 7 - 0.43) * LONG, 0.028, DEEP / 2 - 0.008], [((k + 0.5) / 7 - 0.43) * LONG, 0.02, DEEP / 2 - 0.008], 0.0018, p.trim, 5), bar([((k + 0.5) / 7 - 0.43) * LONG, 0.02, DEEP / 2 - 0.008], [((k + 1) / 7 - 0.43) * LONG, 0.028, DEEP / 2 - 0.008], 0.0018, p.trim, 5))
    return g.add(at(rbox(0.05, 0.012, 0.014, p.roof, 0, 0.006, 0, 0.005), -0.1, Y, 0), person(0.08, 0.02, C.signalBlue, Y), person(0.1, 0.01, C.ochre, Y)) as Model
  } },
  { id: 'adoquin', name: 'Cobbles and benches', from: 1, note: 'Old harbour stone, with somewhere to sit.', paint: way(C.stone, C.rock, C.green), build: (p) => {
    const random = rand(4)
    return checks(ground(p.wall), 0.0185, p.trim, () => random() < 0.55).add(bench(-0.14, -0.02, p.roof), bench(0.14, -0.02, p.roof), person(0, 0.02, C.berry, Y), person(0.02, 0.012, C.teal, Y)) as Model
  } },
  { id: 'tarima', name: 'Boardwalk', from: 1, note: 'Timber planks and white posts by the sea.', paint: way(C.timber, C.white, C.ochre), build: (p) => {
    const g = ground(C.timberDark)
    for (let k = 0; k < 32; k++) g.add(chip(LONG / 32 - 0.0022, 0.0034, DEEP, k % 3 ? p.wall : p.roof === C.ochre ? C.brick : p.roof, ((k + 0.5) / 32 - 0.5) * LONG, Y, 0))
    for (let k = 0; k < 8; k++) g.add(cyl(0.0026, 0.003, 0.034, p.trim, (k / 8 - 0.4375) * LONG, 0.022, DEEP / 2 - 0.006, 6))
    return g.add(chip(LONG, 0.003, 0.003, p.trim, 0, 0.038, DEEP / 2 - 0.006), chip(LONG, 0.002, 0.002, p.trim, 0, 0.024, DEEP / 2 - 0.006), bench(-0.08, -0.03, p.trim), person(0.13, 0, C.signalRed, Y)) as Model
  } },
  { id: 'loseta', name: 'Red and white tile', from: 2, note: 'The checked pavement of an old Málaga paseo.', paint: way(C.white, C.signalRed, C.green), build: (p) => checks(ground(p.wall), 0.0255, p.trim, (i, j) => (i + j) % 2 === 0).add(bench(-0.13, -0.03, p.roof), pot(-0.18, -0.03, C.coral, 1.1, Y), pot(-0.08, -0.03, C.coral, 1.1, Y), person(0.06, 0.01, C.signalBlue, Y), person(0.14, 0.03, C.signalYellow, Y)) as Model },
  { id: 'empedrado', name: 'Pebble mosaic', from: 2, note: 'Black and white pebbles laid in stars.', paint: way(C.rope, C.iron, C.stone), build: (p) => {
    const g = ground(p.wall)
    for (let k = 0; k < 5; k++) {
      const x = ((k + 0.5) / 5 - 0.5) * LONG
      for (let j = 0; j < 24; j++) {
        const a = (j / 24) * Math.PI * 2
        const r = 0.024 + (j % 3 === 0 ? 0.017 : 0)
        g.add(ball(0.0034, p.trim, x + Math.cos(a) * r, Y, Math.sin(a) * r))
      }
      g.add(cyl(0.012, 0.012, 0.002, p.trim, x, Y, 0, 8), cyl(0.006, 0.006, 0.003, C.white, x, Y, 0, 8))
    }
    for (let k = 0; k < 40; k++) for (const z of [-0.058, 0.058]) g.add(ball(0.003, p.trim, ((k + 0.5) / 40 - 0.5) * LONG, Y, z))
    return g.add(at(rbox(0.05, 0.016, 0.018, p.roof, 0, 0.008, 0, 0.003), 0.0, Y, -0.046), person(-0.12, 0.034, C.violet, Y)) as Model
  } },
  { id: 'palmera', name: 'Palm avenue', from: 2, note: 'A palm every few steps, and shade at noon.', paint: way(C.cobble, C.cream, C.grass), build: (p) => {
    const g = checks(ground(p.wall), 0.031, p.trim, (i, j) => (i + j) % 3 === 0)
    for (const [x, h, s] of [[-0.2, 0.19, 3], [-0.01, 0.21, 7], [0.18, 0.185, 11]]) g.add(cyl(0.016, 0.017, 0.006, p.roof, x, Y + 0.002, -0.02, 12), palm(h, x, -0.02, Y, s))
    return g.add(person(0.08, 0.03, C.coral, Y), person(-0.1, 0.035, C.teal, Y)) as Model
  } },
  { id: 'azulejos', name: 'Tiled benches', from: 3, note: 'Long curved benches covered in painted tile.', paint: way(C.sand, C.signalBlue, C.ochre), build: (p) => {
    const g = checks(ground(p.wall), 0.0425, C.cream, (i, j) => (i + j) % 2 === 0)
    for (const x of [-0.14, 0.14]) g.add(rbox(0.15, 0.018, 0.024, C.white, x, Y + 0.009, -0.034, 0.004), rbox(0.15, 0.038, 0.009, C.white, x, Y + 0.019, -0.046, 0.003), azulejos(0.146, 0.013, x, Y + 0.009, -0.0225, p.trim, C.white, p.roof), azulejos(0.146, 0.016, x, Y + 0.028, -0.042, p.trim, C.white, p.roof), ball(0.008, p.trim, x - 0.076, Y + 0.044, -0.046), ball(0.008, p.trim, x + 0.076, Y + 0.044, -0.046))
    return g.add(pot(0, -0.036, C.signalRed, 1.4, Y), at(person(0, 0, C.berry), -0.12, Y + 0.012, -0.03), person(0.08, 0.02, C.green, Y)) as Model
  } },
  { id: 'marmol', name: 'Polished marble', from: 3, note: 'The shining floor of Calle Larios.', paint: way(C.white, C.herring, C.rubber), build: (p) => {
    const g = ground(p.wall)
    for (let k = 0; k < 7; k++) g.add(chip(0.003, 0.0016, DEEP, p.trim, ((k + 0.5) / 7 - 0.5) * LONG, Y, 0))
    for (const z of [-0.036, 0.036]) g.add(chip(LONG, 0.0016, 0.006, p.trim, 0, Y, z))
    for (let k = 0; k < 7; k++) g.add(at(chip(0.018, 0.002, 0.018, p.roof, 0, 0, 0), (k / 7 - 0.43) * LONG, Y, 0, Math.PI / 4))
    return g.add(rbox(0.06, 0.016, 0.022, p.wall, -0.12, Y + 0.008, -0.044, 0.003), rbox(0.03, 0.024, 0.03, p.trim, 0.14, Y + 0.012, -0.042, 0.004), ball(0.02, C.leaf, 0.14, Y + 0.036, -0.042), person(0.02, 0.02, C.maroon, Y), person(0.045, 0.026, C.navy, Y)) as Model
  } },
  { id: 'playa', name: 'Beach walk', from: 3, note: 'Loungers, parasols and a shower for sandy feet.', paint: way(C.sand, C.teal, C.coral), build: (p) => {
    const g = ground(p.wall)
    g.add(chip(LONG, 0.002, 0.034, C.timber, 0, Y, -0.044))
    for (const [k, x] of [-0.21, -0.1, 0.02, 0.13].entries()) {
      const back = chip(0.018, 0.003, 0.02, k % 2 ? p.trim : p.roof, x + 0.03, Y + 0.016, 0.02)
      back.rotation.z = 0.6
      g.add(chip(0.044, 0.004, 0.02, k % 2 ? p.trim : p.roof, x, Y + 0.009, 0.02), back, parasol(x + 0.034, 0.034, k % 2 ? p.trim : p.roof, C.white, Y, 0.95))
    }
    return g.add(cyl(0.0025, 0.003, 0.066, C.steel, 0.24, Y + 0.033, 0, 6), chip(0.016, 0.003, 0.003, C.steel, 0.233, Y + 0.066, 0), person(-0.02, -0.044, C.signalYellow, Y)) as Model
  } },
  { id: 'olas', name: 'Wave mosaic', from: 4, note: 'Blue and white waves underfoot, all the way along.', paint: way(C.white, C.signalBlue, C.teal), build: (p) => {
    const g = ground(p.wall)
    for (let row = 0; row < 4; row++) for (let k = 0; k < 40; k++) {
      const x = (k + 0.5) / 40 - 0.5
      const z = -0.048 + row * 0.032 + Math.sin(x * Math.PI * 10) * 0.0085
      g.add(at(chip(LONG / 40 + 0.0025, 0.0018, 0.013, row % 2 ? p.roof : p.trim), x * LONG, Y, z, -Math.cos(x * Math.PI * 10) * 0.42))
    }
    return g.add(at(rbox(0.07, 0.015, 0.02, C.white, 0, 0.0075, 0, 0.006), 0.12, Y, -0.044), person(-0.1, 0.0, C.coral, Y), person(-0.075, 0.008, C.signalYellow, Y)) as Model
  } },
  { id: 'chorros', name: 'Dancing water', from: 4, note: 'Jets that rise from the paving, for hot afternoons.', paint: way(C.herring, C.slate, C.lampWhite), build: (p) => {
    const g = checks(ground(p.wall), 0.0425, p.trim, (i, j) => (i * 2 + j) % 5 === 0)
    for (let k = 0; k < 9; k++) {
      const x = ((k + 0.5) / 9 - 0.5) * LONG
      const h = 0.034 + Math.sin(k * 0.8) * 0.018 + 0.012
      for (let j = 0; j < 7; j++) g.add(ball(0.0036 - j * 0.0002, j > 4 ? C.white : C.paleBlue, x + Math.sin(j + k) * 0.0012, Y + (h * (j + 0.5)) / 7, 0.012))
      g.add(cyl(0.008, 0.008, 0.002, C.teal, x, Y, 0.012, 10), bulb(0.0026, p.roof, x + 0.01, Y + 0.002, 0.012))
    }
    return g.add(person(0.03, 0.036, C.coral, Y), at(person(0, 0, C.signalYellow), -0.09, Y, 0.038, 0, 0.75), at(person(0, 0, C.green), -0.065, Y, 0.03, 0, 0.75)) as Model
  } },
  { id: 'flores', name: 'Flower market', from: 4, note: 'Stalls of carnations and jasmine by the water.', paint: way(C.cobble, C.cream, C.green), build: (p) => {
    const g = checks(ground(p.wall), 0.0255, p.trim, (i, j) => (i + j) % 2 === 0)
    for (const [k, x] of [-0.18, 0, 0.18].entries()) {
      g.add(rbox(0.09, 0.02, 0.026, C.timber, x, Y + 0.01, -0.03, 0.003), at(awning(0.1, 0, 0, 0, [p.roof, C.berry, C.signalBlue][k]), x, Y + 0.082, -0.046))
      for (const side of [-1, 1]) g.add(cyl(0.002, 0.002, 0.08, C.white, x + side * 0.046, Y + 0.04, -0.046, 5), cyl(0.002, 0.002, 0.062, C.white, x + side * 0.046, Y + 0.031, -0.01, 5))
      for (let j = 0; j < 10; j++) g.add(ball(0.0085, [C.signalRed, C.white, C.pink, C.signalYellow, C.violet][(j + k) % 5], x + ((j % 5) / 4 - 0.5) * 0.072, Y + 0.026 + Math.floor(j / 5) * 0.007, -0.022 - Math.floor(j / 5) * 0.013))
      g.add(person(x + 0.056, -0.034, C.white, Y))
    }
    return g.add(person(0.05, 0.02, C.maroon, Y), person(-0.1, 0.024, C.teal, Y)) as Model
  } },
  {
    id: 'pergola', name: 'White wave pergola', from: 5, note: 'A rolling canopy of white lace on branching columns, over waves of terrazzo. After the Palmeral de las Sorpresas.', paint: way(C.cream, C.white, C.leaf),
    build: (p) => {
      const g = ground(p.wall)
      // The floor: bands that flow, each edged in brass, with chips of stone.
      const wave = (x: number, k: number) => Math.sin((x / LONG) * TAU * 2 + k * 0.5) * 0.011
      const bands: [number, number, string][] = [[-0.052, 0.009, C.herring], [-0.034, 0.013, C.white], [-0.014, 0.014, C.paleBlue], [0.007, 0.012, C.white], [0.026, 0.013, C.teal], [0.045, 0.01, C.herring]]
      bands.forEach(([z, w, color], b) => {
        g.add(sheet((u, v) => [(u - 0.5) * LONG, Y + 0.0011, Math.max(-DEEP / 2, Math.min(DEEP / 2, z + (v - 0.5) * w * 1.3 + wave((u - 0.5) * LONG, b)))], 64, 1, color, true))
        g.add(tube([...Array(33)].map((_, k): P3 => [(k / 32 - 0.5) * LONG, Y + 0.0012, z + w * 0.66 + wave((k / 32 - 0.5) * LONG, b)]), 0.0008, C.ochre, 90, 4))
      })
      const random = rand(41)
      for (let k = 0; k < 130; k++) g.add(bit(0.0032, 0.0008, 0.0024, [C.slate, C.ochre, C.tealDeep, C.clay][k % 4], (random() - 0.5) * LONG * 0.98, Y + 0.0013, (random() - 0.5) * DEEP * 0.94, random() * 3))
      // The canopy rolls both ways. Ribs run along and across it, with leaves of white between them.
      const roof = (x: number, z: number): number => 0.126 + Math.sin((x / LONG) * TAU * 2) * 0.012 + Math.cos((z / DEEP) * 4.2 + Math.sin((x / LONG) * TAU) * 0.9) * 0.0085
      const [z0, z1] = [-0.056, 0.05]
      const edge = (x: number, s: number) => (s < 0 ? z0 : z1) + s * Math.sin((x / LONG) * TAU * 4) * 0.0045
      const NX = 44
      const NZ = 8
      const node = (i: number, j: number, up = 0): P3 => {
        const x = (i / NX - 0.5) * LONG
        const z = edge(x, -1) + (edge(x, 1) - edge(x, -1)) * (j / NZ)
        return [x, roof(x, z) + up, z]
      }
      for (let j = 0; j <= NZ; j++) g.add(tube([...Array(NX / 2 + 1)].map((_, k) => node(k * 2, j)), j % NZ ? 0.0011 : 0.0026, p.trim, NX * 2, 5))
      for (let i = 0; i < NX; i += 2) g.add(tube([0, 2, 4, 6, 8].map((j) => node(i, j)), 0.0014, p.trim, 14, 5))
      // Petals: every cell holds a leaf, a flower or a ring, so the shade falls like lace.
      for (let i = 0; i < NX; i += 2) for (let j = 0; j < NZ; j++) {
        const [a, b] = [node(i, j), node(i + 2, j + 1)]
        const [cx, cz] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]
        const [w, d] = [b[0] - a[0], b[2] - a[2]]
        const leaf = (dx: number, dz: number, long: number, wide: number, turn: number, color: string) => g.add(sheet((u, v) => {
          const [s, t] = [(u - 0.5) * long, (v - 0.5) * wide * Math.sin(Math.PI * u)]
          const [x, z] = [cx + dx + s * Math.cos(turn) - t * Math.sin(turn), cz + dz + s * Math.sin(turn) + t * Math.cos(turn)]
          return [x, roof(x, z) + 0.001, z]
        }, 6, 2, color))
        if ((i / 2 + j) % 3 === 0) for (let k = 0; k < 4; k++) leaf(Math.cos(k * 1.571 + 0.785) * w * 0.23, Math.sin(k * 1.571 + 0.785) * d * 0.23, w * 0.42, w * 0.2, k * 1.571 + 0.785, p.trim)
        else leaf(0, 0, w * 1.02, d * 0.72, ((i / 2 + j) % 2 ? 1 : -1) * 0.75, (i / 2 + j) % 3 === 1 ? p.trim : C.cream)
      }
      // Columns that branch like trees, in planters, with vines climbing two of them.
      for (const [n, x] of [-0.21, -0.07, 0.07, 0.21].entries()) {
        const z = n % 2 ? 0.012 : -0.02
        g.add(lathe([[0.012, 0], [0.0062, 0.006], [0.0042, 0.02], [0.0036, 0.06]], p.trim, x, Y, z, 12))
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU + 0.3
          const [ex, ez] = [x + Math.cos(a) * 0.044, z + Math.sin(a) * 0.03]
          g.add(tube([[x, Y + 0.05, z], [x + Math.cos(a) * 0.008, Y + 0.082, z + Math.sin(a) * 0.006], [ex, roof(ex, ez), ez]], 0.0021, p.trim, 12, 6))
        }
        g.add(lamplight(0.0085, 0.0014, 0.0085, C.lampWarm, x, Y + 0.0025, z + 0.018, 1.2))
        const vine = [...Array(18)].map((_, k): P3 => [x + Math.cos(k * 0.8) * 0.0062, Y + k * 0.0056, z + Math.sin(k * 0.8) * 0.0062])
        if (n % 2 === 0) g.add(tube(vine, 0.001, C.timber, 40, 4), ...vine.map(([vx, vy, vz], k) => bead(0.003 + (k % 3) * 0.0006, k % 4 === 0 ? C.berry : [C.leaf, p.roof][k % 2], vx, vy, vz)))
      }
      for (const x of [-0.14, 0.14]) g.add(plate(curve([[x - 0.034, -0.05], [x, -0.056], [x + 0.034, -0.05], [x + 0.028, -0.036], [x, -0.032], [x - 0.028, -0.036]], 30), 0.011, p.trim, Y), at(crown(0.009, 0, 0, 0, [C.weed, C.leaf, C.leafLight], 3, 26, 0.7), x - 0.02, Y + 0.014, -0.045), at(crown(0.01, 0, 0, 0, [C.weed, C.berry, C.leaf], 5, 26, 0.7), x + 0.004, Y + 0.014, -0.044), at(crown(0.008, 0, 0, 0, [C.weed, C.leaf, C.white], 7, 26, 0.7), x + 0.021, Y + 0.013, -0.044))
      return g.add(plate(curve([[-0.03, 0.03], [0, 0.022], [0.034, 0.03], [0.03, 0.04], [0, 0.034], [-0.028, 0.04]], 36), 0.0105, p.trim, Y), person(0.012, 0.05, C.signalRed, Y), person(-0.16, 0.03, C.navy, Y), at(person(0, 0, C.signalYellow), -0.142, Y, 0.034, 0, 0.75), person(0.155, 0.02, C.coral, Y)) as Model
    },
  },
  {
    id: 'jacaranda', name: 'Jacaranda walk', from: 5, note: 'Jacarandas in full flower over a carpet of star and cross tiles, with tiled seats round every tree.', paint: way(C.stone, C.violet, C.timber),
    build: (p) => {
      const g = ground(C.white)
      const COLS = 24
      const s = LONG / COLS
      const rows = 5
      // Star-and-cross tiling in four glazes, inside a braided border.
      for (let i = 0; i < COLS; i++) for (let j = 0; j < rows; j++) {
        const [x, z] = [(i + 0.5) * s - LONG / 2, (j - 2) * s]
        const one = (i + j) % 2 === 0
        g.add(star(s * 0.62, 0.0014, one ? C.signalBlue : C.tealDeep, x, Y + 0.0002, z), star(s * 0.42, 0.0018, C.white, x, Y + 0.0002, z), star(s * 0.25, 0.0022, one ? C.ochre : p.trim, x, Y + 0.0002, z), tile(s * 0.1, 0.0026, s * 0.1, C.white, x, Y + 0.0002, z))
        if (j < rows - 1) g.add(tile(s * 0.42, 0.0014, s * 0.13, C.ochre, x + s / 2, Y + 0.0002, z + s / 2), tile(s * 0.13, 0.0014, s * 0.42, C.ochre, x + s / 2, Y + 0.0002, z + s / 2), tile(s * 0.12, 0.002, s * 0.12, C.signalBlue, x + s / 2, Y + 0.0002, z + s / 2, Math.PI / 4))
      }
      for (const side of [-1, 1]) {
        g.add(tile(LONG, 0.0014, 0.0016, C.signalBlue, 0, Y + 0.0004, side * 0.0595))
        for (let k = 0; k < COLS * 2; k++) g.add(tile(0.006, 0.0014, 0.006, k % 2 ? C.signalBlue : C.ochre, (k + 0.5) * (s / 2) - LONG / 2, Y, side * 0.0628 - side * 0.0008, Math.PI / 4))
      }
      const random = rand(18)
      const bloom = [p.trim, C.jellyGlow, p.trim, C.jellyBell]
      for (const [n, x] of [-0.187, 0, 0.187].entries()) {
        const z = -0.022
        // A round seat of painted tile about the trunk.
        g.add(lathe([[0.027, 0], [0.027, 0.0125], [0.0285, 0.0135], [0.0285, 0.0155], [0.018, 0.0155], [0.018, 0.008]], C.white, x, Y, z, 24), lathe([[0.018, 0.011], [0, 0.012]], C.timberDark, x, Y, z, 16))
        for (let k = 0; k < 16; k++) g.add(at(azulejos(0.0104, 0.0095, 0, 0, 0, k % 2 ? C.signalBlue : C.green), x + Math.sin((k / 16) * TAU) * 0.0268, Y + 0.0068, z + Math.cos((k / 16) * TAU) * 0.0268, (k / 16) * TAU))
        // The tree: a dark trunk that forks twice, then clouds of small bells with sky between them.
        const fork: P3 = [x + 0.006, Y + 0.062, z]
        g.add(tube([[x - 0.002, Y + 0.008, z], [x + 0.004, Y + 0.034, z + 0.002], fork], 0.0048, p.roof, 12, 8), lathe([[0.0105, 0], [0.0062, 0.0075], [0.005, 0.014]], p.roof, x - 0.001, Y + 0.009, z, 9))
        for (let b = 0; b < 7; b++) {
          const a = (b / 7) * TAU + n
          const [r, up] = [b === 6 ? 0.008 : 0.042 + random() * 0.01, b === 6 ? 0.142 : 0.108 + random() * 0.018]
          const end: P3 = [x + Math.cos(a) * r, Y + up, z + Math.sin(a) * r * 0.78]
          const mid: P3 = [x + Math.cos(a) * r * 0.42, Y + 0.082, z + Math.sin(a) * r * 0.34]
          g.add(tube([fork, mid, end], 0.0024, p.roof, 10, 6))
          for (const t of [-0.5, 0.5]) {
            const tip: P3 = [end[0] + Math.cos(a + t) * 0.014, end[1] + 0.009, end[2] + Math.sin(a + t) * 0.011]
            g.add(tube([mid, [(mid[0] + tip[0]) / 2, (mid[1] + tip[1]) / 2 + 0.003, (mid[2] + tip[2]) / 2], tip], 0.0012, p.roof, 8, 5))
          }
          g.add(crown(0.019 + random() * 0.004, end[0], end[1] + 0.006, end[2], bloom, n * 9 + b, 50, 0.7, 0.2))
          // Bunches hang from the ends, and here and there a feathery leaf.
          for (let k = 0; k < 5; k++) {
            const c = random() * TAU
            g.add(raceme(end[0] + Math.cos(c) * 0.018, end[1] - 0.001, end[2] + Math.sin(c) * 0.016, 0.009 + random() * 0.008, k % 2 ? p.trim : C.jellyGlow, C.jellyBell, 0.0034))
          }
          for (let k = 0; k < 2; k++) g.add(bead(0.0042, k ? C.leafLight : C.leaf, end[0] + (random() - 0.5) * 0.03, end[1] + 0.019, end[2] + (random() - 0.5) * 0.022))
        }
      }
      // Fallen flowers, thickest under the trees.
      for (let k = 0; k < 230; k++) {
        const near = [-0.187, 0, 0.187][k % 3] + (random() + random() - 1) * 0.105
        const z = -0.012 + (random() + random() - 1) * 0.056
        g.add(tile(0.0036, 0.0009, 0.0027, k % 3 ? p.trim : k % 2 ? C.jellyGlow : C.jellyBell, Math.max(-0.276, Math.min(0.276, near)), Y + 0.0017, z, random() * 3))
      }
      return g.add(seat(0.094, -0.044, C.white, C.iron), seat(-0.094, -0.044, C.white, C.iron), person(-0.074, 0.03, C.white, Y), person(-0.054, 0.034, C.signalBlue, Y), at(person(0, 0, C.signalYellow), 0.13, Y, 0.028, 0, 0.72)) as Model
    },
  },
  {
    id: 'noche', name: 'Tomorrow walk', from: 5, note: 'Glowing glass, a river of light that runs with the tide, floating seats and jellyfish made of nothing but light.', paint: way(C.navy, C.lampGreen, C.teal),
    build: (p) => {
      const g = ground(p.wall)
      const shine = (geo: THREE.BufferGeometry, color: string, bright: number): THREE.Mesh => new THREE.Mesh(geo, glow(color, bright))
      const line = (points: P3[], r: number, color: string, bright = 1.3, steps = points.length * 4, closed = false) => shine(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)), closed), steps, r, 5, closed), color, bright)
      const LAMP = [C.lampGreen, C.teal, C.signalBlue, C.violet, C.coral]
      const river = (x: number) => Math.sin((x / LONG) * TAU) * 0.018 + Math.sin((x / LONG) * TAU * 2) * 0.007
      // Six-sided glass tiles; the nearer the river, the brighter and the higher they stand.
      const r = LONG / 40 / 1.5 * 1.0
      const across = Math.sqrt(3) * r
      for (let i = 0; i < 40; i++) for (let j = -7; j <= 7; j++) {
        const x = (i + 0.5) * (LONG / 40) - LONG / 2
        const z = j * across + (i % 2 ? across / 2 : 0)
        if (Math.abs(z) > DEEP / 2 - 0.008) continue
        const far = Math.abs(z - river(x))
        if (far < 0.0085) continue
        const near = Math.max(0, 1 - far / 0.05)
        const cell = new THREE.CylinderGeometry(r * 0.92, r * 0.98, 0.0022 + near * 0.0026, 6)
        cell.rotateY(Math.PI / 6 + Math.PI / 6)
        cell.translate(x, Y + 0.001 + near * 0.0013, z)
        const pick = (i * 7 + j * 13) % 11
        if (far < 0.019) g.add(shine(cell, LAMP[1], 0.55))
        else if (pick === 0) g.add(shine(cell, LAMP[3], 0.55))
        else if (pick === 4) g.add(shine(cell, p.trim, 0.5))
        else g.add(at(made(cell, [p.roof, C.tealDeep, C.navy, C.slate][Math.min(3, Math.floor(far / 0.013))]), 0, 0, 0))
      }
      // The river itself: threads of light in a glass channel.
      for (let k = 0; k < 5; k++) g.add(line([...Array(29)].map((_, i): P3 => {
        const x = (i / 28 - 0.5) * LONG
        return [x, Y + 0.0022 + Math.sin((i / 28) * TAU * 3 + k) * 0.0009, river(x) + (k - 2) * 0.0031 + Math.sin((i / 28) * TAU * 4 + k * 1.7) * 0.0012]
      }), 0.0011, [p.trim, C.lampWhite, C.teal, C.lampWhite, C.signalBlue][k], 1.4, 110))
      for (const s of [-1, 1]) g.add(tube([...Array(29)].map((_, i): P3 => [(i / 28 - 0.5) * LONG, Y + 0.0024, river((i / 28 - 0.5) * LONG) + s * 0.0092]), 0.0014, C.white, 100, 5))
      // Two hoops to walk through, twisted, each with a second ring of light floating inside it.
      for (const [x, color, inner] of [[-0.14, C.teal, C.coral], [0.14, C.violet, p.trim]] as const) {
        const z = river(x)
        const loop = (radius: number, twist: number, lift: number): P3[] => [...Array(36)].map((_, k) => {
          const a = (k / 36) * TAU
          return [x + Math.sin(a * 2) * twist, Y + lift + radius - 0.006 + Math.sin(a) * radius, z + Math.cos(a) * radius * 0.86]
        })
        g.add(tube(loop(0.054, 0.012, 0), 0.0042, C.white, 110, 9, true), line(loop(0.0492, 0.012, 0.0048), 0.0016, color, 1.5, 110, true), line(loop(0.0405, -0.011, 0.0135), 0.0011, inner, 1.4, 110, true))
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * TAU
          g.add(shine(new THREE.OctahedronGeometry(0.0018), C.lampWhite, 1.6).translateX(x + Math.sin(a * 2) * -0.011).translateY(Y + 0.048 + Math.sin(a) * 0.036).translateZ(z + Math.cos(a) * 0.031))
        }
      }
      // Jellyfish of light, drifting over the walk.
      for (const [x, y, z, k, color, soft] of [[0.0, 0.098, -0.03, 1, C.jellyGlow, C.jellyBell], [0.056, 0.074, -0.044, 0.66, C.teal, C.mint], [-0.05, 0.07, -0.046, 0.58, C.violet, C.jellyBell], [0.246, 0.086, -0.036, 0.72, C.coral, C.jellyBell], [-0.226, 0.092, -0.04, 0.8, C.signalBlue, C.paleBlue]] as const) {
        const jelly = group()
        const bell = [...Array(9)].map((_, i) => new THREE.Vector2(Math.max(0.0001, 0.0165 * Math.sin((i / 8) * 1.85)), 0.0145 * Math.cos((i / 8) * 1.85)))
        jelly.add(shine(new THREE.LatheGeometry(bell, 20), color, 0.75), shine(new THREE.SphereGeometry(0.0062, 10, 8), C.lampWhite, 1).translateY(0.003))
        for (let i = 0; i < 10; i++) jelly.add(line([...Array(4)].map((_, j): P3 => [Math.cos(i * 0.628) * 0.0158 * Math.sin(0.5 + j * 0.45), 0.0148 * Math.cos(0.5 + j * 0.45) + 0.0006, Math.sin(i * 0.628) * 0.0158 * Math.sin(0.5 + j * 0.45)]), 0.0005, C.lampWhite, 1.1, 8))
        for (let i = 0; i < 9; i++) {
          const a = i * 0.698
          const long = i % 3 ? 0.028 : 0.042
          jelly.add(line([...Array(6)].map((_, j): P3 => [Math.cos(a) * (0.0145 - j * 0.0014) + Math.sin(j * 1.5 + i) * 0.0022, -0.003 - (j / 5) * long, Math.sin(a) * (0.0145 - j * 0.0014) + Math.cos(j * 1.4 + i) * 0.0022]), i % 3 ? 0.0006 : 0.0012, i % 3 ? soft : color, 0.9, 16))
        }
        jelly.rotation.z = Math.sin(x * 40) * 0.3
        jelly.scale.setScalar(k)
        jelly.position.set(x, Y + y, z)
        g.add(jelly)
      }
      // Seats that float, and a glass rail with a lit edge.
      for (const x of [-0.068, 0.068, 0.24]) {
        const slab = curve([[x - 0.028, 0.034], [x - 0.012, 0.028], [x + 0.014, 0.03], [x + 0.03, 0.035], [x + 0.016, 0.043], [x - 0.016, 0.043]], 34)
        g.add(plate(slab, 0.0052, C.white, Y + 0.0135, 0.0016), shine(plate(slab.map(([a, b]): P2 => [x + (a - x) * 0.86, 0.036 + (b - 0.036) * 0.7]), 0.001, C.white, 0, 0).geometry, C.teal, 1.3).translateY(Y + 0.012), shine(plate(slab.map(([a, b]): P2 => [x + (a - x) * 0.8, 0.036 + (b - 0.036) * 0.6]), 0.0006, C.white, 0, 0).geometry, C.teal, 0.8).translateY(Y + 0.0024))
      }
      for (let k = 0; k < 14; k++) g.add(chip(0.0375, 0.0062, 0.0012, C.paleBlue, (k + 0.5) * 0.04 - LONG / 2, Y + 0.0045, DEEP / 2 - 0.0035), bit(0.0016, 0.0085, 0.0022, C.white, k * 0.04 - LONG / 2 + 0.0008, Y + 0.0045, DEEP / 2 - 0.0035))
      g.add(lamplight(LONG, 0.0016, 0.002, p.trim, 0, Y + 0.0084, DEEP / 2 - 0.0035, 1.4), lamplight(LONG, 0.001, 0.0016, C.teal, 0, Y + 0.0008, DEEP / 2 - 0.0014, 1.2))
      // Slim light trees at the back.
      for (const x of [-0.1, 0.1, 0.19]) for (let k = 0; k < 5; k++) {
        const a = (k - 2) * 0.42
        g.add(tube([[x, Y, -0.05], [x + Math.sin(a) * 0.004, Y + 0.04, -0.05], [x + Math.sin(a) * 0.026, Y + 0.04 + Math.cos(a) * 0.036, -0.05]], 0.0011, C.white, 12, 5), shine(new THREE.SphereGeometry(0.0034, 10, 8), LAMP[k], 1.4).translateX(x + Math.sin(a) * 0.027).translateY(Y + 0.041 + Math.cos(a) * 0.037).translateZ(-0.05))
      }
      return g.add(person(-0.012, 0.012, C.white, Y + 0.003), person(0.01, 0.018, C.coral, Y + 0.003), person(-0.19, 0.03, C.signalYellow, Y + 0.002)) as Model
    },
  },
]
