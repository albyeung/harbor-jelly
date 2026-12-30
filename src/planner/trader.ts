// A ship of the new game as she is seen: where she lies, how she moves, and what stands on her deck. What she carries and when she comes and goes is the port's to say (`sim/port.ts`);
// here she only acts it out, and may be some seconds behind.
import * as THREE from 'three/webgpu'
import { BOX, QUAY_TOP, cyl, discard, smooth, stretch } from '../kit'
import { CARGO_FROM, LOOSE, heap } from '../models/cargo'
import { slotAt, trader, type TraderBody } from '../models/traders'
import { GOODS } from '../sim/balance/goods'
import { Stock } from '../sim/boxes'
import type { Pick } from '../sim/crane'
import { BERTH_X, BOLLARDS, LANE_Z, OFF_EAST, OFF_WEST, bollardNear, deckOf } from '../sim/layout'
import { berthZ } from '../sim/ship'
import { C, FINISH } from '../style'
import type { Water } from '../water'

// `wait` at anchor or on the way there, `come` along the lane to her berth, `berth` sliding in, `work` alongside, `cast` sliding out, `go` off to sea.
export type Way = 'wait' | 'come' | 'berth' | 'work' | 'cast' | 'go'
const PACE = { most: 1.1, gather: 0.24, brake: 0.42, side: 3.6 } // How fast she sails at the most, how she gathers way and loses it, and how long she takes to or from the quay.
const RIDE = 0.05 // How much higher an empty ship rides than a full one, for each unit of her beam.

export class Trader {
  readonly group = new THREE.Group()
  readonly made: TraderBody
  way: Way = 'wait'
  x = OFF_WEST - 1
  z = LANE_Z
  speed = 0
  berth = -1
  anchor = 0
  // What is on her: units of the good she brings or, once those are off, of the one she takes.
  good = -1
  cols: number[] = []
  // Taken on by a tractor or a crane, and not yet on her deck.
  promised = 0
  takes = -1 // The good she is to leave with, and the one she came with.
  brings = -1
  fill = 0 // How full a ship is that has no units to count, from 0 to 1.
  leaving = -1 // Seconds since the port let her go, or below nothing.
  lag = 0 // Units the port is ahead of what is seen on her.
  mendAt = 0
  settled = 0 // Seconds alongside.
  hurried = 0 // Seconds for which somebody has wanted her berth, since the port let her go.
  onto = false // Whether she is being loaded by now.
  // What a crane wants to know of a ship. Nothing here is ever a rush job.
  readonly call = { cargo: 'goods' as const }
  private readonly stock: Stock | null
  private readonly heaps: THREE.Mesh[] = []
  private heaped = -1
  private stale = true
  private clock = 0
  private shown = false
  private tilt = { heave: 0, pitch: 0, roll: 0 }
  private moved = 0
  private readonly radar: THREE.Object3D | null
  private readonly stack: THREE.Vector3
  private readonly lines = [0, 1].map(() => {
    const line = cyl(0.004, 0.004, 1, C.rope, 0, 0, 0, 6)
    line.castShadow = line.visible = false
    return line
  })
  private readonly plate = document.createElement('canvas')
  private readonly name: THREE.CanvasTexture
  private readonly board: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>

  // Hulls of the same `form` differ in nothing but the name on them.
  static form(kind: number, size: number, look: number, line: number): string { return [kind, size, GOODS[look]?.ship === 0 ? look : '', line].join() }
  readonly form: string

