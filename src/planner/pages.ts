// What stands on the planner's pages, as markup. Everything here is asked of the company and nothing is worked out twice; `patch` puts it on the page.
import { GOODS } from '../sim/balance/goods'
import { MOST_POINTS, SHARE, SIZES, VOUCHERS, VOUCHER_PAYS } from '../sim/balance/growth'
import { PART_KEYS, SHIP_KEYS, type Story } from '../sim/balance/news'
import { CARE, CUSTOMS, PACKERS, PARTS } from '../sim/balance/parts'
import { SHIPS } from '../sim/balance/ships'
import { FLEETS, type Company, type Report } from '../sim/company'
import { CARRIES, missing } from '../sim/plan'
import { kindOf } from '../sim/port'
import { failed, shipsOf, type Draft, type Stint } from '../sim/stint'
import { gas, good as goodPicture, part as partPicture, ship } from './pictures'
import { FOR, ILL, LACK, LOST, NAME, WELL, able, arrow, count, each, good, goodName, howMany, list, money, percent, share, shipName, shipNames, span, tell, work } from './words'

export type Tab = 'plan' | 'goods' | 'performance' | 'company'
export interface View {
  tab: Tab
  open: string // The one thing that is opened up: `way:<line>:<way>`, `kinds`, `voucher:<place>`, `stint:<beat>`, or nothing.
  report: Report | null // What went on while the player was away, as it was when the planner was opened.
}
export const TABS: [Tab, string][] = [['plan', 'Plan'], ['goods', 'Goods'], ['performance', 'Performance'], ['company', 'Company']]
const WAYS = [0, 1] as const, WAY = ['Comes in', 'Goes out']
const button = (text: string, act: string, on = true, look = '', more = '') => `<button class="btn ${look}" ${act} ${on ? '' : 'aria-disabled="true"'} ${more}>${text}</button>`
const stepper = (less: string, more: string, value: number | string, canLess: boolean, canMore: boolean, name: string) =>
  `<div class="step"><button ${less} aria-label="One less: ${name}" ${canLess ? '' : 'aria-disabled="true"'}>−</button><b class="num">${value}</b><button ${more} aria-label="One more: ${name}" ${canMore ? '' : 'aria-disabled="true"'}>+</button></div>`

// ---- how things stand

const mine = (c: Company) => [...new Set(c.lines.flatMap(([comesIn, goesOut]) => [comesIn, goesOut]).filter((one) => one >= 0))]
// How one part of the port is doing, in a word or two, and whether it is the trouble. `plan`: the one on the table, or the one that runs.
export function standing(c: Company, part: number, plan: Draft = c): { text: string, bad: boolean } {
  if (missing(plan.lines, plan.placed).some((one) => one[1] === part)) return { text: 'needs a point', bad: true }
  if (!c.uses(part, plan.lines)) return { text: 'not needed', bad: false }
  const lost = c.recent.filter((one) => one.fate === 'spoilt' && one.part === part), gone = c.recent.filter((one) => one.fate === 'gone' && one.part === part).length
  if (gone > 1 || (gone && c.recent.length < 15)) return { text: `turned ${gone} away`, bad: true }
  if (lost.length > 1 || (lost.length && c.recent.length < 15)) return { text: `${goodName(lost.at(-1)!.good)} ${LOST[part]}`, bad: true }
  const full = c.port.meter[part]
  return { text: full < 0.03 ? '' : full < 0.5 ? 'lots of room' : full < 0.85 ? 'some room' : full < 1.02 ? 'nearly full' : 'full', bad: false }
}
// Its points, filled as far as those at work are in use. Points put here or taken away by a plan that has not been started look like it.
const cells = (c: Company, part: number, bad: boolean) => {
  const own = c.placed[part], had = c.stint.plan.placed[part], full = c.port.meter[part] * had
  return `<div class="cells${bad ? ' bad' : ''}" role="img" aria-label="${count(own, 'point')}">${Array.from({ length: Math.max(own, had) }, (_, k) =>
    `<i${k >= had ? ' class="more"' : k >= own ? ' class="less"' : ''}><u style="width:${Math.round(Math.max(0, Math.min(1, full - k)) * 100)}%"></u></i>`).join('')}</div>`
}
// How much one ship takes of a part, in three steps.
const weight = (need: number) => need <= 0 ? 0 : need < 0.09 ? 1 : need < 0.17 ? 2 : 3
const WEIGHTS = [[3, 'A lot'], [2, 'Some'], [1, 'A little']] as const

