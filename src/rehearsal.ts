// The one picture that is drawn behind the loading screen with everything in it, and stand-ins for what is not about yet when the game opens: the ships of every line that calls here, a lorry, a box in the air, somebody
// out for a walk. They are in that picture and in no other, so that the first real one does not hold anything up when it comes.
import * as THREE from 'three/webgpu'
import { rigFor, shipBody } from './models/ships'
import { tractor, truck } from './models/vehicles'
import { stroller } from './malaga/cats'
import { BoxPool } from './sim/boxes'
import { CATS } from './sim/city'
import type { Port } from './sim/game'
import { CLASSES } from './sim/layout'
import type { Crowd } from './crowd'
import type { Folk } from './folk'
import type { Loading } from './loading'
import { paints } from './ready'
import { C, FINISH } from './style'

// How many milliseconds the loading screen waits for paint at most. The game can do without: what is not there yet is left out for a while.
const PATIENCE = 90_000

// Draws the scene with everything in it, wherever it is and whether or not it is to be seen just now: the moon by day, the rain when it is dry, the port
// next door. So all of it is on the chip, and every kind of paint is asked for, before anyone is waiting for it. Once drawn, all that is needed of it is
// still there for the next one like it. `extras` are more stand-ins, and `guests` what is otherwise not in the scene. `busy` are the groups that things
// go about in, among the `crowds`.
export async function rehearse(loading: Loading, { scene, folk, crowds, busy, extras, guests = [], draw }: {
  scene: THREE.Scene; folk: Folk; crowds: Crowd[]; busy: THREE.Object3D[]; extras: THREE.Object3D[]; guests?: THREE.Object3D[]; draw: () => void
}): Promise<void> {
  // Not in the picture itself, for its clipping is not switched on.
  const waiting = new THREE.ClippingGroup()
  waiting.enabled = false
  waiting.add(...extras, walkingCat())
  const everything = (): void => {
    const [hidden, culled]: THREE.Object3D[][] = [[], []]
    scene.add(waiting, ...guests)
    folk.rehearse()
    const walkOns = busy.map((group) => {
      const some = movers()
      group.add(some)
      return some
    })
    // The crowds have to be made up before what is hidden is shown, or they would take that in.
    scene.updateMatrixWorld()
    for (const crowd of crowds) crowd.update(0, Infinity)
    scene.traverse((object) => {
      if (!object.visible) hidden.push(object)
      if (object.frustumCulled) culled.push(object)
    })
    for (const object of hidden) object.visible = true
    for (const object of culled) object.frustumCulled = false
    draw()
    for (const object of hidden) object.visible = false
    for (const object of culled) object.frustumCulled = true
    for (const object of [waiting, ...walkOns, ...guests]) object.removeFromParent()
  }
  const until = performance.now() + PATIENCE
  // What had no paint the first time is drawn the second, and may ask for more.
  for (let round = 0, asked = -1; round < 5 && asked !== paints.asked && performance.now() < until; round++) {
    asked = paints.asked
    everything()
    while (paints.owing && performance.now() < until) {
      const mixed = paints.asked - paints.owing
      await loading.next(`Mixing the paint, ${mixed} of ${paints.asked}`, 0.72 + (0.26 * mixed) / paints.asked)
      // A window that nobody sees gets no pictures, and so no paint.
      if (document.hidden) await new Promise((seen) => document.addEventListener('visibilitychange', seen, { once: true }))
    }
    await loading.next(loading.words, 0.7)
  }
}

// What goes about on the ground. It has to be put in a crowd's group to be drawn as such things are.
function movers(): THREE.Group {
  return new THREE.Group().add(truck(0, C.signalBlue), tractor(0), new BoxPool().get(0))
}

// The ships are put together one at a time, each by a call of its own, since a big one takes a moment.
export function fleetOf(port: Port): (() => THREE.Object3D)[] {
  const seen = new Set<string>()
  const coat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: FINISH.hull })
  const paint = { line: coat(C.navy), trim: coat(C.white) }
  return port.def.contracts.filter(({ id }) => port.contracts.includes(id)).flatMap(({ ship, ships }) => ships.flatMap((name) => {
    const rig = rigFor(CLASSES[ship], name)
    if (seen.has(rig.key)) return []
    seen.add(rig.key)
    return [() => shipBody(CLASSES[ship], rig, paint)]
  }))
}

const walkingCat = (): THREE.Object3D => stroller(CATS[0]).model