  constructor(public id: number, readonly kind: number, readonly size: number, look: number, line: number, name: string, private readonly water: Water) {
    this.form = Trader.form(kind, size, look, line)
    this.made = trader(kind, size, look, line, name)
    const { spec, body, berths } = this.made
    this.radar = body.getObjectByName('radar') ?? null
    this.stack = new THREE.Vector3().fromArray(body.userData.stack as number[])
    this.cols = Array<number>(berths.xs.length * berths.rows).fill(0)
    this.stock = this.cols.length ? new Stock(this.cols.length * berths.tiers) : null
    if (this.stock) this.group.add(this.stock.mesh)
    this.group.add(body, ...this.lines)
    this.plate.width = 1024
    this.plate.height = 96
    this.name = new THREE.CanvasTexture(this.plate)
    this.name.colorSpace = THREE.SRGBColorSpace
    this.name.anisotropy = 8
    this.paint(name)
    const width = Math.min(1.28, spec.length * 0.5)
    const plate = this.board = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.094), new THREE.MeshStandardMaterial({ map: this.name, alphaTest: 0.5, roughness: FINISH.hull }))
    plate.position.set(-spec.length * 0.04, spec.freeboard * 0.5, spec.beam / 2 + Math.min(spec.beam, spec.freeboard) * 0.12 + 0.0015)
    this.group.add(plate)
    this.group.visible = false
  }
  private paint(name: string): void {
    const ctx = this.plate.getContext('2d')!
    ctx.clearRect(0, 0, 1024, 96)
    ctx.fillStyle = this.made.ink
    ctx.font = '800 84px "Helvetica Neue", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.letterSpacing = '10px'
    ctx.fillText(name, 512, 52, 696) // As wide as the hull keeps clear for it (`named` in `models/ships.ts`).
    this.name.needsUpdate = true
  }
  // Sends her out again as another ship. A hull is used over and over, for what is made with it would otherwise pile up, day after day.
  rename(id: number, name: string): void {
    this.id = id
    this.paint(name)
    this.cols.fill(0)
    this.good = this.takes = this.brings = this.berth = this.leaving = -1
    this.promised = this.fill = this.lag = this.mendAt = this.settled = this.hurried = this.anchor = 0
    this.onto = false
    this.stale = true
    this.put('wait', OFF_WEST - 1)
    if (this.made.ramp) this.made.ramp.userData.down = 0
  }
  dispose(): void {
    for (const own of [this.board, ...this.lines, this.stock?.mesh]) own?.geometry.dispose()
    discard(this.group, true)
    this.board.material.dispose()
    this.name.dispose()
  }

  get length(): number { return this.made.spec.length }
  get beam(): number { return this.made.spec.beam }
  get berthX(): number { return BERTH_X[this.berth] }
  // Units she has room for: 0 for a ship that is filled through a pipe.
  get room(): number { return this.cols.length * this.made.berths.tiers }
  get aboard(): number { return this.cols.reduce((sum, n) => sum + n, 0) }
  get share(): number { return this.room ? this.aboard / this.room : this.fill }
  get loose(): boolean { return this.good >= 0 && !!this.made.berths.hold && !!LOOSE[GOODS[this.good].id] }
  get deck(): THREE.Vector3 { return new THREE.Vector3(this.x, deckOf(this.made.spec) + 0.3, this.z) }
  get out(): boolean { return this.way === 'go' && this.x >= OFF_EAST + 1 }
  // Whether she takes up the lane: not while she lies at anchor or alongside.
  get under(): boolean { return this.way !== 'work' && (this.way !== 'wait' || this.speed > 0.02) }
  get exhaust(): THREE.Vector3 | null {
    return this.group.visible && this.under && this.speed < 1 ? this.group.localToWorld(this.stack.clone()) : null
  }

  // ---- what is on her

  // So many units of a good, spread as evenly over her deck as they go.
  lade(good: number, units: number): void {
    this.good = good
    this.cols.fill(0)
    const { rows } = this.made.berths, order = this.cols.map((_, k) => k).sort((a, b) => ((a * 7) % this.cols.length) - ((b * 7) % this.cols.length))
    for (let left = Math.min(units, this.room), k = 0; left > 0; k++, left--) this.cols[(this.loose ? k % this.cols.length : order[k % order.length] ?? rows)]++
    this.stale = true
  }
  // One unit more or less, somewhere no crane is at.
  nudge(by: 1 | -1, busy: (col: number) => boolean): void {
    const { tiers } = this.made.berths
    let best = -1
    this.cols.forEach((n, col) => {
      if (busy(col) || (by > 0 ? n >= tiers : n <= 0)) return
      if (best < 0 || (by > 0 ? n < this.cols[best] : n > this.cols[best])) best = col
    })
    if (best < 0) return
    this.cols[best] += by
    this.stale = true
  }
  colX(col: number): number { return this.berthX + this.made.berths.xs[Math.floor(col / this.made.berths.rows)] }
  // The fullest stack a crane can get at, or the emptiest.
  seek(loading: boolean, reach: (x: number) => boolean, from: number, to: number): number | null {
    const { tiers, rows, xs } = this.made.berths, [a, b] = [Math.round(from * xs.length) * rows, Math.round(to * xs.length) * rows]
    let best: number | null = null
    for (let col = a; col < b; col++) {
      const n = this.cols[col]
      if ((loading ? n >= tiers : n <= 0) || !reach(this.colX(col))) continue
      if (best === null || (loading ? n < this.cols[best] : n > this.cols[best])) best = col
    }
    return best
  }
  pick(col: number, count: number, loading: boolean): Pick[] { return [{ col, count: Math.min(count, loading ? this.made.berths.tiers - this.cols[col] : this.cols[col]) }] }

  private spot(col: number, tier: number): THREE.Vector3 {
    const { berths } = this.made, at = slotAt(berths, col, tier)
    // What is loose has no storeys: a grab goes down to the top of the heap.
    if (this.loose) at.y = berths.floor + berths.hold!.high * 1.5 * this.heapOf(col) + BOX.h * 0.2
    return at.set(this.x + at.x, this.water.level + this.ride + at.y, this.z + at.z)
  }
  private heapOf(col: number): number {
    const { rows, tiers } = this.made.berths, first = Math.floor(col / rows) * rows
    return this.cols.slice(first, first + rows).reduce((sum, n) => sum + n, 0) / (rows * tiers)
  }
  get ride(): number { return RIDE * this.beam * (1 - this.share) }
  get bob(): number { return this.tilt.heave - this.water.level }
  topPos(col: number): THREE.Vector3 { return this.spot(col, Math.max(0, this.cols[col] - 1)) }
  freePos(col: number): THREE.Vector3 { return this.spot(col, this.cols[col]) }
  takeImports(col: number, count: number): number[] {
    this.cols[col] = Math.max(0, this.cols[col] - count)
    this.stale = true
    return Array<number>(count).fill(CARGO_FROM + this.good)
  }
  placeExports(col: number, colors: number[]): void {
    this.good = colors[0] - CARGO_FROM
    this.cols[col] = Math.min(this.made.berths.tiers, this.cols[col] + colors.length)
    this.promised = Math.max(0, this.promised - colors.length)
    this.stale = true
  }

  // ---- how she moves

  put(way: Way, x: number, z = way === 'work' ? berthZ(this.made.spec) : LANE_Z): void {
    this.way = way
    this.x = x
    this.z = z
    this.speed = this.clock = this.settled = 0
    this.shown = false
  }
  turn(way: Way): void {
    this.way = way
    this.clock = 0
  }
  // `clear` is how far along the lane she may go before she would come up behind another, and `lane` where she keeps in it.
  move(dt: number, clear: number, lane: number, hurry: number): void {
    const was = this.x
    if (this.way === 'berth' || this.way === 'cast') {
      this.clock += dt * hurry
      const [quay, share] = [berthZ(this.made.spec), smooth(this.clock / PACE.side)]
      this.z = this.way === 'berth' ? LANE_Z + (quay - LANE_Z) * share : quay + (LANE_Z - quay) * share
      if (this.clock >= PACE.side) this.turn(this.way === 'berth' ? 'work' : 'go')
    } else if (this.way === 'work') this.settled += dt
    else {
      const to = Math.min(clear, this.way === 'come' ? this.berthX : this.way === 'go' ? OFF_EAST + 2 : this.anchor), left = Math.max(0, to - this.x)
      // No faster than she can still stop from.
      const most = Math.min(PACE.most * hurry, Math.sqrt(2 * PACE.brake * hurry * left))
      this.speed = most < this.speed ? most : Math.min(most, this.speed + PACE.gather * hurry * dt)
      this.x = left < 0.004 ? Math.max(this.x, Math.min(to, this.x + left)) : this.x + Math.min(left, Math.max(this.speed, 0.02) * dt)
      this.z += (lane - this.z) * Math.min(1, dt * 0.8)
      if (this.way === 'come' && this.berthX - this.x < 0.005) {
        this.x = this.berthX
        this.speed = 0
        this.turn('berth')
      }
    }
    this.moved = dt > 0 ? (this.x - was) / dt : 0
  }

  // Puts her on the water, once for each picture.
  show(dt: number): void {
    this.group.visible = this.x > OFF_WEST - 0.6 && this.x < OFF_EAST + 0.6
    if (!this.group.visible) return
    if (this.stale) this.draw()
    if (this.radar) this.radar.rotation.y += dt * 2.5
    const { x, z } = this, half = this.length / 2 - 0.15, side = this.beam * 0.45
    const h = (dx: number, dz: number) => this.water.height(x + dx, z + dz)
    const [hb, hs, hp, hq] = [h(half, 0), h(-half, 0), h(0, side), h(0, -side)], ease = this.shown ? Math.min(1, dt * 4) : 1
    this.tilt.heave += ((hb + hs + hp + hq) / 4 - this.tilt.heave) * ease
    this.tilt.pitch += (Math.atan2(hb - hs, half * 2) - this.tilt.pitch) * ease
    this.tilt.roll += (Math.atan2(hp - hq, side * 2) * 0.5 - this.tilt.roll) * ease
    this.group.position.set(x, this.tilt.heave + this.ride, z)
    this.group.rotation.set(this.tilt.roll, 0, this.tilt.pitch, 'YXZ')
    if (this.shown && this.moved > 0.01) {
      this.water.disturb(x + half, z, 0.2 * this.moved * dt, 0.14)
      this.water.disturb(x - half, z, -0.2 * this.moved * dt, 0.14)
    }
    this.shown = true
    const { ramp } = this.made
    if (ramp) {
      // Up at sea, and down onto the quay behind her while she is worked.
      const down = this.way === 'work' ? 1 : 0, now = (ramp.userData.down ?? 0) as number, next = now + Math.sign(down - now) * Math.min(Math.abs(down - now), dt * 0.5)
      ramp.userData.down = next
      ramp.rotation.set(0, -0.95 * smooth(next), -1.35 + 1.5 * smooth(next), 'YXZ')
    }
    this.group.updateMatrixWorld(true)
    const end = this.length / 2, fast = this.way === 'work'
    this.lines.forEach((line, bow) => {
      line.visible = fast
      if (!fast) return
      const from = new THREE.Vector3(bow ? end - 0.22 : -end + 0.04, deckOf(this.made.spec) + (bow ? 0.03 : 0), -this.beam * (bow ? 0.12 : 0.36))
      stretch(line, from, this.group.worldToLocal(new THREE.Vector3(bollardNear(x + (bow ? end + 0.2 : -end - 0.3)), QUAY_TOP + 0.03, BOLLARDS.z)))
    })
  }
  private draw(): void {
    this.stale = false
    if (!this.stock) return
    const { berths } = this.made, { loose, good } = this
    if (this.heaped !== (loose ? good : -1)) {
      for (const one of this.heaps.splice(0)) one.removeFromParent()
      this.heaped = loose ? good : -1
      if (loose) for (const x of berths.xs) {
        const one = heap(good)
        one.position.set(x, berths.floor, 0)
        this.group.add(one)
        this.heaps.push(one)
      }
    }
    this.heaps.forEach((one, k) => {
      const full = this.heapOf(k * berths.rows)
      one.visible = full > 0
      one.scale.set(berths.hold!.wide, Math.max(0.01, berths.hold!.high * 1.5 * full), berths.hold!.deep)
    })
    this.stock.redraw((add) => {
      if (!loose) this.cols.forEach((n, col) => { for (let tier = 0; tier < n; tier++) add(CARGO_FROM + good, slotAt(berths, col, tier)) })
    })
  }
}