// What a good comes to, one way on fleet `k`: the one it carries now, or another in its place. Other fleets that carry it too bring its price down with them.
function haul(c: Company, k: number, way: 0 | 1, one = c.lines[k][way]) {
  const line = c.lines[k], [unit, name] = GOODS[one].unit, crates = unit * c.holds(kindOf(line)), others = c.trade(way, one, k), pays = (ships: number) => c.pays(way, one, others + ships)
  return { name, others, many: Math.round(crates * line[2]), each: pays(line[2]) * 1000 / crates, next: pays(line[2] + 1) * 1000 / crates, sum: pays(line[2]) * line[2], news: (way ? c.days.out : c.days.in)[one], voucher: c.used.some((v) => v.good === one) }
}

// ---- the plan

// A story is shown by something it is about, and by something of the player's own if there is any.
function about(story: Story, own: number[]): string {
  const goods = GOODS.map((_, one) => one).filter((one) => [story.in, story.out, story.deep].some((of) => of?.[GOODS[one].id]))
  if (goods.length) return goodPicture(goods.find((one) => own.includes(one)) ?? goods[0])
  const [need] = Object.keys(story.need ?? {}), [big] = Object.keys(story.big ?? {})
  return need ? partPicture(PART_KEYS.indexOf(need as never)) : big ? ship(SHIP_KEYS.indexOf(big as never)) : story.gas ? gas : partPicture(0)
}
const news = (c: Company) => `<section id="news">${c.stories.map(({ story, ends }, k) => {
  const left = ends - c.hour
  return `<article class="plate" data-tip="news:${k}" tabindex="0">${about(story, mine(c))}<div><small><span>${['Everywhere', c.place.region, c.place.name][k]}</span><span>${span(left)} left</span></small><h3>${story.name}</h3><p>${tell(story, mine(c)).join('. ')}</p></div></article>`
}).join('')}</section>`

