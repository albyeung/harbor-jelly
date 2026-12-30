// The new game: the planner over a strip with the live port (`npm run planner`). One loop, four times a second, pays the port the time the clock shows and then puts
// on the page what has changed. The port itself is drawn by `view.ts`, at a pace of its own, and only told what is so. Today's game is `src/main.ts`; the two share nothing but the colours, and each has a save of its own.
import '@fontsource/m-plus-rounded-1c/latin-500.css'
import '@fontsource/m-plus-rounded-1c/latin-700.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import '@fontsource/m-plus-rounded-1c/latin-900.css'
import './planner.css'
import { PARTS } from '../sim/balance/parts'
import { BEAT, type Company } from '../sim/company'
import { MINUS, PLUS, SLIDERS } from '../icons'
import { Loading } from '../loading'
import type { Power } from '../pace'
import { Means } from './means'
import { TABS, note, page, standing, type Tab, type View } from './pages'
import { patch } from './patch'
import { TAB_PICTURES, part as partPicture } from './pictures'
import { Store } from './store'
import { View as Port, drawable, type Target } from './view'
import { count, money, span } from './words'

const desk = (window as { desk?: { grow?: (open: boolean) => void; power?: () => Power } }).desk
const by = (id: string) => document.getElementById(id)!
const canvas = by('port') as HTMLCanvasElement
const [bar, sheet, signs, corner, card, menu, hint, wait] = ['bar', 'page', 'signs', 'corner', 'card', 'menu', 'note', 'wait'].map(by)
// Sets the colours of the page too.
const loading = new Loading()

// Switches for testing, in the address: `fresh` neither reads nor writes the save, `skip=<hours>`, `points=<n>`, `purse=<thousands>`, `money=<thousands>`, `free`,
// `speed=<n>`, `open=<plan|goods|performance|company>`.
const query = new URLSearchParams(location.search), asks = (name: string) => Number(query.get(name) ?? 0)
const began = Date.now(), speed = asks('speed') || 1
const clock = () => began + (Date.now() - began) * speed

const store = new Store(!query.has('fresh'))
// `light` in the address draws the port as a phone does, and `still` leaves it out.
// The window on the desk always draws everything, and can be stopped at any moment without that meaning a thing.
const book = desk ? { able: false, recall: () => '', remember: () => {} } : store
const means = new Means(book, query.has('light') || (!desk && matchMedia('(pointer: coarse)').matches))
let port: Port | null = null // The picture of the port, once it is there.
let air = '' // The colour of the page behind the planner.
const hung: string[] = [] // Where each sign was hung last.
let without = false // Whether a still picture stands in for it.
let open = false, shown = -1, savedAt = 0, sure = false, away = false, behind = false
let company = begin()
const view: View = { tab: 'plan', open: '', report: null }

function begin(): Company {
  const it = store.load(query.has('seed') ? asks('seed') : Math.floor(Math.random() * 1e6), clock())
  if (query.has('free')) it.free = true
  const { free } = it
  it.free = true
  while (it.points < asks('points') && it.buyPoint());
  it.free = free
  if (query.has('purse')) it.purse = asks('purse')
  if (query.has('money')) it.money = asks('money')
  it.skip(asks('skip'))
  it.onShip = ({ id, fate, paid }) => { if (!behind) port?.leave(id, fate, paid) }
  return it
}

// ---- what is on the page

