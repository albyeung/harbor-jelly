// What lies on the port's ground, stack by stack, as it is seen: each lot of `LOTS` has blocks in the original's yard, and a stack holds one good. How much lies there is the port's to say;
// tractors, lorries and yard cranes bring the stacks to it.
import * as THREE from 'three/webgpu'
import { BOX } from '../kit'
import { CARGO_FROM } from '../models/cargo'
import { COLD, LOTS, SHEDS, YARD_PART, type LotId } from '../models/parts'
import { GOODS } from '../sim/balance/goods'
import { Stock } from '../sim/boxes'
import { GROUND_Y } from '../sim/layout'
import { BLOCK_PITCH, YARD as PLAN } from '../sim/yard'

// One place on the ground. `coming` and `going` are units promised to it and away from it.
export interface Slot { lot: LotId; block: number; x: number; z: number; good: number; height: number; coming: number; going: number }
export const LOT_IDS = Object.keys(LOTS) as LotId[]
// Nothing is set down on top of these.
const TALL = new Set(['cars', 'tractors', 'motorbikes', 'turbines', 'boats', 'engines'])
export const tiersOf = (good: number, lot: LotId): number => TALL.has(GOODS[good].id) ? 1 : LOTS[lot].tiers
// Where a good is kept, or null for what runs through pipes.
export const lotOf = (good: number): LotId | null => {
  const { need, ship } = GOODS[good]
  return ship === 0 ? null : need[YARD_PART] ? 'yard' : need[SHEDS] ? 'sheds' : need[COLD] ? 'cold' : 'vault'
}

export class Stacks {
  readonly slots: Slot[] = []
  readonly blocks: number[] = []
  private readonly stock: Stock
  private stale = true

  constructor() {
    let most = 0
    for (const lot of LOT_IDS) for (const block of LOTS[lot].blocks) for (let col = 0; col < PLAN.blockCols; col++) for (let row = 0; row < LOTS[lot].rows; row++) {
      this.slots.push({ lot, block, x: PLAN.x0 + block * BLOCK_PITCH + col * PLAN.colPitch, z: PLAN.rowZ0 - row * PLAN.rowPitch, good: -1, height: 0, coming: 0, going: 0 })
      most += LOTS[lot].tiers
    }
    this.stock = new Stock(most)
  }
  get mesh(): THREE.InstancedMesh { return this.stock.mesh }
  // The blocks that are open, of every lot.
  open(blocks: number[]): void { this.blocks.splice(0, Infinity, ...blocks) }
  private *in(lot: LotId): Generator<Slot> { for (const slot of this.slots) if (slot.lot === lot && this.blocks.includes(slot.block)) yield slot }

  // How many stacks a lot has now, and how many units of each good lie on it or are on their way there.
  size(lot: LotId): number { return [...this.in(lot)].length }
  count(good: number): number {
    let n = 0
    for (const slot of this.slots) if (slot.good === good) n += slot.height + slot.coming - slot.going
    return n
  }
  // A place for so many units of a good, near `x`, that `ok` says can be got at: on its own kind where they fit, or on bare ground.
  room(good: number, count: number, x: number, ok: (slot: Slot) => boolean): Slot | null {
    const lot = lotOf(good)!, most = tiersOf(good, lot)
    let best: Slot | null = null, least = Infinity
    for (const slot of this.in(lot)) {
      const bare = !slot.height && !slot.coming && !slot.going
      if (!(bare || (slot.good === good && slot.height + slot.coming + count <= most)) || !ok(slot)) continue
      const cost = Math.abs(slot.x - x) + (bare ? 0.6 : 0) - slot.z * 0.05
      if (cost < least) [best, least] = [slot, cost]
    }
    return best
  }
  // A stack to take so many units of a good from, or fewer.
  find(good: number, x: number, ok: (slot: Slot) => boolean): Slot | null {
    let best: Slot | null = null, least = Infinity
    for (const slot of this.slots) {
      if (slot.good !== good || slot.height - slot.going <= 0 || slot.coming || !ok(slot)) continue
      const cost = Math.abs(slot.x - x) - (slot.height - slot.going) * 0.3
      if (cost < least) [best, least] = [slot, cost]
    }
    return best
  }
  // The middle of the unit at that height.
  at(slot: Slot, tier: number): THREE.Vector3 { return new THREE.Vector3(slot.x, GROUND_Y + BOX.h * (tier + 0.5), slot.z) }
  add(slot: Slot, good: number, count: number): void {
    slot.good = good
    slot.height = Math.min(tiersOf(good, slot.lot), slot.height + count)
    this.stale = true
  }
  take(slot: Slot, count: number): void {
    slot.height = Math.max(0, slot.height - count)
    this.stale = true
  }
  // Clears a lot of all that nobody is on the way for, and sets out so many units of each good.
  lay(lot: LotId, wanted: Map<number, number>): void {
    const free = [...this.in(lot)].sort((a, b) => b.z - a.z || a.x - b.x)
    for (const slot of this.slots) if (slot.lot === lot) Object.assign(slot, { good: -1, height: 0, coming: 0, going: 0 })
    for (const [good, units] of wanted) for (let left = units, most = tiersOf(good, lot); left > 0 && free.length; left -= most) this.add(free.shift()!, good, Math.min(left, most))
    this.stale = true
  }
  // One unit more or less of a good, where nobody is at work.
  nudge(good: number, by: 1 | -1, ok: (slot: Slot) => boolean): void {
    const quiet = (slot: Slot) => !slot.coming && !slot.going && ok(slot)
    const slot = by > 0 ? this.room(good, 1, 0, quiet) : this.slots.filter((one) => one.good === good && one.height > 0 && quiet(one)).sort((a, b) => a.height - b.height)[0]
    if (!slot) return
    if (by > 0) this.add(slot, good, 1)
    else this.take(slot, 1)
  }
  show(): void {
    if (!this.stale) return
    this.stale = false
    this.stock.redraw((add) => { for (const slot of this.slots) for (let tier = 0; tier < slot.height; tier++) add(CARGO_FROM + slot.good, this.at(slot, tier)) })
  }
}