function way(c: Company, k: number, which: 0 | 1, open: string): string {
  const line = c.lines[k], one = line[which], key = `way:${k}:${which}`, act = `class="way" id="w${k}-${which}" data-do="open" data-key="${key}" aria-expanded="${open === key}"`
  if (one < 0) return `<button ${act}>${goodPicture(-1)}<span><b>Nothing</b><small>sails empty</small></span></button>`
  const z = haul(c, k, which)
  return `<button ${act} data-tip="${key}">${goodPicture(one)}<span><b>${GOODS[one].name}</b><small>${z.many.toLocaleString('en-US')} × ${each(z.each)}</small></span><span class="sum"><b class="num">${money(z.sum)}</b><small>${arrow(z.news)}</small></span></button>`
}
// The goods to choose from, one way.
function choices(c: Company, k: number, which: 0 | 1): string {
  const line = c.lines[k], kind = kindOf(line)
  const option = (one: number) => {
    const picked = line[which] === one
    if (one < 0) return `<button class="option" id="o-1" data-do="carry" data-k="${k}" data-way="${which}" data-good="-1" aria-pressed="${picked}">${goodPicture(-1)}<span><b>Nothing</b><small>sail empty</small></span></button>`
    const z = haul(c, k, which, one)
    return `<button class="option" id="o${one}" data-do="carry" data-k="${k}" data-way="${which}" data-good="${one}" data-tip="good:${one}:${which}" aria-pressed="${picked}">${goodPicture(one)}<span><b>${GOODS[one].name}</b><small><span class="num">${money(z.sum)}</span> ${arrow(z.news)}${z.voucher ? ' voucher' : ''}</small></span></button>`
  }
  return `<div class="tray" id="tray"><p>${WAY[which]} on your ${shipNames(kind)}.</p><div>${CARRIES[kind].map(option).join('')}${line[1 - which] >= 0 ? option(-1) : ''}</div></div>`
}
function lines(c: Company, { open }: View): string {
  const size = SIZES.filter(({ from }) => c.points >= from).at(-1)!
  return `<section id="lines" class="plate${c.lines.length > 4 ? ' tight' : ''}"><div class="line head"><span data-tip="size" tabindex="0">${size.name} ships <i class="i">i</i></span><span>An hour</span><span>Comes in</span><span>Goes out</span><span>Gas</span><span>Makes an hour</span><span></span></div>${c.lines.map((line, k) => {
    const kind = kindOf(line), was = c.trades(line, c.stint.plan.lines), { ways, gas: burns, net } = c.earns(k), key = WAYS.find((which) => open === `way:${k}:${which}`)
    return `<div class="line" id="l${k}"><span class="who" data-tip="ship:${kind}" tabindex="0">${ship(kind)}<b>${SHIPS[kind].name}</b></span>${
      `<div class="many">${stepper(`id="s${k}-" data-do="send" data-k="${k}" data-by="-1"`, `id="s${k}+" data-do="send" data-k="${k}" data-by="1"`, howMany(line[2]), line[2] > 1, line[2] < 60 / c.size, SHIPS[kind].name)}${
        line[2] >= 2 && c.lines.length < FLEETS ? `<button class="split" id="h${k}" data-do="split" data-k="${k}" data-tip="split">Split</button>` : ''}${was === c.trades(line) ? '' : `<small>${was ? `was ${howMany(was)}` : 'new'}</small>`}</div>`
    }${way(c, k, 0, open)}${way(c, k, 1, open)}<span class="burn">${gas}<span class="num">${money(-burns)}</span></span><b class="num net">${ways[0] + ways[1] < burns ? good(false, 'less than gas') : money(net)}</b>${
      c.lines.length > 1 ? `<button class="x" id="x${k}" data-do="drop" data-k="${k}" aria-label="Send for no more of these ${shipNames(kind)}">✕</button>` : '<span></span>'
    }</div>${key === undefined ? '' : choices(c, k, key)}`
  }).join('')}${adding(c, open === 'kinds')}</section>`
}
function adding(c: Company, open: boolean): string {
  if (c.lines.length >= FLEETS) return ''
  if (!open) return `<div class="add">${button('+ Add ships', 'id="add" data-do="open" data-key="kinds"')}</div>`
  return `<div class="tray" id="kinds"><p>Which ships should come too?</p><div>${SHIPS.map((_, kind) => kind).map((kind) => `<button class="option tall" id="k${kind}" data-do="add" data-kind="${kind}" data-tip="ship:${kind}">${ship(kind)}<b>${SHIPS[kind].name}</b></button>`).join('')}</div></div>`
}
function sum(c: Company): string {
  const each = c.multiplier, now = c.expected, last = c.hours.at(-1), wait = c.settling, { changed } = c
  return `<footer id="sum" class="plate"><p data-tip="sum" tabindex="0"><span>If every ship is served</span> <span class="num">${money(now / each)} × ${each.toFixed(2)}</span> = <b class="num big">${money(now)}</b> an hour <i class="i">i</i></p><p class="soft">${
    changed ? `<b>Not started yet.</b> ${c.place.name} still runs your old plan, for <b class="num">${money(c.expects(c.stint.plan.lines))}</b> an hour.`
      : wait ? `<b>Your new plan starts to pay in about ${count(wait, 'minute')}.</b> Ships already on their way come first.` : last === undefined ? 'Your first hour is still running.' : `Last hour you made <b class="num">${money(last)}</b>.`
  }</p><div class="row">${changed ? button('Drop changes', 'id="revert" data-do="revert"') : ''}${button('Undo', 'id="undo" data-do="undo"', c.canUndo)}</div></footer>`
}
function points(c: Company): string {
  const full = c.points >= MOST_POINTS, can = c.affords, lack = c.missing
  const have = Math.min(100, Math.floor(c.purse / c.pointPrice * 100))
  return `<section id="points" class="plate"><div class="top"><div><h2>Points</h2><p>${c.spare ? good(true, `<b>${c.spare} to place</b>`) : `<span class="soft">all ${c.points} placed</span>`}</p></div>${
    full ? `<p class="soft">That’s all a port can have. Money piles up from here.</p>`
      : `<div class="buy">${can > 1 ? button(`Buy ${can}`, 'id="buyall" data-do="buyall"') : ''}${button(`Buy a point<span class="price"><i class="coin"></i>${c.free ? 'free' : money(c.pointPrice)}</span>`, 'id="buy" data-do="buy" data-tip="buy"', can > 0, 'gold', can ? '' : `style="--have:${have}%"`)}</div>`
  }</div>${lack.length ? `<p class="alarm" role="alert">${lack.slice(0, 2).map(([one, part]) => `${one < 0 ? 'Ships' : GOODS[one].name} can’t do without ${NAME[part]}.`).join(' ')} Give at least one point.</p>` : ''}<div class="parts">${PARTS.map((name, part) => {
    const { text, bad } = standing(c, part), own = c.placed[part], had = c.stint.plan.placed[part], odd = c.days.need[part]
    return `<div class="part${c.uses(part) ? '' : ' idle'}${bad ? ' bad' : ''}" id="p${part}"><span class="name" data-tip="part:${part}" tabindex="0">${partPicture(part)}<b>${name}</b>${able(odd) || '<i class="i">i</i>'}</span><small class="${bad ? 'down' : 'soft'}">${own === had || bad ? text : [`was ${had}`, had ? text : ''].filter(Boolean).join(', ')}</small>${cells(c, part, bad)}${
      stepper(`id="p${part}-" data-do="place" data-part="${part}" data-by="-1"`, `id="p${part}+" data-do="place" data-part="${part}" data-by="1"`, own, own > 0, c.spare > 0, name)
    }</div>`
  }).join('')}</div>${c.alone ? `<p class="note"><b>${c.place.name} runs itself.</b> Once a day it buys a point and puts it where it’s needed most. It ignores the news. Change anything and it’s yours again.</p>` : ''}</section>`
}