function drawBar(): void {
  const c = company, more = c.affords, run = Math.floor(c.port.run), last = c.hours.at(-1)
  const lead = c.changed ? 'New plan not started' : c.settling ? `New plan pays in about ${count(c.settling, 'minute')}` : c.spare ? `${count(c.spare, 'point')} to place` : more ? `${count(more, 'point')} to buy` : ''
  const chips = `<span class="chip" data-tip="run" tabindex="0"><span class="cap">Reliability</span><i class="ring" style="--v:${run}%"></i><b class="num">${run}</b></span><span class="chip"><span class="cap">${last === undefined ? 'This hour' : 'Last hour'}</span><b class="num">${money(last ?? c.thisHour)}</b></span><span class="chip" id="purse" data-tip="purse" tabindex="0"><i class="coin"></i><b class="num">${money(Math.max(0, c.purse - (port?.fx.inFlight ?? 0) / 1000))}</b></span>`
  patch(bar, open
    ? `<div class="tabs" role="tablist">${TABS.map(([tab, name]) => `<button role="tab" id="t-${tab}" data-do="tab" data-tab="${tab}" aria-selected="${tab === view.tab}">${TAB_PICTURES[tab]}${name}</button>`).join('')}</div><i class="gap"></i>${chips}<button class="btn${c.changed ? ' main' : ''}" id="done" data-do="close">${c.changed ? 'Start plan' : 'Done'}</button>`
    : `<i class="grip"></i><button class="btn gold" id="plan" data-do="plan">Plan ${c.place.name}</button>${lead ? `<span class="chip lead">${lead}</span>` : ''}<i class="gap"></i>${chips}`)
}
function drawCorner(): void {
  const zoom = (by: 1 | -1, name: string, icon: string) => `<button class="round" data-do="zoom" data-by="${by}" aria-label="${name}" ${port?.zooms(by) ? '' : 'aria-disabled="true"'}>${icon}</button>`
  patch(corner, `${zoom(1, 'Closer', PLUS)}${zoom(-1, 'Further away', MINUS)}<button class="round" id="gear" data-do="menu" aria-label="Settings">${SLIDERS}</button>`)
}
// A sign over each part of the port, with how full it is. They come up while the pointer is on the port; one that is too full shows at all times.
function drawSigns(): void {
  patch(signs, PARTS.map((name, part) => {
    const { plan } = company.stint, { bad } = standing(company, part, plan), used = company.uses(part, plan.lines), full = used ? Math.min(1, company.port.meter[part]) : 0
    return `<button class="${bad ? 'bad' : ''}${used ? '' : ' idle'}" data-do="plan" data-tip="part:${part}" aria-label="${name}"><i style="--v:${Math.round(full * 100)}%"></i>${partPicture(part)}</button>`
  }).join(''))
  hung.length = 0
  hang()
}
function drawCard(): void {
  const report = open ? null : company.report(), c = company
  card.hidden = !(store.trouble || (away && report) || (!open && !c.opened))
  if (card.hidden) return
  patch(card, store.trouble ? `<p>${store.trouble}</p><button class="btn" data-do="hush">All right</button>`
    : away && report ? `<p>In the ${span(report.hours)} since you last looked you made</p><b class="num huge"><i class="coin"></i>${money(report.made)}</b><p>that’s <b class="num">${money(report.made / report.hours)}</b> an hour</p><button class="btn gold" data-do="plan">See how it went</button>`
      : `<h3>${c.place.name} is yours</h3><p>Ships are already coming. You decide what they carry and what your port is good at.</p><button class="btn gold" data-do="plan">Plan ${c.place.name}</button>`)
}
function drawMenu(): void {
  if (menu.hidden) return
  patch(menu, `<h3>For testing</h3><p>Skip ahead</p><div class="row">${[1, 8, 24, 48].map((hours) => `<button class="btn" data-do="skip" data-hours="${hours}">${span(hours)}</button>`).join('')}</div><div class="row"><button class="btn" data-do="free" aria-pressed="${company.free}">${company.free ? 'Everything is free: turn off' : 'Make everything free'}</button></div><h3>Game</h3><div class="row"><button class="btn danger" data-do="over">${sure ? 'Really? Press again' : 'Start over'}</button>${desk ? '<button class="btn" data-do="quit">Quit</button>' : ''}</div>`)
}
function draw(): void {
  drawBar()
  drawSigns()
  drawCorner()
  if (open) patch(sheet, page(company, view))
  drawCard()
  drawMenu()
  if (tip) say(tip)
}

// ---- the loop

const SLICE = 30 // Milliseconds of a turn that may go into catching up.
const PATIENCE = 60 // Beats that go by at once without the ships sliding.
function turn(): void {
  const now = clock(), owed = company.owed(now)
  if (owed > PATIENCE) {
    // Hours to catch up with: a slice at a time, so that the page still answers.
    if (!behind && open) company.looked()
    away ||= owed * BEAT > 30 * 60_000
    behind = true
    const until = performance.now() + SLICE
    while (company.owed(now) && performance.now() < until) company.advance(now, 200)
    const left = company.owed(now)
    wait.hidden = left < 5000
    if (left) {
      wait.textContent = `${company.place.name} is catching up: ${span(left * BEAT / 3600_000)} to go`
      setTimeout(turn, 0)
      return
    }
    behind = false
    if (open) view.report = company.report()
    port?.jump()
  } else company.advance(now)
  if (company.beats === shown) return
  shown = company.beats
  port?.show(company)
  draw()
  if (now - savedAt > 20_000) save()
}
function save(): void {
  savedAt = clock()
  store.save(company)
}

