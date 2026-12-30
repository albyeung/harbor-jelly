// The live port in the strip: Málaga as the original game has it, sea, sky, town and all, with the ships and the land side of `stage.ts` in it. This is only a picture. What happens in the port is
// for `sim/port.ts` to say, four times a second and drawn or not (`main.ts`); here it is drawn, as often as `pace.ts` says and never while nobody can see it.
import * as THREE from 'three/webgpu'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { city } from '../city'
import { Crowd, STAND_IN } from '../crowd'
import { Folk } from '../folk'
import { Fx } from '../fx'
import { SMALL } from '../gleam'
import { buildHarbor, countryOf, type Harbor } from '../harbor'
import { BLOCK, TERMINAL_X0, TERMINAL_X1 } from '../kit'
import { Life } from '../life'
import type { Loading } from '../loading'
import { artOf } from '../malaga/art'
import '../matte'
import { cargoMesh } from '../models/cargo'
import { ribs } from '../models/crate'
import { SIGNS, lots, partAt } from '../models/parts'
import { townLevel, townSteps } from '../models/town'
import { trader } from '../models/traders'
import { pictures, type Power } from '../pace'
import { ahead, paints } from '../ready'
import { movers, walkingCat } from '../rehearsal'
import { BANK } from '../seabed'
import { Shading, type Eye } from '../shading'
import { Sharpness } from '../sharpness'
import { GOODS } from '../sim/balance/goods'
import { SHIPS } from '../sim/balance/ships'
import { CATS, LEVELS, LEVEL_KINDS, SIGHTS, SIGHT_STAGES, thing } from '../sim/city'
import { hourAt } from '../sim/clock'
import { BEAT, type Company } from '../sim/company'
import { Game } from '../sim/game'
import { GROUND_Y, ROAD } from '../sim/layout'
import type { Fate } from '../sim/port'
import { YARD_SIZE, blockCenter } from '../sim/yard'
import { Sky, WEATHERS, forecast, type WeatherName } from '../sky'
import { unsettle } from '../steady'
import { C, LIGHT } from '../style'
import { Water } from '../water'
import { Stage } from './stage'
import type { Trader } from './trader'

const VIEW = { width: 15, margin: 0.4, height: 2.3, most: 2.7, fov: 12, pitch: 0.42, y: 0.16, z: -0.08, up: 0.45, x: -3.4, strip: 420 }
const BACK = 1 / (2 * Math.tan(THREE.MathUtils.degToRad(VIEW.fov / 2)))
const WEST = BLOCK.x0 - VIEW.margin, FULL = BLOCK.x1 - BLOCK.x0 + VIEW.margin * 2
const ZOOM = { step: 1.5, most: 4 }
const REACH = { low: -2.42, high: 3.1 } // The lowest and the highest that any view goes. The whole port just fills it.
const LOW = { tall: 1.16, up: 0.1 } // How much more the picture takes in under the planner, and how much lower it looks.
const DEPTH = 3 // How deep the channel looks. Málaga's is deep from the start.
// The light way: how many pixels to a point of the page at most, how much smaller the picture of the shadows is each way, and how many milliseconds one serves.
const LIGHTER = { pixels: 2, shadow: 0.5, stale: 110 }
const PATIENCE = 90_000 // Milliseconds the loading screen waits for paint at most.
const clamp = (x: number, from: number, to: number) => Math.min(Math.max(from, to), Math.max(from, x))

// Dollars from which a ship's money is written in gold, and written large.
const CELEBRATED = { windfall: 250_000, huge: 1_000_000 }
const figures = new Intl.NumberFormat(), count = (n: number) => figures.format(Math.round(n))
// What she was paid for, under the sum.
const said = ({ brings, takes }: Trader, fate: Fate): string => {
  const goods = [brings >= 0 && `${GOODS[brings].name} in`, takes >= 0 && `${GOODS[takes].name.toLowerCase()} out`].filter(Boolean).join(', ')
  return fate === 'late' ? `${goods}, late` : fate === 'spoilt' ? `${goods}, spoilt` : goods
}

