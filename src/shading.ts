// One picture of a port, with the shade in its corners. Contact shading: a first pass measures how hemmed in every surface is, and the picture proper lets
// less of the sky's light into the crevices. It and the shadows are drawn by turns and kept in between (`STALE`). The camera must only slide and zoom.
import * as THREE from 'three/webgpu'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { builtinAOContext, float, mix, mrt, normalView, pass, perspectiveDepthToViewZ, positionView, screenUV, smoothstep, uniform } from 'three/tsl'
import { sharedly, unsettle } from './steady'
import { LIGHT } from './style'

// Where the camera is: the middle of the picture, how far it is moved up, and the height it takes in.
export interface Eye { x: number; up: number; tall: number }
// Shadows and contact shading change little from one frame to the next, so they take turns, each drawn afresh this many milliseconds
// after the last time: every other frame as a rule, and less often when the machine is short of breath. Any longer, and what moves
// would leave its shade behind. So where the pictures themselves are further apart than that, there are no turns and both are drawn for each. When time
// races, the shadows are drawn every time.
const STALE = { usual: 50, strained: 90 }
// Pictures never come quite evenly, and at 20 a second they are just as far apart as `usual`: give or take this many milliseconds, which still leaves them their turns.
const SLACK = 8

export class Shading {
  // The first pass looks through a camera of its own, which sees only solid things: the backdrop and the
  // rain are on another layer. It cannot share the main camera, because it is drawn part-way through the
  // picture proper and the two would then share one list of things to draw.
  private readonly solid = new THREE.PerspectiveCamera()
  readonly pipeline: THREE.RenderPipeline
  // The camera only ever slides and zooms, so shading that was made a frame or two ago still fits once it is slid along: `slid` holds
  // how far, across and down, and how much nearer or further off, in shares of the picture.
  // What moves has moved on since, though, and would wear the shade of whatever stood behind it: where the first pass saw something
  // at another depth, there is no shade. `apart` holds how much further off everything is by now, and what still counts as the same.
  private readonly slid = sharedly(uniform(new THREE.Vector3(0, 0, 1)))
  private readonly apart = sharedly(uniform(new THREE.Vector2(0, 1)))
  private readonly due = { shade: true, shaded: 0, shadowed: 0, drawn: 0 }
  // Where the camera was when the shading was last made.
  private readonly made = { x: 0, up: 0, tall: 0, wide: 0 }

  // `back` is how far back from what it looks at the camera stands, for each unit of height it takes in.
  constructor(private readonly renderer: THREE.WebGPURenderer, scene: THREE.Scene, private readonly camera: THREE.PerspectiveCamera, private readonly back: number) {
    const { slid, apart, due } = this
    this.pipeline = new THREE.RenderPipeline(renderer)
    const depthPass = pass(scene, this.solid, { samples: 0 })
    // Half the sharpness of the picture is plenty for a soft shade, and a quarter of the work.
    depthPass.setResolutionScale(0.5)
    depthPass.setMRT(mrt({ output: normalView }))
    const crevices = ao(depthPass.getTextureNode('depth'), depthPass.getTextureNode(), camera)
    crevices.radius.value = LIGHT.contactRadius
    crevices.scale.value = LIGHT.contactStrength
    crevices.resolutionScale = 0.5
    // It is asked for anew by every kind of paint that is shaded by it, and each time made its long shader all over again, under names of
    // their own so that not even the driver knew it for the same. Every new thing in the port once made the picture hang for that.
    {
      const node = crevices as unknown as { setup: (builder: unknown) => unknown }
      const make = node.setup.bind(crevices)
      let made: unknown = null
      node.setup = (builder) => (made ??= make(builder))
    }
    const scenePass = pass(scene, camera)
    const spot = screenUV.sub(0.5).mul(slid.z).add(slid.xy).add(0.5)
    const behind = perspectiveDepthToViewZ(depthPass.getTextureNode('depth').sample(spot).r, float(camera.near), float(camera.far))
    const other = positionView.z.sub(behind).add(apart.x).abs().div(apart.y)
    scenePass.contextNode = builtinAOContext(mix(crevices.getTextureNode().sample(spot).r, 1, smoothstep(1, 1.6, other)))
    this.pipeline.outputNode = scenePass
    for (const node of [depthPass, crevices] as { updateBefore: (frame: THREE.NodeFrame) => unknown }[]) {
      const run = node.updateBefore.bind(node)
      node.updateBefore = (frame) => (due.shade ? run(frame) : undefined)
    }
  }

  // `all` is for the one picture behind the loading screen that has everything in it.
  draw(eye: Eye, sun: THREE.DirectionalLight, { all, racing, strained }: { all: boolean; racing: boolean; strained: boolean }): void {
    const { due, made, camera, renderer } = this
    const now = performance.now()
    const stale = strained ? STALE.strained : STALE.usual
    const sparse = now - due.drawn > stale + SLACK
    due.drawn = now
    const { aspect } = camera
    due.shade = all || made.wide !== renderer.domElement.width || Math.abs(Math.log(eye.tall / made.tall)) > 0.1 ||
      sparse || (now - due.shaded > stale - SLACK && due.shaded <= due.shadowed)
    if (made.wide !== renderer.domElement.width) unsettle()
    if (due.shade) {
      Object.assign(made, { x: eye.x, up: eye.up, tall: eye.tall, wide: renderer.domElement.width })
      due.shaded = now
    }
    if (sparse || (!due.shade && now - due.shadowed > stale - SLACK) || racing || all) {
      sun.shadow.needsUpdate = true
      due.shadowed = now
    }
    this.slid.value.set((eye.x - made.x) / (made.tall * aspect), (made.up - eye.up) / made.tall, eye.tall / made.tall)
    this.apart.value.set((eye.tall - made.tall) * this.back, 0.035 + eye.tall * 0.012)
    this.solid.copy(camera, false)
    this.solid.layers.set(0)
    this.pipeline.render()
  }
}