// ---- what is pressed

function show(on: boolean): void {
  // In a browser there is nothing under the planner while the port cannot be drawn.
  if (on === open || (!on && !desk && without)) return
  open = on
  document.body.classList.toggle('open', on)
  sheet.hidden = !on
  if (port) port.low = on
  desk?.grow?.(on)
  if (on) {
    company.opened = true
    view.report = behind ? null : company.report()
    view.tab = 'plan'
    away = false
  } else {
    if (!behind) company.looked()
    view.report = null
    view.open = ''
  }
  hush()
}
const number = (at: HTMLElement, name: string) => Number(at.dataset[name])
// The coins it takes fly to the button.
function bought(at: HTMLElement, buy: () => boolean): boolean {
  const { purse } = company, done = buy()
  if (done && purse > company.purse) port?.fx.spend(at.getBoundingClientRect(), (purse - company.purse) * 1000)
  return done
}
const ACTS: Record<string, (at: HTMLElement) => boolean | void> = {
  plan: () => show(true),
  close: () => {
    if (company.changed) company.startPlan()
    show(false)
  },
  revert: () => {
    view.open = ''
    company.revert()
  },
  count: () => company.startPlan(),
  tab: (at) => {
    view.tab = at.dataset.tab as Tab
    view.open = ''
    sheet.scrollTop = 0
  },
  open: (at) => { view.open = view.open === at.dataset.key ? '' : at.dataset.key! },
  read: () => {
    company.looked()
    view.report = null
  },
  buy: (at) => bought(at, () => company.buyPoint()),
  buyall: (at) => bought(at, () => {
    const { points } = company
    while (company.buyPoint());
    return company.points > points
  }),
  place: (at) => company.move(number(at, 'part'), number(at, 'by') as 1 | -1),
  send: (at) => company.send(number(at, 'k'), number(at, 'by')),
  carry: (at) => {
    view.open = ''
    return number(at, 'good') === company.lines[number(at, 'k')]?.[number(at, 'way')] || company.carry(number(at, 'k'), number(at, 'way') as 0 | 1, number(at, 'good'))
  },
  add: (at) => {
    view.open = ''
    return company.addFleet(number(at, 'kind'))
  },
  split: (at) => {
    view.open = ''
    return company.split(number(at, 'k'))
  },
  drop: (at) => {
    view.open = ''
    return company.dropFleet(number(at, 'k'))
  },
  undo: () => {
    view.open = ''
    company.undo()
  },
  voucher: () => company.buyVoucher(),
  use: () => {
    const used = company.useVoucher()
    if (used) view.open = `voucher:${company.used.length - 1}`
    return used
  },
  move: (at) => {
    view.open = ''
    return company.moveVoucher(number(at, 'k'), number(at, 'good'))
  },
  back: (at) => {
    view.open = ''
    return company.takeBack(number(at, 'k'))
  },
  zoom: (at) => port?.zooms(number(at, 'by')) ? port.zoom(number(at, 'by')) : false,
  menu: () => {
    menu.hidden = !menu.hidden
    sure = false
  },
  hush: () => { store.trouble = '' },
  skip: (at) => {
    menu.hidden = true
    company.skip(number(at, 'hours'))
  },
  free: () => { company.free = !company.free },
  over: () => {
    if (!sure) {
      sure = true
      return
    }
    store.clear()
    company = begin()
    menu.hidden = true
    show(false)
    port?.jump()
    shown = -1
  },
  again: () => {
    save()
    means.again()
    location.reload()
  },
  quit: () => {
    save()
    window.close()
  },
}
document.addEventListener('click', (event) => {
  const at = (event.target as Element).closest<HTMLElement>('[data-do]')
  if (!at?.closest('#menu, #gear')) menu.hidden = true
  if (finger && event.target !== canvas) {
    // Nothing can be pointed at with a finger, so a tap brings the note up, and the next one takes it away.
    const said = at ? null : (event.target as Element).closest<HTMLElement>('[data-tip]')
    if (said && said !== tip) say(said)
    else hush()
  }
  if (!at) return
  if (at.getAttribute('aria-disabled') === 'true' || ACTS[at.dataset.do!](at) === false) {
    at.classList.remove('nope')
    void at.offsetWidth
    at.classList.add('nope')
    return
  }
  const said = at.closest('[data-tip]')
  if (['open', 'plan', 'close', 'carry', 'add', 'split'].includes(at.dataset.do!)) {
    hush()
    done = said
  }
  draw()
  save()
})
document.addEventListener('keydown', (event) => {
  if (!open && port?.key(event.key)) return
  if (event.key !== 'Escape') return
  if (!menu.hidden) menu.hidden = true
  else if (view.open) view.open = ''
  else show(false)
  hush()
  draw()
})