// What lies under the pointer: a part of the port by its number, or a ship.
export type Target = { part: number } | { ship: Trader }
export interface Hooks {
  power: () => Power
  // The dev switches of the original that are about the picture: `hour`, `weather`, `zoom`, `x`, `up`, `wide`, `flat`, `sharp`, `pictures`.
  query: URLSearchParams
  onPoint: (target: Target | null, x: number, y: number) => void
  onPick: (target: Target | null, x: number, y: number) => void
  // The way a phone draws it (`means.ts`), and whether by WebGL whatever else there is.
  light: boolean
  webgl: boolean
  // Called for each picture, once it is known where everything stands.
  onFrame: () => void
  // The system has taken the graphics chip away, and all that was on it is gone.
  onLost: () => void
}

// Whether this browser can draw it at all.
export const drawable = async (webgl: boolean): Promise<boolean> =>
  (!webgl && Boolean(await (navigator as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu?.requestAdapter())) || document.createElement('canvas').getContext('webgl2') !== null

export class View {
  readonly stage: Stage
  readonly fx: Fx
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.3, 400)
  private readonly sharpness: Sharpness
  private readonly sky: Sky
  private readonly shading: Shading
  private readonly water: Water
  private readonly life: Life
  private harbor!: Harbor
  private readonly folk = new Folk()
  private readonly crowds: Crowd[]
  private readonly art = artOf('malaga')
  private readonly raycaster = new THREE.Raycaster()
  private readonly eye: Eye = { x: VIEW.x, up: VIEW.up, tall: VIEW.height }
  private readonly at = { x: VIEW.x, up: VIEW.up }
  // Under the planner the picture is low and wide: it takes in a little more, and most of that is water.
  low = false
  private near = 0
  private wide = false
  private moving = false
  private broken = false // Whether the picture under way has not come to its end.
  // Every finger or button that is down on the port, and where.
  private readonly fingers = new Map<number, { x: number; y: number }>()
  private dragged = 0
  private pointer: { x: number; y: number } | null = null
  private looked: { x: number; y: number } | null = null
  private waited = 0
  private touched = performance.now()
  private last = performance.now()
  private time = 0
  private ripple = 0
  private fresh = true
  private shadowed = 0
  private of!: Company
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // `canvas` is laid out by the page; the picture is as large as it is.
  static async open(canvas: HTMLCanvasElement, layers: { fx: HTMLElement; spent: HTMLElement; status: HTMLElement; purse: () => HTMLElement }, company: Company, hooks: Hooks, loading: Loading): Promise<View> {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: hooks.webgl })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.NeutralToneMapping
    await renderer.init()
    renderer.onDeviceLost = () => hooks.onLost()
    const view = await new View(renderer, canvas, layers, hooks).build(company, loading)
    await view.prime(loading)
    view.begin()
    return view
  }
  private constructor(private readonly renderer: THREE.WebGPURenderer, private readonly canvas: HTMLCanvasElement, layers: { fx: HTMLElement; spent: HTMLElement; status: HTMLElement; purse: () => HTMLElement }, private readonly hooks: Hooks) {
    const { scene, camera } = this, { query } = hooks
    this.sharpness = new Sharpness(renderer, () => this.resize(), query.has('sharp') ? Number(query.get('sharp')) : null, hooks.light ? LIGHTER.pixels : undefined)
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = LIGHT.environmentIntensity
    // The shader that makes smaller copies of a picture (a ship's name) is one the library waits for: it is had first.
    const small = document.createElement('canvas')
    small.width = small.height = 4
    small.getContext('2d')!.fillRect(0, 0, 4, 4)
    const texture = new THREE.CanvasTexture(small)
    texture.colorSpace = THREE.SRGBColorSpace
    renderer.initTexture(texture)
    ahead(renderer)
    this.sky = new Sky(scene, camera)
    if (hooks.light) this.sky.sun.shadow.mapSize.multiplyScalar(LIGHTER.shadow)
    scene.matrixWorldAutoUpdate = false
    this.shading = new Shading(renderer, scene, camera, BACK)
    this.water = new Water(this.art?.water)
    this.life = new Life(this.art)
    this.stage = new Stage(this.water)
    this.crowds = [this.life.group, this.stage.group, this.stage.roadside].map((group) => new Crowd(group))
    this.fx = new Fx(camera, layers.fx, layers.spent, layers.status, layers.purse, canvas, CELEBRATED)
    this.raycaster.layers.enable(STAND_IN)
    this.raycaster.layers.enable(SMALL)
    if (query.has('zoom')) this.near = Math.log(Number(query.get('zoom'))) / Math.log(ZOOM.step)
    if (query.has('x')) this.at.x = Number(query.get('x'))
    if (query.has('up')) this.at.up += Number(query.get('up'))
    this.wide = query.has('wide')
  }

  // ---------------------------------------------------------------- behind the loading screen

  private async build(company: Company, loading: Loading): Promise<View> {
    // The town is the original's, with everything in it that can be had. Its rules are not played: the money for it comes later.
    const game = new Game(), malaga = game.ports.findIndex(({ def }) => def.id === 'malaga'), port = game.ports[malaga], { city: town } = port
    game.persist = false
    game.active = malaga
    if (town) {
      for (const kind of LEVEL_KINDS) town.levels[kind] = Math.min(LEVELS[kind].max, 8)
      SIGHTS.forEach(({ id }, k) => town.things.push(thing('sights', k, id, SIGHT_STAGES)))
      CATS.forEach((id, k) => town.things.push(thing('cats', k, id)))
    }
    city.start(game, { reveal: () => {}, bought: () => {} } as unknown as Parameters<typeof city.start>[1])
    await loading.next('Laying out the land round Málaga', 0.1)
    countryOf(port.def)
    await loading.next('Laying out the land round Málaga', 0.24)
    this.sky.prepare(port.def.look, this.art)
    await loading.next('Building Málaga', 0.34)
    this.harbor = buildHarbor(port.def, (still, skin) => lots(still, skin.line, C.leaf))
    this.harbor.town.grow(port.scenery)
    await loading.next('Calling in the ships', 0.45)
    const { stage, scene } = this
    this.show(company)
    scene.add(this.water.mesh, this.life.group, this.harbor.group, stage.group, stage.fleet, stage.grounds.group, stage.smoke.mesh, this.folk.group, city.group)
    for (let share = 0; share < 1;) {
      await loading.next('Putting up the town', 0.5 + 0.12 * share)
      share = city.hasten(120)
    }
    return this
  }
  // Draws one picture with everything in it, in view or not and about already or not, so that all of it is on the chip and every kind of paint is mixed before anyone waits for it.
  private async prime(loading: Loading): Promise<void> {
    const extras = new THREE.ClippingGroup()
    extras.enabled = false
    for (const kind of SHIPS.keys()) {
      if (kind % 2 === 0) await loading.next('Calling in the ships', 0.62 + 0.01 * kind)
      extras.add(trader(kind, 1, GOODS.findIndex((good) => good.ship === kind), 0, 'NERJA').body)
    }
    for (let good = 0; good < GOODS.length; good++) extras.add(cargoMesh(good))
    extras.add(walkingCat())
    await loading.next('Mixing the paint', 0.72)
    this.scenery(0)
    const until = performance.now() + PATIENCE
    for (let round = 0, asked = -1; round < 5 && asked !== paints.asked && performance.now() < until; round++) {
      asked = paints.asked
      this.drawAll(extras)
      while (paints.owing && performance.now() < until) {
        const mixed = paints.asked - paints.owing
        await loading.next(`Mixing the paint, ${mixed} of ${paints.asked}`, 0.72 + (0.26 * mixed) / paints.asked)
        if (document.hidden) await new Promise((seen) => document.addEventListener('visibilitychange', seen, { once: true }))
      }
      await loading.next(loading.words, 0.7)
    }
    this.scenery(0)
    this.draw()
  }
  private drawAll(extras: THREE.Object3D): void {
    const [hidden, culled]: THREE.Object3D[][] = [[], []], { scene, stage } = this
    scene.add(extras)
    this.folk.rehearse()
    const walkOns = [stage.group, stage.roadside].map((group) => {
      const some = movers()
      group.add(some)
      return some
    })
    scene.updateMatrixWorld()
    for (const crowd of this.crowds) crowd.update(0, Infinity)
    scene.traverse((object) => {
      if (!object.visible) hidden.push(object)
      if (object.frustumCulled) culled.push(object)
    })
    for (const object of hidden) object.visible = true
    for (const object of culled) object.frustumCulled = false
    this.draw(true)
    for (const object of hidden) object.visible = false
    for (const object of culled) object.frustumCulled = true
    for (const object of [extras, ...walkOns]) object.removeFromParent()
  }

  // ---------------------------------------------------------------- what the port says

  // Once for each step of the port.
  show(company: Company): void {
    this.of = company
    this.stage.show(company)
  }
  // No more pictures, for there is nothing left to draw them with.
  stop(): void { void this.renderer.setAnimationLoop(null) }
  leave(id: number, fate: Fate, paid: number): void { this.stage.leave(id, fate, paid) }
  jump(): void { this.stage.jump() }

  // ---------------------------------------------------------------- the camera

  // What the close view takes in: a very wide window sees more than the nominal width, and a narrow one less, or everything in it would be tiny.
  private get close(): number { return Math.max(VIEW.height, Math.min(VIEW.width / this.camera.aspect, VIEW.most * Math.max(1, this.size.height / VIEW.strip))) }
  private get full(): number { return Math.max(FULL / this.camera.aspect, VIEW.height) }
  private get furthest(): number { return Math.min(0, Math.log(this.close / this.full) / Math.log(ZOOM.step)) }
  private goal(): Eye {
    const out = this.furthest
    this.near = this.wide ? out : clamp(this.near, out, ZOOM.most)
    const tall = this.close / ZOOM.step ** this.near, half = (tall * this.camera.aspect) / 2
    this.at.x = half * 2 >= FULL - 1e-6 ? WEST + FULL / 2 : clamp(this.at.x, WEST + half, WEST + FULL - half)
    this.at.up = tall >= REACH.high - REACH.low ? REACH.low + tall / 2 : clamp(this.at.up, REACH.low + tall / 2, REACH.high - tall / 2)
    return { x: this.at.x, up: this.low ? Math.max(this.at.up - LOW.up, REACH.low + (tall * LOW.tall) / 2) : this.at.up, tall: tall * (this.low ? LOW.tall : 1) }
  }
  private aim(): void {
    const { camera, eye } = this, { width, height } = this.size
    camera.aspect = width / height
    const distance = eye.tall * BACK, [sin, cos] = [Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)], [y, z] = [VIEW.y + eye.up * cos, VIEW.z - eye.up * sin]
    camera.position.set(eye.x, y + sin * distance, z + cos * distance)
    camera.lookAt(eye.x, y, z)
    camera.updateProjectionMatrix()
    ribs(eye.tall / (height * this.renderer.getPixelRatio()))
  }
  private get size(): { width: number; height: number } { return { width: Math.max(1, this.canvas.clientWidth), height: Math.max(1, this.canvas.clientHeight) } }
  resize(): void {
    const { width, height } = this.size
    this.sharpness.apply()
    this.renderer.setSize(width, height, false)
    unsettle()
    this.camera.aspect = width / height
    this.approach(1)
  }
  private approach(share: number): void {
    const { eye } = this, to = this.goal()
    this.moving = this.fingers.size > 0 || Math.abs(to.x - eye.x) + Math.abs(to.up - eye.up) > eye.tall * 0.002 || Math.abs(to.tall / eye.tall - 1) > 0.002
    for (const key of ['x', 'up', 'tall'] as const) eye[key] += (to[key] - eye[key]) * share
    this.aim()
    this.sky?.follow(eye)
  }
  slide(right: number, up: number): void {
    this.at.x += right * this.eye.tall
    this.at.up += up * this.eye.tall
  }
  // Nearer or further by so many steps, keeping what lies under this point of the picture where it is.
  zoom(steps: number, x = this.size.width / 2, y = this.size.height / 2): void {
    const before = this.goal(), { width, height } = this.size
    this.wide = false
    this.near = clamp(this.near + steps, this.furthest, ZOOM.most)
    this.wide = this.near <= this.furthest + 0.01
    const gained = before.tall - this.goal().tall
    this.at.x += (x / width - 0.5) * this.camera.aspect * gained
    this.at.up += (0.5 - y / height) * gained
  }
  zooms(by: number): boolean { return by > 0 ? this.near < ZOOM.most : !this.wide }
  // Where a point of the world is on the page.
  spot(at: THREE.Vector3): { x: number; y: number; within: boolean } {
    const p = at.clone().project(this.camera), box = this.canvas.getBoundingClientRect()
    return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height, within: Math.abs(p.x) < 1 && Math.abs(p.y) < 1.02 }
  }
  // The colour of the sky at the upper edge of the picture.
  get air(): string { return this.sky.air }
  // Where the sign of a part hangs.
  sign(part: number): { x: number; y: number; within: boolean } { return this.spot(new THREE.Vector3(...SIGNS[part])) }

  // ---------------------------------------------------------------- the pointer

  private under(x: number, y: number): Target | null {
    const box = this.canvas.getBoundingClientRect()
    this.raycaster.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1), this.camera)
    const { stage } = this, [hit] = this.raycaster.intersectObjects([stage.fleet, stage.group, stage.grounds.group, this.harbor.group], true).filter(({ object }) => object.visible)
    if (!hit) return null
    const ship = stage.ships.find(({ group }) => {
      for (let object: THREE.Object3D | null = hit.object; object; object = object.parent) if (object === group) return true
      return false
    })
    if (ship) return { ship }
    const part = hit.point.y > GROUND_Y + 0.012 || hit.point.z > -0.05 ? partAt(hit.point.x, hit.point.z) : -1
    return part < 0 || hit.point.y < 0.02 ? null : { part }
  }
  private listen(): void {
    const { canvas } = this, touch = () => { this.touched = performance.now() }
    for (const kind of ['pointermove', 'pointerdown', 'wheel', 'keydown']) window.addEventListener(kind, touch, { capture: true, passive: true })
    canvas.addEventListener('pointerdown', (event) => {
      this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (this.fingers.size === 1) this.dragged = 0
      canvas.setPointerCapture(event.pointerId)
      // A press on the water leaves a ripple.
      this.under(event.clientX, event.clientY)
      const hit = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
      if (hit && this.water.contains(hit.x, hit.z)) this.water.disturb(hit.x, hit.z, -0.012, 0.12)
    })
    canvas.addEventListener('pointermove', (event) => {
      const to = { x: event.clientX, y: event.clientY }, from = this.fingers.get(event.pointerId), { height } = this.size
      // A finger points at nothing until it taps.
      this.pointer = event.pointerType === 'touch' ? null : to
      if (!from) return
      this.fingers.set(event.pointerId, to)
      const right = to.x - from.x, down = to.y - from.y, [other] = [...this.fingers].filter(([id]) => id !== event.pointerId).map(([, at]) => at)
      this.dragged += Math.hypot(right, down)
      // Two of them take the view along between them, and nearer or further off as they part or meet.
      this.slide(-right / height / this.fingers.size, down / height / this.fingers.size)
      if (!other) return
      const box = canvas.getBoundingClientRect(), apart = ({ x, y }: { x: number; y: number }) => Math.max(20, Math.hypot(x - other.x, y - other.y))
      this.zoom(Math.log(apart(to) / apart(from)) / Math.log(ZOOM.step), (to.x + other.x) / 2 - box.left, (to.y + other.y) / 2 - box.top)
    })
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null
      this.hooks.onPoint(null, 0, 0)
    })
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, (event) => { this.fingers.delete(event.pointerId) })
    canvas.addEventListener('click', (event) => { if (this.dragged < 6) this.hooks.onPick(this.under(event.clientX, event.clientY), event.clientX, event.clientY) })
    canvas.addEventListener('wheel', (event) => {
      // Two fingers move the view whichever way they go. A pinch, which comes as a wheel turned with Control held, zooms.
      event.preventDefault()
      const box = canvas.getBoundingClientRect(), { height } = this.size
      if (event.ctrlKey || event.metaKey) this.zoom(-event.deltaY * (Math.abs(event.deltaY) < 50 ? 0.02 : 0.005), event.clientX - box.left, event.clientY - box.top)
      else this.slide(event.deltaX / height, -event.deltaY / height)
    }, { passive: false })
    new ResizeObserver(() => this.resize()).observe(canvas)
  }
  key(key: string): boolean {
    const [right, up] = ({ ArrowLeft: [-0.6, 0], ArrowRight: [0.6, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] } as Record<string, [number, number]>)[key] ?? [0, 0]
    if (right || up) this.slide(right, up)
    else if (key === '+' || key === '=') this.zoom(1)
    else if (key === '-') this.zoom(-1)
    else return false
    return true
  }

  // ---------------------------------------------------------------- one picture after another

  private begin(): void {
    this.fx.enabled = true
    this.stage.onPaid = (ship, paid, fate) => {
      if (paid > 0) this.fx.earn(ship.deck, paid * 1000, said(ship, fate))
      else this.fx.missed(ship.deck, fate === 'gone' ? 'Turned away' : `Lost $${count(-paid * 1000)}`, fate === 'gone' ? 'too many ships waiting' : said(ship, fate))
    }
    this.listen()
    this.last = performance.now()
    void this.renderer.setAnimationLoop((now) => this.frame(now))
  }
  private frame(now: number): void {
    const elapsed = (now - this.last) / 1000, fixed = Number(this.hooks.query.get('pictures'))
    const rate = this.moving ? 60 : fixed || pictures({ moving: false, touched: (now - this.touched) / 1000 }, this.hooks.power())
    if (elapsed < 1 / rate - 0.002 || document.hidden) return
    this.last = now
    // The last picture broke off with an error. That has been told by now, and what is on the stage only acts out the numbers: it is put in order from them, or the same would
    // stop every picture from here on.
    if (this.broken) this.stage.again()
    this.broken = true
    const began = performance.now()
    this.scenery(Math.min(elapsed, 0.1))
    this.fx.frame(elapsed)
    this.approach(this.calm ? 1 : 1 - Math.exp(-elapsed * 6.5))
    this.look()
    this.draw()
    this.hooks.onFrame()
    this.broken = false
    if (rate === 30) this.sharpness.frame(elapsed, (performance.now() - began) / 1000)
  }
  private look(): void {
    if (!this.pointer || this.fingers.size || (this.pointer === this.looked && ++this.waited <= 4)) return
    this.looked = this.pointer
    this.waited = 0
    const target = this.under(this.pointer.x, this.pointer.y)
    this.canvas.style.cursor = target ? 'pointer' : this.wide ? 'default' : 'grab'
    this.hooks.onPoint(target, this.pointer.x, this.pointer.y)
  }
  private draw(all = false): void {
    const { scene, camera, eye, sky } = this
    scene.updateMatrixWorld()
    if (!all) for (const crowd of this.crowds) crowd.update(eye.x, (eye.tall * camera.aspect) / 2)
    if (this.hooks.light || this.hooks.query.has('flat')) {
      const now = performance.now()
      if (all || now - this.shadowed > LIGHTER.stale) {
        sky.sun.shadow.needsUpdate = true
        this.shadowed = now
      }
      return void this.renderer.render(scene, camera)
    }
    this.shading.draw(eye, sky.sun, { all, racing: false, strained: this.sharpness.strained })
  }
  private scenery(dt: number): void {
    const { eye, camera, water, harbor, stage, sky, art } = this, { query } = this.hooks, { town } = harbor
    this.time += dt
    const played = (this.of.beats * BEAT) / 1000
    const weather = (query.get('weather') as WeatherName | null) ?? forecast(played, 'sunbelt', 0), hour = query.has('hour') ? Number(query.get('hour')) % 24 : hourAt(played)
    const span = eye.tall * camera.aspect
    sky.update(dt, hour, WEATHERS[weather], { x: eye.x, span, tall: eye.tall }, water, 'sunbelt', art, this.fresh)
    this.fresh = false
    const storm = sky.weather.gloom > 0.5
    if (this.time > this.ripple) {
      this.ripple = this.time + (storm ? 0.08 : 0.5 + Math.random() * 1.5)
      water.disturb(BLOCK.x0 + 0.5 + Math.random() * (BLOCK.x1 - BLOCK.x0 - 1), 0.1 + Math.random() * 0.95, (Math.random() - 0.5) * (storm ? 0.05 : 0.02), 0.2)
    }
    water.update(dt)
    stage.update(dt)
    stage.draw(dt)
    water.dredge(DEPTH)
    harbor.dredge(DEPTH)
    harbor.far.visible = this.overlooks(BANK.shore, 0.4)
    this.life.update(dt, sky.night)
    town.update(dt)
    city.update(dt, (x, z) => water.height(x, z))
    const { blocks } = stage.stacks, state = city.state && stage.grounds.state, wet = weather === 'rain' || weather === 'storm', half = span / 2 + 0.6
    this.folk.update(dt, {
      state: state && `${blocks}|${city.state}|${state}`, roots: [harbor.group, stage.grounds.group, city.group],
      lie: {
        level: (x, z) => (x > TERMINAL_X1 ? townLevel(true, x, z) : z < BLOCK.z0 ? 0.34 : GROUND_Y),
        road: (x, z) => (x > TERMINAL_X1 ? z > ROAD.z0 && z < ROAD.z1 : x > TERMINAL_X0 && z > -0.86 && z < -0.24),
        taken: (x, z) => z < -0.8 && z > -1.54 && blocks.some((block) => Math.abs(blockCenter(block) - x) < YARD_SIZE.x / 2 + 0.03),
        steps: townSteps(true),
      },
      skip: (object) => object === harbor.far || !!object.userData.cat || object.userData.item?.kind === 'cats' || object.userData.item?.kind === 'boats',
      terminal: { roadClear: (x0, x1, seconds) => stage.roadClear(x0, x1, seconds), worked: [], yard: { blocks: [], slotPos: () => new THREE.Vector3(), colX: () => 0, height: () => 0, wanted: () => false } },
      strays: city.strays, crowd: Math.round(city.draw * (1 - sky.night * 0.65) * (wet ? 0.3 : 1)), from: eye.x - half, to: eye.x + half,
    })
    // The plain lighthouse makes way for the town's own.
    if (town.light) {
      const own = city.has('farola')
      town.light.visible = town.lamp.visible = !own
      town.beam.group.position.copy(own ? city.lantern : town.lamp.position)
    }
    town.beam.update(dt)
    town.lamp.rotation.y += dt * 0.9
    for (const spinner of town.spinners) spinner.object.rotation.z += dt * spinner.speed
    for (const { object, x, z: at, span: long } of [...harbor.floaters, ...town.floaters]) {
      const z = at + (object.parent?.position.z ?? 0)
      object.position.set(x, water.height(x, z), at)
      object.rotation.z = Math.atan2(water.height(x + long, z) - water.height(x - long, z), long * 2)
    }
  }
  private readonly edge = new THREE.Vector3()
  // Whether the lower edge of the picture takes in what stands so high at such a depth.
  private overlooks(z: number, high: number): boolean {
    const { edge, camera } = this
    edge.set(0, -1, 0.5).unproject(camera).sub(camera.position)
    return camera.position.z + (edge.z * (high - camera.position.y)) / edge.y > z
  }
}