// ---- what went on

// What was wrong with the ships that were not perfect, most first.
function faults(report: Report): string[] {
  const { log } = report, said: string[] = [], turned = log.turned.map((ships, part) => [ships, part]).filter(([ships]) => ships > 0).sort((a, b) => b[0] - a[0])
  if (report.gone) said.push(good(false, `${count(report.gone, 'ship')} turned away: ${turned.filter(([ships]) => ships >= report.gone * 0.15).slice(0, 2).map(([, part]) => LACK[part]).join(', ')}.`))
  log.lost.map((loads, one) => [loads / Math.max(1, log.in[one] + log.out[one]), one]).filter(([share]) => share > 0.02).sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([share, one]) => {
    const part = CARE.filter((care) => GOODS[one].need[care]).reduce((a, b) => log.short[b] > log.short[a] ? b : a)
    said.push(good(false, `${Math.round(share * 100)}% of the ${goodName(one)} ${part === 6 ? 'got stolen' : part === 8 ? 'broke' : LOST[part]}: ${LACK[part]}.`))
  })
  const late = log.late - log.gone
  if (late > 0) said.push(good(false, `${count(late, 'ship')} left late.`))
  return said
}
export function away(c: Company, report: Report): string {
  const { did } = report, said = [good(report.perfect === report.calls, `${report.perfect === report.calls ? 'All' : `${report.perfect} of`} ${count(report.calls, 'ship')} ${report.calls === 1 ? 'was' : 'were'} perfect.`), ...faults(report)]
  if (did) {
    const done = [did.parts.length ? `put ${count(did.parts.length, 'new point')} into ${list([...new Set(did.parts)].map((part) => NAME[part]))}` : '', did.kinds.length ? `added ${list(did.kinds.map(shipNames))}` : '', did.ships ? `sent for ${did.ships > 0 ? 'more' : 'fewer'} ships` : ''].filter(Boolean)
    said.push(`<b>${c.place.name} ran itself${done.length ? `: it ${list(done)}` : ' and changed nothing'}.</b>`)
  }
  for (const { story, ago } of report.began.filter((one) => Object.keys(one.story).length > 1)) said.push(`<b>${story.name}</b> began ${ago < 1 ? 'just now' : `${span(ago)} ago`}.`)
  return `<section id="away" class="plate"><i class="coin" aria-hidden="true"></i><p><small>In the ${span(report.hours)} since you last looked you made</small><b class="num huge">${money(report.made)}</b><small>that’s <b class="num">${money(report.made / report.hours)}</b> an hour</small></p><ul>${said.map((one) => `<li>${one}</li>`).join('')}</ul><button class="x" id="read" data-do="read" aria-label="Close this">✕</button></section>`
}

// ---- how a plan does