// ---- the note beside whatever is pointed at

let tip: HTMLElement | null = null
let finger = false // Whether the last touch was a finger's.
for (const kind of ['pointerover', 'pointerdown'] as const) document.addEventListener(kind, (event) => {
  finger = event.pointerType === 'touch'
  if (finger && event.target === canvas) hush()
}, true)
let done: Element | null = null // What was just pressed says nothing until the pointer has been elsewhere.
function hush(): void {
  tip = null
  hint.hidden = true
}
function say(at: HTMLElement): void {
  const key = at.isConnected ? at.dataset.tip : undefined
  const text = key === 'purse' ? `<h3>${company.place.name}’s money</h3><p>It buys points here, and nothing else. It never leaves ${company.place.name}.</p>`
    : key === 'run' ? note(company, 'sum') : key ? note(company, key) : ''
  if (!text) return hush()
  tip = at
  patch(hint, text)
  hint.hidden = false
  // Under it, or above it where there is no room, and never past the edge.
  const box = at.getBoundingClientRect(), { offsetWidth: wide, offsetHeight: high } = hint
  // Nor over what is being compared: a part's stands beside the parts, a good's under the tray it is picked from.
  const parts = at.closest('.parts'), low = at.closest('.tray')?.getBoundingClientRect().bottom ?? box.bottom, beside = parts && parts.getBoundingClientRect().left - wide - 14
  const fits = beside !== null && beside > 8
  const under = low + 8 + high <= innerHeight - 6, top = fits ? box.top - 10 : under ? low + 8 : Math.max(6, box.top - high - 8)
  hint.style.left = `${fits ? beside : Math.max(8, Math.min(innerWidth - wide - 8, box.left + Math.min(box.width, wide) / 2 - wide / 2))}px`
  hint.style.top = `${Math.min(top, Math.max(6, innerHeight - high - 6))}px`
}
for (const kind of ['pointerover', 'focusin'] as const) document.addEventListener(kind, (event) => {
  if (finger) return
  const at = (event.target as Element).closest?.<HTMLElement>('[data-tip]')
  if (at !== done) done = null
  if (at && at !== done) say(at)
  else if (kind === 'pointerover') hush()
})
// A finger leaves with every tap.
document.addEventListener('pointerleave', () => { if (!finger) hush() })

// ---- the port itself

