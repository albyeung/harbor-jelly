// The new game: the planner over a strip with the port's ships (`npm run planner`). One loop, four times a second, pays the port the time the clock shows and then puts
// on the page what has changed. Today's game is `src/main.ts`; the two share nothing but the colours, and each has a save of its own.
import '@fontsource/m-plus-rounded-1c/latin-500.css'
import '@fontsource/m-plus-rounded-1c/latin-700.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import '@fontsource/m-plus-rounded-1c/latin-900.css'
import './planner.css'
import { PARTS } from '../sim/balance/parts'
import { BEAT, type Company } from '../sim/company'
import { C } from '../style'
import { TABS, note, page, standing, type Tab, type View } from './pages'
import { patch } from './patch'
import { part as partPicture } from './pictures'
import { Store } from './store'
import { Strip } from './strip'
import { count, money, span } from './words'

const desk = (window as { desk?: { grow?: (open: boolean) => void } }).desk
const by = (id: string) => document.getElementById(id)!
const [bar, sheet, land, sea, card, menu, hint, wait] = ['bar', 'page', 'land', 'sea', 'card', 'menu', 'note', 'wait'].map(by)
for (const [name, value] of Object.entries(C)) document.documentElement.style.setProperty(`--c-${name}`, value)

// Switches for testing, in the address: `fresh` neither reads nor writes the save, `skip=<hours>`, `points=<n>`, `purse=<thousands>`, `money=<thousands>`, `free`,
// `speed=<n>`, `open=<plan|goods|past|company>`.
const query = new URLSearchParams(location.search), asks = (name: string) => Number(query.get(name) ?? 0)
const began = Date.now(), speed = asks('speed') || 1
const clock = () => began + (Date.now() - began) * speed
const seconds = () => performance.now() / 1000

const store = new Store(!query.has('fresh')), strip = new Strip(sea)
let company = begin()
let open = false, shown = -1, savedAt = 0, sure = false, away = false, behind = false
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
  it.onShip = ({ id, fate, paid }) => strip.leave(id, fate, paid, seconds())
  return it
}

// ---- what is on the page

function drawBar(): void {
  const c = company, more = c.affords, run = Math.floor(c.port.run), last = c.hours.at(-1)
  const chips = `<span class="chip" data-tip="purse" tabindex="0"><i class="coin"></i><b class="num">${money(c.purse)}</b></span><span class="chip"><span class="cap">${last === undefined ? 'This hour' : 'Last hour'}</span><b class="num">${money(last ?? c.thisHour)}</b></span><span class="chip" data-tip="run" tabindex="0"><span class="cap">Reliability</span><i class="ring" style="--v:${run}%"></i><b class="num">${run}</b></span>`
  const lead = c.spare ? `${count(c.spare, 'point')} to place` : more ? `${count(more, 'point')} to buy` : ''
  patch(bar, open
    ? `<div class="tabs" role="tablist">${TABS.map(([tab, name]) => `<button role="tab" id="t-${tab}" data-do="tab" data-tab="${tab}" aria-selected="${tab === view.tab}">${name}</button>`).join('')}</div><i class="gap"></i>${chips}<button class="round" id="gear" data-do="menu" aria-label="Settings">⚙</button><button class="btn" id="close" data-do="close">Close</button>`
    : `<button class="btn gold" id="plan" data-do="plan">Plan ${c.place.name}</button>${lead ? `<span class="lead">${lead}</span>` : ''}<i class="gap"></i>${chips}<button class="round" id="gear" data-do="menu" aria-label="Settings">⚙</button>`)
}
function drawLand(): void {
  if (open) return
  patch(land, PARTS.map((name, part) => {
    const { bad } = standing(company, part), used = company.uses(part), full = used ? Math.min(1, company.port.meter[part]) : 0
    return `<button id="land${part}" class="${bad ? 'bad' : ''}${used ? '' : ' idle'}" data-do="plan" data-tip="part:${part}">${partPicture(part)}<b>${name}</b><u><i style="width:${Math.round(full * 100)}%"></i></u></button>`
  }).join(''))
}
function drawCard(): void {
  const report = open ? null : company.report(), c = company
  card.hidden = !(store.trouble || (away && report) || (!open && !c.opened))
  if (card.hidden) return
  patch(card, store.trouble ? `<p>${store.trouble}</p><button class="btn" data-do="hush">All right</button>`
    : away && report ? `<p>In the ${span(report.hours)} since you last looked you made</p><b class="num huge">${money(report.made)}</b><p>that’s <b class="num">${money(report.made / report.hours)}</b> an hour</p><button class="btn gold" data-do="plan">See how it went</button>`
      : `<h3>${c.place.name} is yours</h3><p>Ships are already coming. You decide what they carry and what your port is good at.</p><button class="btn gold" data-do="plan">Plan ${c.place.name}</button>`)
}
function drawMenu(): void {
  if (menu.hidden) return
  patch(menu, `<h3>For testing</h3><p>Skip ahead</p><div class="row">${[1, 8, 24, 48].map((hours) => `<button class="btn" data-do="skip" data-hours="${hours}">${span(hours)}</button>`).join('')}</div><div class="row"><button class="btn" data-do="free" aria-pressed="${company.free}">${company.free ? 'Everything is free: turn off' : 'Make everything free'}</button></div><h3>Game</h3><div class="row"><button class="btn danger" data-do="over">${sure ? 'Really? Press again' : 'Start over'}</button>${desk ? '<button class="btn" data-do="quit">Quit</button>' : ''}</div>`)
}
function draw(): void {
  drawBar()
  drawLand()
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
    strip.jump()
  } else company.advance(now)
  if (company.beats === shown) return
  shown = company.beats
  strip.show(company, seconds())
  draw()
  if (now - savedAt > 20_000) save()
}
function save(): void {
  savedAt = clock()
  store.save(company)
}

// ---- what is pressed

function show(on: boolean): void {
  if (on === open) return
  open = on
  document.body.classList.toggle('open', on)
  sheet.hidden = !on
  land.hidden = on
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
const ACTS: Record<string, (at: HTMLElement) => boolean | void> = {
  plan: () => show(true),
  close: () => show(false),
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
  buy: () => company.buyPoint(),
  buyall: () => { while (company.buyPoint()); },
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
    strip.jump()
    shown = -1
  },
  quit: () => {
    save()
    window.close()
  },
}
document.addEventListener('click', (event) => {
  const at = (event.target as Element).closest<HTMLElement>('[data-do]')
  if (!at?.closest('#menu, #gear')) menu.hidden = true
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
  if (event.key !== 'Escape') return
  if (!menu.hidden) menu.hidden = true
  else if (view.open) view.open = ''
  else show(false)
  hush()
  draw()
})

// ---- the note beside whatever is pointed at

let tip: HTMLElement | null = null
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
  const at = (event.target as Element).closest?.<HTMLElement>('[data-tip]')
  if (at !== done) done = null
  if (at && at !== done) say(at)
  else if (kind === 'pointerover') hush()
})
document.addEventListener('pointerleave', hush)

document.addEventListener('visibilitychange', () => { if (document.hidden) save() })
window.addEventListener('pagehide', save)
window.addEventListener('resize', () => { shown = -1 })
setInterval(turn, 250)
turn()
// In a browser there is room for the planner from the start.
if (query.has('open') || (!desk && innerHeight > 560)) {
  show(true)
  view.tab = query.get('open') as Tab || 'plan'
  draw()
}
// For looking at in the console, and for the tests in a browser.
Object.assign(window, { harbor: { get company() { return company }, turn, draw } })