const lateOf = (hours: number) => hours > 0.99 && hours < 1.01 ? 'Last hour' : `Last ${span(hours)}`
const perfect = (ships: number, fine: number, name = ' ships') => !ships ? '<span class="soft">no ship yet</span>' : fine === ships ? good(true, ships === 1 ? `1${name && ' ship'} perfect` : `all ${ships}${name} perfect`) : `${fine} of ${ships}${name} perfect`
// What went wrong under a plan, most first.
function troubles(stint: Stint): string[] {
  return ([['gone', 'turned away'], ['spoilt', 'lost goods'], ['late', 'left late']] as const).flatMap(([fate, words]) => {
    const parts = failed(stint, fate).map((ships, part) => [ships, part]).filter(([ships]) => ships).sort((a, b) => b[0] - a[0]), ships = parts.reduce((sum, one) => sum + one[0], 0)
    return ships ? [good(false, `${count(ships, 'ship')} ${words}: ${parts.slice(0, 3).map(([many, part]) => `${LACK[part]}${parts.length > 1 ? ` (${many})` : ''}`).join(', ')}.`)] : []
  })
}
function used(c: Company, stint: Stint): string {
  const runs = stint === c.stint, { lines, placed } = stint.plan, lately = lateOf(c.live.window)
  const bar = (full: number, bad: boolean) => `<td><span class="use${bad ? ' bad' : ''}"><i><u style="width:${share(full)}"></u></i><b class="num">${share(full)}</b></span></td>`
  // What went wrong at a part that was mostly empty has to be explained, or it looks like a mistake.
  const bunched = PARTS.some((_, part) => c.filled(stint, part) < 0.8 && failed(stint, 'gone')[part] + failed(stint, 'spoilt')[part] > 0)
  return `<section class="plate" id="used"><h2>How much each part was used</h2><table><thead><tr><th>Part</th><th>Points</th>${runs ? `<th>${lately}</th>` : ''}<th>Whole plan</th><th>Went wrong</th></tr></thead><tbody>${PARTS.map((name, part) => {
    if (!placed[part] && !c.uses(part, lines)) return ''
    const gone = failed(stint, 'gone')[part], lost = failed(stint, 'spoilt')[part], late = failed(stint, 'late')[part], bad = gone + lost + late > 0
    return `<tr><th scope="row" data-tip="part:${part}" tabindex="0">${partPicture(part)}<b>${name}</b></th><td class="num">${placed[part]}</td>${runs ? bar(c.port.meter[part], false) : ''}${bar(c.filled(stint, part), bad)}<td>${
      bad ? good(false, [gone ? `${gone} turned away` : '', lost ? `${lost} lost goods` : '', late ? `${late} late` : ''].filter(Boolean).join(', ')) : c.uses(part, lines) ? '' : '<span class="soft">no ship needs it</span>'}</td></tr>`
  }).join('')}</tbody></table>${bunched ? '<p class="soft">Ships come in bunches. So a part can look half empty over the hours and still be too small at the busiest moment.</p>' : ''}</section>`
}
function fleets(c: Company, stint: Stint): string {
  const hours = c.ran(stint)
  return `<section class="plate"><h2>What each kind of ship made</h2><div class="fleets">${stint.fleets.slice().sort((a, b) => b[4] - a[4]).map(([comesIn, goesOut, ships, fine, made]) => {
    const kind = kindOf([comesIn, goesOut])
    return `<p>${ship(kind)}<span><b>${SHIPS[kind].name}</b><small>${goodName(comesIn)} in, ${goodName(goesOut)} out</small></span><span class="sum"><b class="num">${money(made / Math.max(hours, 1 / 60))}</b> an hour<small>${perfect(ships, fine)}</small></span></p>`
  }).join('')}</div></section>`
}
// One plan: the one that runs, or one before it.
function record(c: Company, stint: Stint): string {
  const runs = stint === c.stint, { live } = c, hours = c.ran(stint), ships = shipsOf(stint)
  const box = (name: string, sum: string, ...more: string[]) => `<div><small>${name}</small><b class="num huge">${sum}</b><small>an hour</small>${more.map((one) => `<p>${one}</p>`).join('')}</div>`
  const wrong = troubles(stint)
  return `<section class="plate" id="record"><div class="top"><div><h2>${stint.self ? `What ${c.place.name} did by itself` : runs ? 'The plan that runs now' : `Your plan until ${span(c.ago(stint.to))} ago`}</h2><p class="soft">${
    ships || stint.from >= 0 ? `Counted from its first ship, ${runs ? `${span(hours)} ago` : `for ${span(hours)}`}.` : 'Its first ship is still on her way.'
  }</p></div>${runs ? button('Count from now', 'id="count" data-do="count"', ships > 0 && !c.changed) : button('Back to this plan', 'id="now" data-do="open" data-key=""')}</div>${
    ships ? `<div class="boxes">${runs ? box(lateOf(live.window), money(live.hours ? live.made / live.hours : 0), perfect(live.ships, live.perfect)) : ''}${
      box(`Whole plan, ${span(hours)}`, money(stint.made / Math.max(hours, 1 / 60)), perfect(ships, stint.perfect), `<b class="num">${money(stint.made)}</b> in all`)}${
      runs ? box('If every ship were served', money(c.expects(stint.plan.lines)), 'at today’s prices') : ''}</div><ul>${(wrong.length ? wrong : [good(true, 'Nothing went wrong.')]).map((one) => `<li>${one}</li>`).join('')}</ul>`
      : `<p class="blank"><b>The first result comes in about ${count(Math.max(1, c.settling), 'minute')}.</b> Ships that were already on their way belong to the plan before and don’t count here.</p>`
  }</section>`
}
function performance(c: Company, { open }: View): string {
  const shown = c.stints.find(({ to }) => open === `stint:${to}`) ?? c.stint
  const row = (stint: Stint) => {
    const runs = stint === c.stint, ships = shipsOf(stint), hours = c.ran(stint), kinds = [...new Set((stint.fleets.length ? stint.fleets : stint.plan.lines).map(kindOf))]
    return `<button class="stint" data-do="open" data-key="${runs ? '' : `stint:${stint.to}`}" aria-pressed="${stint === shown}"><span class="ships">${kinds.slice(0, 3).map(ship).join('')}</span><span><b>${
      runs ? 'Runs now' : `Until ${span(c.ago(stint.to))} ago`}${stint.self ? ', by itself' : ''}</b><small>${ships ? `${span(hours)}, ${perfect(ships, stint.perfect, '')}` : 'no ship yet'}</small></span><span class="sum"><b class="num">${ships ? money(stint.made / Math.max(hours, 1 / 60)) : '–'}</b><small>an hour</small></span></button>`
  }
  return `<div class="past"><div class="left">${record(c, shown)}${shipsOf(shown) ? used(c, shown) + fleets(c, shown) : ''}</div><section class="plate" id="plans"><h2>Your last plans</h2>${[c.stint, ...c.stints.slice().reverse()].map(row).join('')}${
    c.stints.length ? '' : '<p class="soft">When you start another plan, this one stays here to compare.</p>'}</section>${hourly(c)}</div>`
}
function hourly(c: Company): string {
  const shown = c.hours.slice(-72), most = Math.max(1, ...shown), first = c.hour - shown.length
  const turned = shown.some((_, k) => c.changes(first + k).length)
  return `<section class="plate" id="hourly"><div class="top"><h2>What ${c.place.name} made, hour by hour</h2><p class="soft">Highest: <b class="num">${money(most)}</b></p></div>${
    shown.length ? `<div class="bars" style="--n:${shown.length}">${shown.map((made, k) => {
      const hour = first + k, turn = c.changes(hour)
      return `<button class="bar${turn.length ? ' news' : ''}" data-tip="hour:${hour}" aria-label="${span(c.hour - hour)} ago: ${money(made)}"><i style="height:${(made / most * 100).toFixed(1)}%"></i></button>`
    }).join('')}</div><p class="axis"><span>${span(shown.length)} ago</span><span>${turned ? '<i class="dot"></i> the news changed' : ''}</span><span>now</span></p>` : '<p class="soft blank">The first bar comes after your first full hour.</p>'
  }</section>`
}