// What the pointer is on: a ship says what she carries, a part of the port how it does.
const spot = document.createElement('i')
spot.className = 'spot'
document.body.append(spot)
function point(target: Target | null, x: number, y: number): void {
  if (!target) return void (tip === spot && hush())
  spot.dataset.tip = 'ship' in target ? `call:${target.ship.id}` : `part:${target.part}`
  spot.style.transform = `translate(${x}px, ${y}px)`
  say(spot)
}
function pick(target: Target | null, x: number, y: number): void {
  if (finger) point(target, x, y)
  else if (target && !open) ACTS.plan(signs)
  menu.hidden = true
  draw()
}
// The signs hang over their parts wherever the view is taken, and the page behind the planner goes on from the port's own sky.
function hang(): void {
  if (!port) return
  if (open && air !== port.air) document.body.style.setProperty('--sky', air = port.air)
  for (const [part, sign] of [...signs.children].entries()) {
    const { x, y, within } = port.sign(part), at = within ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : ''
    if (hung[part] === at) continue
    hung[part] = at
    ;(sign as HTMLElement).style.transform = at
    ;(sign as HTMLElement).hidden = !at
  }
}
// The planner is played just as well over a still picture of the port, which says why it is there.
function goWithout(tryable: boolean): void {
  if (without) return
  without = true
  port?.stop()
  port = null
  document.body.classList.add('plain')
  by('load').innerHTML = `<p>The live port can’t run here. This is a picture of it.</p>${tryable ? '<button class="btn" data-do="again">Try again</button>' : ''}`
  if (!desk) show(true)
  draw()
}
// Looks after the opening of the port, which can hang as well as fail, and on a phone can take the whole page with it.
const LONG = 45, SURE = 15 // Seconds without a step forward after which it is given up, and seconds of drawing after which all is taken to be well.
let heard = '', idle = 0, drawn = 0, looked = 0
let able = means.way === 'still' // Whether it is worth another try.
function attend(): void {
  const now = performance.now(), passed = Math.min(1, (now - looked) / 1000)
  looked = now
  if (document.hidden || without) return
  if (port) {
    if (drawn < SURE && (drawn += passed) >= SURE) means.settled()
  } else if (heard !== loading.words) [heard, idle] = [loading.words, 0]
  else if (heard && (idle += 0.25) > LONG) goWithout(true)
}
// WebGPU only where this has been tried with it: in Chrome and its like, on a computer. Every other browser has had WebGL for years.
const webgl = !desk && (navigator as { userAgentData?: { mobile: boolean } }).userAgentData?.mobile !== false
async function openPort(): Promise<void> {
  if (query.has('still') || means.way === 'still') return
  // The planner is put on the screen first.
  await loading.next('Opening the port', 0.02)
  if (!await drawable(webgl)) return
  able = true
  means.begin()
  const made = await Port.open(canvas, { fx: by('fx'), spent: by('spent'), status: bar, purse: () => document.querySelector<HTMLElement>('#purse .coin') ?? bar }, company, {
    power: () => desk?.power?.() ?? { battery: false, away: false }, query, light: means.way === 'light', webgl, onPoint: point, onPick: pick, onFrame: hang,
    // Opened afresh, and more lightly if it did not last. Where nothing can be remembered that could go on for ever.
    onLost: () => {
      save()
      if (drawn < SURE) means.failed()
      if (drawn < SURE && !book.able) return goWithout(true)
      if (!desk) return location.reload()
      // The planner comes back if it was open, or the window would go on covering the screen for nothing.
      const to = new URL(location.href)
      if (open) to.searchParams.set('open', view.tab)
      else to.searchParams.delete('open')
      location.replace(to)
    },
  }, loading)
  if (without) return made.stop()
  made.fx.onLand = () => {
    drawBar()
    jolt('bump')
  }
  made.fx.onWindfall = () => jolt('jackpot')
  port = made
  port.low = open
  port.jump()
  port.show(company)
  draw()
  await loading.finish()
}
function jolt(how: string): void {
  const purse = document.getElementById('purse')
  if (!purse) return
  purse.classList.remove('bump', 'jackpot')
  void purse.offsetWidth
  purse.classList.add(how)
}

// Whoever looks away or goes while the port opens has not been let down by it.
const leave = () => {
  save()
  means.settled()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave()
  else if (able && !without && drawn < SURE) means.begin()
})
window.addEventListener('pagehide', leave)
window.addEventListener('resize', () => { shown = -1 })
setInterval(() => {
  attend()
  turn()
}, 250)
turn()
// In a browser the planner is there from the start.
document.body.classList.toggle('web', !desk)
desk?.grow?.(query.has('open'))
if (query.has('open') || !desk) {
  show(true)
  view.tab = query.get('open') as Tab || 'plan'
  draw()
}
// If it goes wrong on the way, the error is told and the planner can be played all the same.
void openPort().finally(() => { if (!port) goWithout(able) })
// For looking at in the console, and for the tests in a browser.
Object.assign(window, { harbor: { get company() { return company }, get port() { return port }, turn, draw } })
