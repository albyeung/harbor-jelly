// The port as it is: every ship here is one of the port's own, where the port says she is and as full as it says. This only draws. A ship is given somewhere to go and so many
// seconds for it, and the page slides her there by itself, so nothing here runs between two steps of the port. The 3D port is to take its place.
import type { Company } from '../sim/company'
import { berthsOf, type Call, type Fate } from '../sim/port'
import { good, ship as picture } from './pictures'
import { money } from './words'

const ALONGSIDE = 98, OFF = 9 // How far down the sea a ship's keel lies at the quay, and how far above its lower edge out in the lane, in pixels.
const WIDE = [[0.25, 112], [0.5, 138], [1, 170]] // How long a ship is drawn, by the size she is.
const LEAVING = 30, MOORING = 7
const SAYS: Partial<Record<Fate, string>> = { gone: 'turned away', late: 'late', spoilt: 'lost goods' }

interface Afloat { at: HTMLElement, wide: number, to: string, berth: number, gone: number } // `gone`: when she may be forgotten, or 0.

export class Strip {
  private ships = new Map<number, Afloat>()
  private berths: HTMLElement[] = []
  private paid: [at: HTMLElement, until: number][] = []
  private width = 0
  private lane = 0
  // Whether ships slide to where they go. Not after an hour that went by at once.
  private smooth = false
  constructor(private readonly sea: HTMLElement) {}

  // Everything where it is now, without sliding there.
  jump(): void {
    this.smooth = false
    for (const { at } of this.ships.values()) at.remove()
    for (const [at] of this.paid) at.remove()
    this.ships.clear()
    this.paid = []
  }
  // A ship has gone, `now` seconds by any clock.
  leave(id: number, fate: Fate, paid: number, now: number): void {
    const one = this.ships.get(id)
    if (!one || !this.smooth) return
    const [x, y] = one.to.split(',').map(Number)
    this.berths[one.berth]?.classList.remove('busy')
    one.berth = -1
    one.gone = now + LEAVING
    if (fate === 'gone') one.at.classList.add('back')
    this.move(one, fate === 'gone' ? -one.wide - 40 : this.width + 40, this.lane, LEAVING, 'ease-in')
    const word = document.createElement('p')
    word.className = fate === 'perfect' ? 'paid' : 'paid wrong'
    word.textContent = [paid > 0 ? `+${money(paid)}` : '', SAYS[fate] ?? ''].filter(Boolean).join(', ')
    word.style.left = `${Math.max(8, Math.min(this.width - 110, x + one.wide / 2 - 30))}px`
    word.style.top = `${y - 74}px`
    this.sea.append(word)
    this.paid.push([word, now + 4])
  }

  // Once for each step of the port.
  show(c: Company, now: number): void {
    const { port, pace } = c, width = this.sea.clientWidth
    const lane = this.sea.clientHeight - OFF
    if (width !== this.width || lane !== this.lane) {
      this.jump()
      this.width = width
      this.lane = lane
    }
    this.moor(berthsOf(Math.max(port.plan.points[1], port.turn?.points[1] ?? 0)))
    const here = new Set<number>()
    port.berth.forEach((ship) => {
      here.add(ship.id)
      const one = this.afloat(c, ship)
      if (one.berth < 0) one.berth = this.berths.findIndex((_, k) => ![...this.ships.values()].some((other) => other !== one && other.berth === k))
      this.move(one, this.spot(one.berth) - one.wide / 2, ALONGSIDE, MOORING, 'ease-in-out')
      this.load(this.berths[one.berth], ship, pace)
    })
    this.berths.forEach((berth, k) => berth.classList.toggle('busy', [...this.ships.values()].some((one) => one.berth === k)))
    const waiting = port.queue.length
    port.queue.forEach((ship, k) => {
      here.add(ship.id)
      const one = this.afloat(c, ship)
      this.move(one, this.place(k, one.wide), this.lane, MOORING, 'ease-out')
    })
    // Everyone the port knows to be on her way.
    port.sheet.slice().sort((a, b) => a.at - b.at).forEach((ship, k) => {
      here.add(ship.id)
      const one = this.afloat(c, ship)
      this.move(one, this.place(waiting + k, one.wide), this.lane, Math.max(MOORING, (ship.at - port.t + 1) * pace), 'linear')
    })
    for (const [id, one] of this.ships) {
      if (here.has(id) || (one.gone && now < one.gone)) continue
      one.at.remove()
      this.ships.delete(id)
    }
    this.paid = this.paid.filter(([at, until]) => {
      if (now < until) return true
      at.remove()
      return false
    })
    this.smooth = true
  }

  // Where berth `k` lies along the quay, and where the `k`th ship waits.
  private spot(k: number): number { return this.width * (0.36 + 0.56 * (this.berths.length > 1 ? k / (this.berths.length - 1) : 0.5)) }
  private place(k: number, wide: number): number { return this.width * 0.26 - wide - k * (wide + 14) }
  private moor(many: number): void {
    if (this.berths.length === many) return
    while (this.berths.length > many) this.berths.pop()!.remove()
    while (this.berths.length < many) {
      const berth = document.createElement('div')
      berth.className = 'berth'
      berth.innerHTML = '<span class="off"><i></i><u></u></span><span class="on"><i></i><u></u></span>'
      this.sea.append(berth)
      this.berths.push(berth)
    }
    this.berths.forEach((berth, k) => { berth.style.left = `${this.spot(k)}px` })
    for (const one of this.ships.values()) if (one.berth >= many) one.berth = -1
  }
  // What is still in her on the left, and what is already in her on the right.
  private load(berth: HTMLElement | undefined, ship: Call, pace: number): void {
    if (!berth) return
    const [off, on] = [...berth.children] as HTMLElement[]
    const bar = (at: HTMLElement, what: number, share: number) => {
      at.hidden = what < 0
      if (what < 0) return
      if (at.dataset.good !== String(what)) at.children[0].innerHTML = good(what)
      const fill = at.children[1] as HTMLElement, fresh = berth.dataset.ship !== String(ship.id)
      at.dataset.good = String(what)
      fill.style.setProperty('--time', fresh ? '0s' : `${pace}s`)
      fill.style.setProperty('--full', share.toFixed(3))
    }
    bar(off, ship.in, ship.left / ship.big)
    bar(on, ship.out, 1 - ship.load / ship.big)
    berth.dataset.ship = String(ship.id)
  }
  private afloat(c: Company, ship: Call): Afloat {
    const old = this.ships.get(ship.id)
    if (old) return old
    const at = document.createElement('div'), wide = Math.round(WIDE.find(([size]) => size === c.size)![1] * (ship.kind === 4 ? 0.8 : 1))
    at.className = 'afloat'
    at.innerHTML = picture(ship.kind)
    at.style.width = `${wide}px`
    const one: Afloat = { at, wide, to: '', berth: -1, gone: 0 }
    this.put(one, -wide - 30, this.lane)
    this.sea.append(at)
    void at.offsetWidth // So that she slides in from there.
    this.ships.set(ship.id, one)
    return one
  }
  private put(one: Afloat, x: number, y: number): void {
    one.at.style.transition = 'none'
    one.at.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - one.wide * 0.41)}px)`
  }
  private move(one: Afloat, x: number, y: number, seconds: number, how: string): void {
    const to = `${Math.round(x)},${y}`
    if (one.to === to) return
    one.to = to
    if (!this.smooth) return this.put(one, x, y)
    one.at.style.transition = `transform ${seconds.toFixed(1)}s ${how}`
    one.at.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - one.wide * 0.41)}px)`
  }
}
