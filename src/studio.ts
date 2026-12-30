// Where card pictures are taken: a lamp, a camera and one sheet that every picture goes onto. For `src/malaga/portraits.ts` and `src/planner/portraits.ts`, which only `npm run portraits` runs;
// the game itself never does.
import * as THREE from 'three/webgpu'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { SMALL } from './gleam'
import { C } from './style'
import './matte'

const LENS = 14 // Degrees from top to bottom.
export interface Pose {
  reach: (size: THREE.Vector3) => number // Half the height that the picture takes in, for a model of such a size.
  from: [right: number, up: number, near: number] // Where it is looked at from.
}
export interface Studio { take: (model: THREE.Object3D, pose: Pose, x: number, y: number, wide?: number) => Promise<void>, url: () => string }

// How much larger a picture is drawn than it is kept.
const TWICE = 2
// `tile` is the side of a picture.
export async function studio(tile: number, cols: number, rows: number): Promise<Studio> {
  const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(1)
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.NeutralToneMapping
  await renderer.init()
  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.55
  const sun = new THREE.DirectionalLight(C.sun, 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.002
  scene.add(sun, sun.target, new THREE.HemisphereLight(C.sky, C.bounce, 0.9))
  const eye = new THREE.PerspectiveCamera(LENS, 1, 0.05, 40)
  eye.layers.enable(SMALL)
  const sheet = document.createElement('canvas')
  sheet.width = tile * cols
  sheet.height = tile * rows
  const pen = sheet.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  return {
    // `wide` is how many tiles side by side it takes.
    async take(model, { reach, from: [right, up, near] }, x, y, wide = 1) {
      renderer.setSize(tile * TWICE * wide, tile * TWICE, false)
      eye.aspect = wide
      eye.updateProjectionMatrix()
      scene.add(model)
      const box = new THREE.Box3().setFromObject(model), middle = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3())
      const far = reach(size) / Math.tan(THREE.MathUtils.degToRad(LENS / 2))
      eye.position.set(middle.x + far * right, middle.y + far * up, middle.z + far * near)
      eye.lookAt(middle)
      const r = Math.max(size.x, size.y, size.z)
      sun.position.set(middle.x - r * 1.6, middle.y + r * 2.6, middle.z + r * 2.4)
      sun.target.position.copy(middle)
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.01, far: r * 8 })
      sun.shadow.camera.updateProjectionMatrix()
      await renderer.renderAsync(scene, eye)
      pen.drawImage(renderer.domElement, x * tile, y * tile, tile * wide, tile)
      scene.remove(model)
    },
    url: () => sheet.toDataURL('image/webp', 0.9),
  }
}
