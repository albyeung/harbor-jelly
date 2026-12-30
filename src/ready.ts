// Paint is got ready behind the scenes. A kind of paint seen for the first time has to be put into the graphics chip's own words, which
// takes anything from a few thousandths of a second to a few whole ones. By itself three.js waits for each: opening the game asked for
// some sixty in one go, and on a busy computer the system took the graphics process for dead and killed it. Asked for this way they are
// made side by side while the picture goes on, and a model is simply left out until its paint is there.
import * as THREE from 'three/webgpu'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { LIGHT } from './style'

interface Pipelines {
  getForRender: (drawn: unknown, promises?: Promise<void>[] | null) => unknown
  _releasePipeline: () => void
  _releaseProgram: () => void
}

interface Device { createRenderPipelineAsync: (wanted: object) => Promise<unknown> }

// The graphics process now and then stops to wait for all that is under way. So only this many are, and the rest stand in line here.
const AT_ONCE = 6
function fewAtOnce(device?: Device): void {
  if (!device) return
  const make = device.createRenderPipelineAsync.bind(device)
  // What is in the picture itself, which alone has its edges smoothed, goes before shadows and shading.
  const [first, second]: (() => void)[][] = [[], []]
  let busy = 0
  const next = (): void => {
    while (busy < AT_ONCE && first.length + second.length) {
      busy++
      ;(first.shift() ?? second.shift())!()
    }
  }
  device.createRenderPipelineAsync = (wanted) => {
    // The library uses one and the same order form for all of them, and wipes it at once.
    const kept = copied(wanted) as { multisample?: { count?: number } }
    const line = (kept.multisample?.count ?? 1) > 1 ? first : second
    return new Promise((done, failed) => {
      line.push(() => void make(kept).then(done, failed).finally(() => {
        busy--
        next()
      }))
      next()
    })
  }
}
function copied<T>(value: T): T {
  if (Array.isArray(value)) return value.map(copied) as T
  // What belongs to the chip, such as a shader, is only pointed to.
  if (Object.prototype.toString.call(value) !== '[object Object]') return value
  return Object.fromEntries(Object.entries(value as object).filter(([, part]) => part !== undefined && part !== null).map(([name, part]) => [name, copied(part)])) as T
}

// How many have been asked for so far, and how many of those are still to come.
export const paints = { asked: 0, owing: 0 }
let since = 0
// How many are still on their way. Nothing is held up for them longer than `most` milliseconds: what is late comes when it comes.
export const owed = (most: number): number => (performance.now() - since < most ? paints.owing : 0)

// Gets a renderer ready to draw a port. Returns the scene to put it in, with the light that comes from all round.
export async function prepare(renderer: THREE.WebGPURenderer): Promise<THREE.Scene> {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping
  await renderer.init()
  const scene = new THREE.Scene()
  // Whoever draws finds out where everything stands, once for the whole picture.
  scene.matrixWorldAutoUpdate = false
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = LIGHT.environmentIntensity
  // The shader that makes smaller copies of a picture (a ship's name, a number on the quay) is one the library waits for: it is had first.
  const small = document.createElement('canvas')
  small.width = small.height = 4
  small.getContext('2d')!.fillRect(0, 0, 4, 4)
  const texture = new THREE.CanvasTexture(small)
  texture.colorSpace = THREE.SRGBColorSpace
  renderer.initTexture(texture)
  ahead(renderer)
  return scene
}

// From here on. A picture that is taken just once has to be waited for, so it is taken before this, or it stays empty. Nothing may be
// waited for afterwards: it would stand in line behind all the rest, and the whole graphics process with it.
function ahead(renderer: THREE.Renderer): void {
  fewAtOnce((renderer as unknown as { backend: { device?: Device } }).backend.device)
  const pipelines = (renderer as unknown as { _pipelines: Pipelines })._pipelines
  // By itself three.js throws a paint away with the last thing that wears it, and has it made again for the next. There are some hundred
  // kinds in all, so they are kept.
  pipelines._releasePipeline = pipelines._releaseProgram = () => {}
  const ask = pipelines.getForRender.bind(pipelines)
  const asked: Promise<void>[] = []
  pipelines.getForRender = (drawn, promises = null) => {
    if (promises) return ask(drawn, promises)
    const got = ask(drawn, asked)
    for (const promise of asked.splice(0)) {
      paints.asked++
      if (!paints.owing++) since = performance.now()
      void promise.then(() => void paints.owing--)
    }
    return got
  }
}
