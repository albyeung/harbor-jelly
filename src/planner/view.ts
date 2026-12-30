// The live port in the strip: Málaga as the original game has it, sea, sky, town and all, with the ships and the land side of `stage.ts` in it. This is only a picture. What happens in the port is
// for `sim/port.ts` to say, four times a second and drawn or not (`main.ts`); here it is drawn, as often as `pace.ts` says and never while nobody can see it.
import * as THREE from 'three/webgpu'
import { city } from '../city'
import { Crowd, STAND_IN } from '../crowd'
import { Folk } from '../folk'
import { Fx } from '../fx'
import { SMALL } from '../gleam'
import { buildHarbor, countryOf, type Harbor } from '../harbor'
import { ARROWS, BACK, Lens, REACH, ZOOM, pinched } from '../lens'
import { Life } from '../life'
import type { Loading } from '../loading'
import { artOf } from '../malaga/art'
import '../matte'
import { cargoMesh } from '../models/cargo'
import { SIGNS, lots, partAt } from '../models/parts'
import { trader } from '../models/traders'
import { pictures, type Power } from '../pace'
import { prepare } from '../ready'
import { rehearse } from '../rehearsal'
import { BANK } from '../seabed'
import { Shading, type Eye } from '../shading'
import { Sharpness } from '../sharpness'
import { GOODS } from '../sim/balance/goods'
import { SHIPS } from '../sim/balance/ships'
import { LEVELS, LEVEL_KINDS, furnish } from '../sim/city'
import { hourAt } from '../sim/clock'
import { BEAT, type Company } from '../sim/company'
import { Game } from '../sim/game'
import { GROUND_Y } from '../sim/layout'
import type { Fate } from '../sim/port'
import { Sky, WEATHERS, forecast, type WeatherName } from '../sky'
import { unsettle } from '../steady'
import { C } from '../style'
import { Water } from '../water'
import { Stage } from './stage'
import type { Trader } from './trader'