// ---- the goods

function goods(c: Company): string {
  const yours = new Set(mine(c)), typical = (kind: number) => c.lines.find((line) => kindOf(line) === kind)?.[2] ?? Math.round(2 / c.size), trades = (which: 0 | 1, one: number) => c.trade(which, one) || typical(GOODS[one].ship)
  const cell = (one: number, part: number) => {
    const need = weight(GOODS[one].need[part])
    return `<td class="w${need}"${need ? ` aria-label="${WEIGHTS.find(([size]) => size === need)![1]}"` : ''}>${'●'.repeat(need)}</td>`
  }
  return `<div class="goods plate"><table><thead><tr><th>What one ship brings here</th><th>Coming in</th><th>Going out</th>${PARTS.slice(1).map((name, k) => `<th class="p" data-tip="part:${k + 1}" tabindex="0">${partPicture(k + 1)}<span>${name}</span></th>`).join('')}</tr></thead>${CARRIES.map((carried, kind) => `<tbody>${carried.map((one, k) => {
    const price = (which: 0 | 1) => `<td class="num">${money(c.pays(which, one, trades(which, one)))} ${arrow((which ? c.days.out : c.days.in)[one])}</td>`
    return `<tr class="${yours.has(one) ? 'yours' : ''}"><th scope="row">${k ? '<i class="of"></i>' : `<i class="of" data-tip="ship:${kind}">${ship(kind)}</i>`}${goodPicture(one)}<b>${GOODS[one].name}</b></th>${price(0)}${price(1)}${PARTS.slice(1).map((_, part) => cell(one, part + 1)).join('')}</tr>`
  }).join('')}</tbody>`).join('')}</table><p class="soft">●●● takes a lot, ●● some, ● a little. Customs only checks what comes in. Packers only wrap what goes out. A ship also burns gas: ${SHIPS.map((_, kind) => `${shipNames(kind)} ${money(c.gas(kind))}`).join(', ')}.</p></div>`
}

// ---- the company

