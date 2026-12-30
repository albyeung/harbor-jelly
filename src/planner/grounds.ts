// The buildings on the land side as far as the port's points have built them, all joined into one model, and whatever was just added on its way up out of the ground.
import * as THREE from 'three/webgpu'
import { BLOCK, QUAY_TOP, discard, fuse } from '../kit'
import { gleam } from '../gleam'
import { LIQUID } from '../models/cargo'
import { PARTS_BUILT, SHOWN, TANKS, TANK_SPOTS, footing, piece } from '../models/parts'
import { GOODS } from '../sim/balance/goods'
import { GROUND_Y } from '../sim/layout'
import { cyl } from '../kit'
import { trim } from '../trim'

const RISE = 0.7
const LENGTHS = (BLOCK.x1 - BLOCK.x0) / 5
interface Riser { object: THREE.Group; t: number }

export class Grounds {
  readonly group = new THREE.Group()
  // Bars of colour round the tanks, as high as they are full. They are drawn with the machines, which change as often.
  readonly levels = new THREE.Group()
  // Changes with what stands there, and '' while something is still going up.
  state = ''
  private built: number[] = []
  private joined = new THREE.Group()
  private rising: Riser[] = []
  private tanks: { mesh: THREE.Object3D; good: number; full: number }[] = []

  // Told how many pieces of each part there are to be. The first time everything is simply there.
  grow(points: number[]): void {
    const now = points.map((n) => Math.min(SHOWN, n))
    if (PARTS_BUILT.every((part) => now[part] === this.built[part])) return
    const was = this.built, still = new THREE.Group()
    this.built = now
    for (const { object } of this.rising.splice(0)) discard(object)
    for (const part of PARTS_BUILT) {
      if (now[part]) {
        const foot = footing(part)
        if (foot) still.add(foot)
      }
      for (let k = 0; k < now[part]; k++) {
        const one = piece(part, k)
        if (!was.length || k < was[part]) still.add(one)
        else {
          const object = new THREE.Group().add(trim(one))
          this.group.add(object)
          this.rising.push({ object, t: -this.rising.length * 0.12 })
        }
      }
    }
    discard(this.joined)
    this.joined = trim(fuse(still, LENGTHS))
    const shine = gleam(this.joined, { floor: QUAY_TOP })
    if (shine) this.joined.add(shine)
    this.group.add(this.joined)
    this.update(0)
  }
  update(dt: number): void {
    this.state = this.rising.length ? '' : this.built.join()
    if (!this.rising.length) return
    for (const one of this.rising) {
      one.t = Math.min(RISE, one.t + dt)
      const k = Math.max(0, one.t / RISE), size = k < 1 ? Math.max(0.02, 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2) : 1
      one.object.scale.y = size
      one.object.position.y = GROUND_Y * (1 - size)
    }
    if (this.rising.some(({ t }) => t < RISE)) return
    // All of it is up: it joins the rest.
    const built = this.built
    this.built = []
    for (const { object } of this.rising.splice(0)) discard(object)
    this.grow(built)
  }

  // How full the tanks are, and of what: goods by their share of what lies there.
  pour(full: number, goods: [good: number, share: number][], dt: number): void {
    const many = this.built[TANKS] ?? 0
    for (let k = 0; k < many; k++) {
      // The first tanks are the first good's, and so on, each good having at least one.
      let upTo = 0
      const mine = goods.find(([, share]) => (upTo += share) > (k + 0.5) / many)?.[0] ?? goods[0]?.[0] ?? -1
      let one = this.tanks[k]
      if (!one || one.good !== mine) {
        one?.mesh.removeFromParent()
        const { x, z, r, h } = TANK_SPOTS[k], mesh = mine < 0 ? new THREE.Group() : fuse(new THREE.Group().add(cyl(r + 0.0035, r + 0.0035, h * 0.9, LIQUID[GOODS[mine].id], 0, h * 0.45, 0, 32)))
        mesh.position.set(x, GROUND_Y + 0.014, z)
        this.levels.add(mesh)
        one = this.tanks[k] = { mesh, good: mine, full: one?.full ?? full }
      }
      one.full += (full - one.full) * Math.min(1, dt * 0.4)
      one.mesh.scale.y = Math.max(0.02, one.full)
    }
    for (const one of this.tanks.splice(many)) one.mesh.removeFromParent()
  }
}