// Where along the quay the view opens, and the height of the picture from which it takes in more.
const VIEW = { x: -3.4, strip: 420 }
const LOW = { tall: 1.16, up: 0.1 } // How much more the picture takes in under the planner, and how much lower it looks.
const DEPTH = 3 // How deep the channel looks. Málaga's is deep from the start.
// The light way: how many pixels to a point of the page at most, how much smaller the picture of the shadows is each way, and how many milliseconds one serves.
const LIGHTER = { pixels: 2, shadow: 0.5, stale: 110 }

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
  private readonly lens: Lens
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
  // Under the planner the picture is low and wide: it takes in a little more, and most of that is water.
  low = false
  private wide = false
  private broken = false // Whether the picture under way has not come to its end.
  // Every finger or button that is down on the port, and where.
  private readonly fingers = new Map<number, { x: number; y: number }>()
  private dragged = 0
  private pointer: { x: number; y: number } | null = null
  private looked: { x: number; y: number } | null = null
  private waited = 0
  private touched = performance.now()
  private last = performance.now()
  private fresh = true
  private shadowed = 0
  private of!: Company
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // `canvas` is laid out by the page; the picture is as large as it is.
  static async open(canvas: HTMLCanvasElement, layers: { fx: HTMLElement; spent: HTMLElement; status: HTMLElement; purse: () => HTMLElement }, company: Company, hooks: Hooks, loading: Loading): Promise<View> {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: hooks.webgl })
    const scene = await prepare(renderer)
    renderer.onDeviceLost = () => hooks.onLost()
    const view = await new View(renderer, scene, canvas, layers, hooks).build(company, loading)
    await view.prime(loading)
    view.begin()
    return view
  }
  private constructor(private readonly renderer: THREE.WebGPURenderer, private readonly scene: THREE.Scene, private readonly canvas: HTMLCanvasElement, layers: { fx: HTMLElement; spent: HTMLElement; status: HTMLElement; purse: () => HTMLElement }, private readonly hooks: Hooks) {
    const { query } = hooks
    this.lens = new Lens(renderer, () => this.size, 1, VIEW.strip)
    const { camera, at } = this.lens
    this.sharpness = new Sharpness(renderer, () => this.resize(), query.has('sharp') ? Number(query.get('sharp')) : null, hooks.light ? LIGHTER.pixels : undefined)
    this.sky = new Sky(scene, camera)
    if (hooks.light) this.sky.sun.shadow.mapSize.multiplyScalar(LIGHTER.shadow)
    this.shading = new Shading(renderer, scene, camera, BACK)
    this.water = new Water(this.art?.water)
    this.life = new Life(this.art)
    this.stage = new Stage(this.water)
    this.crowds = [this.life.group, this.stage.group, this.stage.roadside].map((group) => new Crowd(group))
    this.fx = new Fx(camera, layers.fx, layers.spent, layers.status, layers.purse, canvas, CELEBRATED)
    this.raycaster.layers.enable(STAND_IN)
    this.raycaster.layers.enable(SMALL)
    if (query.has('zoom')) this.lens.near = Math.log(Number(query.get('zoom'))) / Math.log(ZOOM.step)
    at.x = Number(query.get('x') ?? VIEW.x)
    if (query.has('up')) at.up += Number(query.get('up'))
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
      furnish(town)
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
  private async prime(loading: Loading): Promise<void> {
    const { scene, folk, crowds, stage } = this, extras: THREE.Object3D[] = []
    for (const kind of SHIPS.keys()) {
      if (kind % 2 === 0) await loading.next('Calling in the ships', 0.62 + 0.01 * kind)
      extras.push(trader(kind, 1, GOODS.findIndex((good) => good.ship === kind), 0, 'NERJA').body)
    }
    for (let good = 0; good < GOODS.length; good++) extras.push(cargoMesh(good))
    await loading.next('Mixing the paint', 0.72)
    this.scenery(0)
    await rehearse(loading, { scene, folk, crowds, busy: [stage.group, stage.roadside], extras, draw: () => this.draw(true) })
    this.scenery(0)
    this.draw()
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

  private goal(): Eye {
    const own = this.lens.own(this.wide)
    return this.low ? { x: own.x, up: Math.max(own.up - LOW.up, REACH.low + (own.tall * LOW.tall) / 2), tall: own.tall * LOW.tall } : own
  }
  private get size(): { width: number; height: number } { return { width: Math.max(1, this.canvas.clientWidth), height: Math.max(1, this.canvas.clientHeight) } }
  resize(): void {
    const { width, height } = this.size
    this.sharpness.apply()
    this.renderer.setSize(width, height, false)
    unsettle()
    this.lens.camera.aspect = width / height
    this.approach(1)
  }
  private approach(share: number): void {
    this.lens.approach(this.goal(), share, this.fingers.size > 0)
    this.sky?.follow(this.lens.eye)
  }
  slide(right: number, up: number): void {
    const { at, eye } = this.lens
    at.x += right * eye.tall
    at.up += up * eye.tall
  }
  // Nearer or further by so many steps, keeping what lies under this point of the picture where it is.
  zoom(steps: number, x = this.size.width / 2, y = this.size.height / 2): void {
    const before = this.goal().tall
    this.wide = this.lens.step(steps)
    this.lens.keep(this.lens.at, before - this.goal().tall, x, y)
  }
  zooms(by: number): boolean { return by > 0 ? this.lens.near < ZOOM.most : !this.wide }
  // Where a point of the world is on the page.
  spot(at: THREE.Vector3): { x: number; y: number; within: boolean } {
    const p = at.clone().project(this.lens.camera), box = this.canvas.getBoundingClientRect()
    return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height, within: Math.abs(p.x) < 1 && Math.abs(p.y) < 1.02 }
  }
  // The colour of the sky at the upper edge of the picture.
  get air(): string { return this.sky.air }
  // Where the sign of a part hangs.
  sign(part: number): { x: number; y: number; within: boolean } { return this.spot(new THREE.Vector3(...SIGNS[part])) }

  // ---------------------------------------------------------------- the pointer

  private under(x: number, y: number): Target | null {
    const box = this.canvas.getBoundingClientRect()
    this.raycaster.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1), this.lens.camera)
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
      event.preventDefault()
      const box = canvas.getBoundingClientRect(), { height } = this.size, steps = pinched(event)
      if (steps !== null) this.zoom(steps, event.clientX - box.left, event.clientY - box.top)
      else this.slide(event.deltaX / height, -event.deltaY / height)
    }, { passive: false })
    new ResizeObserver(() => this.resize()).observe(canvas)
  }
  key(key: string): boolean {
    const way = ARROWS[key]
    if (way) this.slide(...way)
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
    const elapsed = (now - this.last) / 1000, { moving } = this.lens
    const rate = (!moving && Number(this.hooks.query.get('pictures'))) || pictures({ moving, touched: (now - this.touched) / 1000 }, this.hooks.power())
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
    const { scene, sky, lens } = this, { camera, eye } = lens
    scene.updateMatrixWorld()
    if (!all) for (const crowd of this.crowds) crowd.update(eye.x, lens.span / 2)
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
    const { lens, water, harbor, stage, sky, art } = this, { query } = this.hooks
    const played = (this.of.beats * BEAT) / 1000
    const weather = (query.get('weather') as WeatherName | null) ?? forecast(played, 'sunbelt', 0), hour = query.has('hour') ? Number(query.get('hour')) % 24 : hourAt(played)
    const view = { x: lens.eye.x, span: lens.span, tall: lens.eye.tall }
    sky.update(dt, hour, WEATHERS[weather], view, water, 'sunbelt', art, this.fresh)
    this.fresh = false
    water.stir(dt, sky.weather.gloom > 0.5)
    water.update(dt)
    stage.update(dt)
    stage.draw(dt)
    water.dredge(DEPTH)
    harbor.dredge(DEPTH)
    harbor.far.visible = lens.overlooks(BANK.shore, 0.4)
    this.life.update(dt, sky.night)
    city.update(dt, (x, z) => water.height(x, z))
    harbor.update(dt, water, city.has('farola') ? city.lantern : null)
    const { blocks } = stage.stacks, state = city.state && stage.grounds.state
    this.folk.update(dt, {
      state: state && `${blocks}|${city.state}|${state}`, roots: [harbor.group, stage.grounds.group, city.group], far: harbor.far, blocks, own: true,
      terminal: { roadClear: (x0, x1, seconds) => stage.roadClear(x0, x1, seconds), worked: [], yard: { blocks: [], slotPos: () => new THREE.Vector3(), colX: () => 0, height: () => 0, wanted: () => false } },
      strays: city.strays, draw: city.draw, night: sky.night, wet: weather === 'rain' || weather === 'storm', view,
    })
  }
}