function company(c: Company, { open }: View): string {
  const can = c.free || c.money >= c.voucherPrice, { spare } = c.vouchers, carried = mine(c)
  return `<div class="company"><section class="plate"><h2>Your company has <b class="num">${money(c.money)}</b></h2><p>It gets a tenth of everything ${c.place.name} makes. The rest stays in ${c.place.name} and buys its points.</p><p class="soft">Company money will also buy new ports and everything for your towns. Neither is in the game yet.</p></section><section class="plate"><div class="top"><div><h2>Vouchers</h2><p>One makes a good pay ${percent(VOUCHER_PAYS)}% more in ${c.place.name}, both ways. You can move it once a day.</p></div>${
    button(`Buy a voucher<span class="price"><i class="coin"></i>${c.free ? 'free' : money(c.voucherPrice)}</span>`, 'id="voucher" data-do="voucher"', can, 'gold', can ? '' : `style="--have:${Math.floor(c.money / c.voucherPrice * 100)}%"`)
  }</div><div class="vouchers">${Array.from({ length: VOUCHERS }, (_, k) => {
    const one = c.used[k], key = `voucher:${k}`
    if (!one) return `<div class="slot empty">${k === c.used.length && spare ? button('Use a voucher', 'id="use" data-do="use"') : '<span class="soft">empty</span>'}</div>`
    const wait = c.locked(one)
    return `<button class="slot" id="v${k}" data-do="open" data-key="${key}" aria-expanded="${open === key}" ${wait ? 'aria-disabled="true"' : ''}>${goodPicture(one.good)}<b>${one.good < 0 ? 'Pick a good' : GOODS[one.good].name}</b><small class="${one.good >= 0 && !carried.includes(one.good) ? 'down' : 'soft'}">${wait ? `can move in ${span(wait)}` : one.good >= 0 && !carried.includes(one.good) ? 'your ships don’t carry this' : 'can move now'}</small></button>`
  }).join('')}</div>${c.used.map((one, k) => open !== `voucher:${k}` || c.locked(one) ? '' : `<div class="tray"><p>Which good should pay ${percent(VOUCHER_PAYS)}% more?</p><div>${
    GOODS.map((_, place) => place).filter((place) => !c.used.some((other) => other.good === place)).sort((a, b) => Number(carried.includes(b)) - Number(carried.includes(a))).map((place) => `<button class="option" id="g${place}" data-do="move" data-k="${k}" data-good="${place}">${goodPicture(place)}<span><b>${GOODS[place].name}</b><small>${carried.includes(place) ? 'you trade this' : SHIPS[GOODS[place].ship].name}</small></span></button>`).join('')
  }<button class="option" id="back" data-do="back" data-k="${k}">${goodPicture(-1)}<span><b>Take it back</b></span></button></div></div>`).join('')}${spare ? `<p>${count(spare, 'voucher')} not used yet.</p>` : ''}</section></div>`
}

export const page = (c: Company, view: View): string => `${view.report && view.tab === 'plan' ? away(c, view.report) : ''}${
  view.tab === 'plan' ? `<div class="plan"><div class="left">${news(c)}${lines(c, view)}${sum(c)}</div>${points(c)}</div>` : view.tab === 'goods' ? goods(c) : view.tab === 'performance' ? performance(c, view) : company(c, view)}`

// ---- the notes beside the pointer

