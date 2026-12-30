// What every ship has and does in both games, whatever she carries and whoever says where she goes: her name on her side, the waves she rides, and her lines at the quay.
import * as THREE from 'three/webgpu'
import { QUAY_TOP, cyl, stretch } from '../kit'
import type { Size } from '../models/vessels'
import { C, FINISH } from '../style'
import type { Water } from '../water'
import { BOLLARDS, bollardNear, deckOf } from './layout'

export class Nameplate {
  readonly board: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>
  private readonly sheet = document.createElement('canvas')
  private readonly texture: THREE.CanvasTexture

  constructor({ length, beam, freeboard }: Pick<Size, 'length' | 'beam' | 'freeboard'>) {
    this.sheet.width = 1024
    this.sheet.height = 96
    this.texture = new THREE.CanvasTexture(this.sheet)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.anisotropy = 8
    // Until something is begun on it, it is no picture and cannot be put on the chip.
    this.sheet.getContext('2d')
    const width = Math.min(1.28, length * 0.5)
    this.board = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width * 0.094),
      new THREE.MeshStandardMaterial({ map: this.texture, alphaTest: 0.5, roughness: FINISH.hull }),
    )
    this.board.position.set(-length * 0.04, freeboard * 0.5, beam / 2 + Math.min(beam, freeboard) * 0.12 + 0.0015)
  }

  // `most` is as wide as the hull keeps clear for a name, where it does.
  paint(name: string, ink: string, most?: number): void {
    const ctx = this.sheet.getContext('2d')!
    ctx.clearRect(0, 0, 1024, 96)
    ctx.fillStyle = ink
    ctx.font = '800 84px "Helvetica Neue", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.letterSpacing = '10px'
    ctx.fillText(name, 512, 52, most)
    this.texture.needsUpdate = true
  }

  // The rest goes with the scene (`discard`).
  dispose(): void {
    this.texture.dispose()
  }
}

// Where the waves have her.
export class Swell {
  heave = 0
  pitch = 0
  roll = 0
  // Whether she has been in a picture since she came. The first time she takes up the waves at once, and leaves no wake.
  shown = false

  constructor(private readonly wake: number) {}

  // Once for each picture. Her wake goes by her `pace` and not by how far she has come since the last one, which is a leap when many steps go by in one.
  ride(water: Water, { length, beam }: Pick<Size, 'length' | 'beam'>, x: number, z: number, pace: number, dt: number): void {
    const half = length / 2 - 0.15
    const side = beam * 0.45
    const h = (dx: number, dz: number) => water.height(x + dx, z + dz)
    const [bow, stern, port, starboard] = [h(half, 0), h(-half, 0), h(0, side), h(0, -side)]
    const ease = this.shown ? Math.min(1, dt * 4) : 1
    this.heave += ((bow + stern + port + starboard) / 4 - this.heave) * ease
    this.pitch += (Math.atan2(bow - stern, half * 2) - this.pitch) * ease
    this.roll += (Math.atan2(port - starboard, side * 2) * 0.5 - this.roll) * ease
    if (this.shown && pace > 0.01) {
      water.disturb(x + half, z, this.wake * pace * dt, 0.14)
      water.disturb(x - half, z, -this.wake * pace * dt, 0.14)
    }
    this.shown = true
  }
}

// Head and stern lines, made fast to the quay while a ship is worked.
export class Moorings {
  readonly lines = [0, 1].map(() => {
    const line = cyl(0.004, 0.004, 1, C.rope, 0, 0, 0, 6)
    line.castShadow = line.visible = false
    return line
  })

  // `ship` is where they belong to, which has to stand where it is to be seen.
  show(ship: THREE.Object3D, spec: Size, x: number, fast: boolean): void {
    const end = spec.length / 2
    this.lines.forEach((line, bow) => {
      line.visible = fast
      if (!fast) return
      const from = new THREE.Vector3(bow ? end - 0.22 : -end + 0.04, deckOf(spec) + (bow ? 0.03 : 0), -spec.beam * (bow ? 0.12 : 0.36))
      const post = bollardNear(x + (bow ? end + 0.2 : -end - 0.3))
      stretch(line, from, ship.worldToLocal(new THREE.Vector3(post, QUAY_TOP + 0.03, BOLLARDS.z)))
    })
  }
}
