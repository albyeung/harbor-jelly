// How both games look at their port: always the same way, along the quay and up and down the picture, from one worker to the whole of it.
import * as THREE from 'three/webgpu'
import { BLOCK } from './kit'
import { ribs } from './models/crate'
import type { Eye } from './shading'
import { PITCH } from './style'

// The view a game opens on, and how the camera stands to it. `most` is the height a narrow picture may take in at most.
const VIEW = { width: 15, height: 2.3, most: 2.7, margin: 0.4, fov: 12, y: 0.16, z: -0.08, up: 0.45 }
// How far back from what it looks at the camera stands, for each unit of height it takes in.
export const BACK = 1 / (2 * Math.tan(THREE.MathUtils.degToRad(VIEW.fov / 2)))
// The whole port from its west end, with a little beside it.
export const WEST = BLOCK.x0 - VIEW.margin
export const FULL = BLOCK.x1 - BLOCK.x0 + VIEW.margin * 2
// How much nearer each step of the zoom brings it, and how many steps in there are from the view it opens on.
export const ZOOM = { step: 1.5, most: 4 }
// The lowest and the highest that any view reaches. The whole port just fills it.
export const REACH = { low: -2.42, high: 3.1 }

export const clamp = (x: number, from: number, to: number): number => Math.min(Math.max(from, to), Math.max(from, x))
// How far up a view of this height may look.
export const level = (up: number, tall: number): number =>
  tall >= REACH.high - REACH.low ? REACH.low + tall / 2 : clamp(up, REACH.low + tall / 2, REACH.high - tall / 2)

// Which way each arrow key takes the view, in shares of its height.
export const ARROWS: Record<string, [right: number, up: number] | undefined> = { ArrowLeft: [-0.6, 0], ArrowRight: [0.6, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }
// Two fingers move the view whichever way they go. A pinch, which comes as a wheel turned with Control held, zooms: by so many steps, or null if it is none.
export const pinched = (e: WheelEvent): number | null => (e.ctrlKey || e.metaKey ? -e.deltaY * (Math.abs(e.deltaY) < 50 ? 0.02 : 0.005) : null)

export class Lens {
  readonly camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.3, 400)
  // Where the player has taken the view, and how many steps they have zoomed in, or out if it is below nothing. Nothing else ever moves it.
  readonly at = { x: 0, up: VIEW.up }
  near = 0
  // Where the camera is now, on its way to wherever it belongs (`approach`), and whether it has not got there yet.
  readonly eye: Eye
  moving = false
  private readonly edge = new THREE.Vector3()

  // `size` is that of the picture. `closer` brings the view it opens on so many times nearer, and a picture taller than `strip` takes in more.
  constructor(private readonly renderer: THREE.WebGPURenderer, private readonly size: () => { width: number; height: number }, private readonly closer = 1, private readonly strip = Infinity) {
    this.eye = { ...this.at, tall: VIEW.height / closer }
  }

  // What the view it opens on takes in: a very wide picture sees more than the nominal width, and a narrow one less, or everything in it would be tiny.
  private get opening(): number {
    return Math.max(VIEW.height, Math.min(VIEW.width / this.camera.aspect, VIEW.most * Math.max(1, this.size().height / this.strip))) / this.closer
  }
  // What the view of the whole port takes in, and how many steps from the opening it is.
  get full(): number {
    return Math.max(FULL / this.camera.aspect, VIEW.height / this.closer)
  }
  get furthest(): number {
    return Math.min(0, Math.log(this.opening / this.full) / Math.log(ZOOM.step))
  }

  // The player's own view, kept within the port, or the whole of it if `wide`.
  own(wide: boolean): Eye {
    const { at } = this
    const out = this.furthest
    this.near = wide ? out : clamp(this.near, out, ZOOM.most)
    const tall = this.opening / ZOOM.step ** this.near
    const half = (tall * this.camera.aspect) / 2
    at.x = half * 2 >= FULL - 1e-6 ? WEST + FULL / 2 : clamp(at.x, WEST + half, WEST + FULL - half)
    at.up = level(at.up, tall)
    return { ...at, tall }
  }

  // Brings the player's own view so many steps nearer. Returns whether it takes in the whole port now.
  step(steps: number): boolean {
    this.near = clamp(this.near + steps, this.furthest, ZOOM.most)
    return this.near <= this.furthest + 0.01
  }

  // The picture takes in so much less than it did: moves a view so that what lay under this point of it still does.
  keep(at: { x: number; up: number }, less: number, x: number, y: number): void {
    const { width, height } = this.size()
    at.x += (x / width - 0.5) * this.camera.aspect * less
    at.up += (0.5 - y / height) * less
  }

  // Brings the camera this share of the way to where it belongs. `held` while the player has hold of the view.
  approach(to: Eye, share: number, held: boolean): void {
    const { eye } = this
    this.moving = held || Math.abs(to.x - eye.x) + Math.abs(to.up - eye.up) > eye.tall * 0.002 || Math.abs(to.tall / eye.tall - 1) > 0.002
    for (const key of ['x', 'up', 'tall'] as const) eye[key] += (to[key] - eye[key]) * share
    this.aim()
  }

  aim(): void {
    const { camera, eye } = this
    const { width, height } = this.size()
    camera.aspect = width / height
    const distance = eye.tall * BACK
    const [sin, cos] = [Math.sin(PITCH), Math.cos(PITCH)]
    const [y, z] = [VIEW.y + eye.up * cos, VIEW.z - eye.up * sin]
    camera.position.set(eye.x, y + sin * distance, z + cos * distance)
    camera.lookAt(eye.x, y, z)
    camera.updateProjectionMatrix()
    ribs(eye.tall / (height * this.renderer.getPixelRatio()))
  }

  // The width of the picture, in world units.
  get span(): number {
    return this.eye.tall * this.camera.aspect
  }

  // Whether the lower edge of the picture takes in what stands so high at such a depth.
  overlooks(z: number, high: number): boolean {
    const { edge, camera } = this
    edge.set(0, -1, 0.5).unproject(camera).sub(camera.position)
    return camera.position.z + (edge.z * (high - camera.position.y)) / edge.y > z
  }
}