export function note(c: Company, key: string): string {
  const [what, first, second] = key.split(':'), k = Number(first)
  const head = (title: string, ...lines: string[]) => `<h3>${title}</h3>${lines.filter(Boolean).map((line) => `<p>${line}</p>`).join('')}`
  // Customs never sees what goes out, and nobody packs what comes in.
  const needs = (one: number, which: number) => WEIGHTS.map(([size, word]) => {
    const parts = PARTS.map((_, part) => part).filter((part) => part && part !== (which ? CUSTOMS : PACKERS) && weight(GOODS[one].need[part]) === size)
    return parts.length ? `<b>${word}</b> of ${list(parts.map((part) => NAME[part]))}` : ''
  }).filter(Boolean).join('<br>')
  switch (what) {
    case 'news': {
      const { story, next, ends } = c.stories[k]
      return head(story.name, tell(story).join('<br>'), `<b>In ${span(ends - c.hour)}: ${next.name}</b><br>${tell(next).join('<br>')}`)
    }
    case 'part': {
      const own = c.place.need[k], now = c.days.need[k], story = c.stories.find((one) => (one.story.need && percent(c.days.need[k]) > 0 && tell(one.story).some((line) => line.startsWith(PARTS[k]))))?.story
      const by = k ? WEIGHTS.map(([size, word]) => {
        const need = mine(c).filter((one) => weight(GOODS[one].need[k]) === size && !(k === CUSTOMS && !c.lines.some((line) => line[0] === one)) && !(k === PACKERS && !c.lines.some((line) => line[1] === one)))
        return need.length ? `<b>${word}</b> for ${list(need.map(goodName))}` : ''
      }) : WEIGHTS.map(([size, word]) => {
        const kinds = c.lines.map(kindOf).filter((kind) => (SHIPS[kind].tug < 0.09 ? 1 : SHIPS[kind].tug < 0.15 ? 2 : 3) === size)
        return kinds.length ? `<b>${word}</b> for ${list(kinds.map(shipNames))}` : ''
      })
      return head(PARTS[k], FOR[k], by.filter(Boolean).join('<br>') || 'Your ships don’t need it.', percent(own) ? `${c.place.name}: ${(own > 1 ? ILL : WELL)[k].toLowerCase()}, ${work(k, own)}` : '', percent(now) ? `${story?.name ?? 'News'}: ${work(k, now)}` : '', c.placed[k] > 1 ? 'The more points it has, the better each one works.' : '')
    }
    case 'call': {
      // A ship in the port, by her number.
      const { berth, queue, sheet } = c.port, call = [...berth, ...queue, ...sheet].find(({ id }) => id === k)
      if (!call) return ''
      const doing = !berth.includes(call) ? 'waiting for a berth' : call.left > 1e-9 ? 'being unloaded' : 'being loaded'
      return head(shipName(call.id), `${SHIPS[call.kind].name}, ${doing}.`, [call.in >= 0 ? `Brings ${goodName(call.in)}` : 'Came empty', call.out >= 0 ? `leaves with ${goodName(call.out)}` : 'leaves empty'].join(', ') + '.')
    }
    case 'ship': {
      const deep = c.place.big[k], now = c.days.big[k]
      return head(SHIPS[k].name, `Carries ${list(CARRIES[k].map(goodName))}. Each ship brings one of them in and takes one out.`, `Burns ${money(c.gas(k))} of gas each visit, full or empty.`, percent(deep) ? `${c.place.name}: deep water, so she carries ${good(deep > 1, `${percent(deep)}% ${deep > 1 ? 'more' : 'less'}`)}` : '', percent(now) ? `News: she carries ${good(now > 1, `${percent(now)}% ${now > 1 ? 'more' : 'less'}`)}` : '')
    }
    case 'way': {
      const which = Number(second) as 0 | 1, line = c.lines[k]
      if (!line || line[which] < 0) return ''
      const z = haul(c, k, which), one = line[which]
      return head(`${GOODS[one].name} ${which ? 'going out' : 'coming in'}`, `${count(z.many, z.name)} an hour at ${each(z.each)} each.`, `With one more ship: ${each(z.next)} each. The more you trade of one thing, the less each one pays.`, z.others ? 'Your other ships carry this too, so they bring its price down together.' : '', percent(z.news) ? `News: the price is ${good(z.news > 1, `${z.news > 1 ? 'up' : 'down'} ${percent(z.news)}%`)}` : '', z.voucher ? good(true, `Voucher: pays ${percent(VOUCHER_PAYS)}% more`) : '', needs(one, which))
    }
    case 'good': return head(GOODS[k].name, needs(k, Number(second)))
    case 'split': return head('Split', 'Half of these ships start to carry something else. As many ships come as before.')
    case 'size': {
      const now = SIZES.findIndex(({ from }) => c.points < from), next = now < 0 ? null : SIZES[now]
      return head('How big your ships are', 'Ships grow with your port.', next ? `At <b>${next.from} points</b> ${next.name.toLowerCase()} ships start to come. Each carries twice as much, so half as many come, and everything in the port takes twice as long.` : 'These are the biggest there are.')
    }
    case 'buy': return head('Buy a point', `${c.place.name} has ${money(c.purse)}. Each point costs more than the last. ${MOST_POINTS} is the most a port can have.`)
    case 'sum': return head('What you make', `After gas, your ships bring ${money(c.expected / c.multiplier)} an hour.`, `Your reliability is <b>${Math.floor(c.port.run)}</b> of 100, so every ship pays <b>${Math.round((c.multiplier - 1) * 100)}% more</b>.`, 'A perfect ship is on time and loses nothing. It adds 1. Any other ship takes away 10.', `The company gets ${Math.round(SHARE * 100)}% of it.`)
    case 'hour': {
      const made = c.hours[k - (c.hour - c.hours.length)], turn = c.changes(k)
      return made === undefined ? '' : head(money(made), `${span(c.hour - k)} ago`, turn.length ? `News that day: ${turn.map(({ name }) => name).join(', ')}` : '')
    }
    default: return ''
  }
}
