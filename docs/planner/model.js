// A port, step by step. 168 steps are one real hour. Every part of a port is counted in points, and a ship needs so many points of each part.
// Money in thousands of dollars. Orders in ships an hour. A ship carries one kind of goods in, and one kind out.
const WEEK = 168
const DIALS = ['Tugs', 'Quay', 'Yard', 'Tanks', 'Sheds', 'Cold rooms', 'Guards', 'Fire crew', 'Packers', 'Customs', 'Trains', 'Gate'], H = DIALS.length
const TUG = 0, QUAY = 1, ROOM = [2, 3, 4], CARE = [5, 6, 7, 8], CUS = 9, PACK = 8, GO = [10, 11], FLOW = [TUG, QUAY, ...ROOM, CUS, ...GO]
// tug: points of tugs for one ship an hour, full or empty. gas: what one visit burns, full or empty.
const SHIPS = [{ name: 'Tanker', tug: .16, gas: 190 }, { name: 'Bulk carrier', tug: .16, gas: 160 }, { name: 'Refrigerated ship', tug: .1, gas: 120 }, { name: 'Container ship', tug: .12, gas: 120 }, { name: 'Guarded courier', tug: .06, gas: 100 }, { name: 'Car carrier', tug: .12, gas: 130 }, { name: 'Heavy-lift ship', tug: .18, gas: 160 }], K = SHIPS.length
// need: points for one ship an hour, one way (customs: only on the way in; packers: only on the way out). stay: steps the goods lie in the port. depth: loads an hour that halve the price.
const g = (id, name, ship, n, stay, depth) => ({ id, name, ship, need: DIALS.map((_, d) => n[d] || 0), stay, depth })
const CARGO = [
  g('oil', 'Oil', 0, { 1: .05, 3: .24, 7: .06, 10: .12 }, 40, 128),
  g('petrol', 'Petrol', 0, { 1: .05, 3: .12, 7: .24, 11: .08 }, 36, 108),
  g('wine', 'Wine', 0, { 1: .05, 3: .16, 8: .12, 9: .12, 11: .08 }, 44, 84),
  g('ore', 'Iron ore', 1, { 1: .14, 2: .14, 10: .22 }, 50, 140),
  g('timber', 'Timber', 1, { 1: .1, 2: .18, 7: .1, 11: .1 }, 50, 116),
  g('wheat', 'Wheat', 1, { 1: .05, 4: .24, 10: .16 }, 40, 128),
  g('cement', 'Cement', 1, { 1: .08, 4: .14, 11: .24 }, 40, 116),
  g('fruit', 'Fruit', 2, { 1: .07, 5: .2, 8: .1, 11: .12 }, 20, 96),
  g('fish', 'Fish', 2, { 1: .1, 5: .3, 11: .06 }, 20, 90),
  g('medicine', 'Medicine', 2, { 1: .03, 5: .13, 6: .14, 9: .22, 11: .02 }, 30, 64),
  g('flowers', 'Flowers', 2, { 1: .04, 5: .14, 8: .24, 11: .05 }, 18, 70),
  g('gadgets', 'Gadgets', 3, { 1: .04, 4: .1, 6: .16, 9: .2, 11: .03 }, 36, 76),
  g('clothes', 'Clothes', 3, { 1: .05, 4: .18, 9: .14, 10: .1 }, 36, 90),
  g('coffee', 'Coffee', 3, { 1: .05, 4: .22, 9: .04, 10: .16 }, 40, 84),
  g('fireworks', 'Fireworks', 3, { 1: .04, 4: .08, 7: .3, 9: .1, 11: .02 }, 36, 52),
  g('glassware', 'Glassware', 3, { 1: .04, 4: .1, 8: .3, 11: .04 }, 36, 64),
  g('perfume', 'Perfume', 4, { 1: .03, 6: .14, 7: .2, 9: .14, 11: .01 }, 34, 58),
  g('paintings', 'Paintings', 4, { 1: .03, 5: .08, 6: .22, 8: .24, 9: .06, 11: .01 }, 34, 52),
  g('gems', 'Gems', 4, { 1: .03, 6: .4, 9: .08, 11: .01 }, 30, 52),
  g('cars', 'Cars', 5, { 1: .06, 2: .22, 9: .16, 10: .1 }, 44, 90),
  g('tractors', 'Tractors', 5, { 1: .1, 2: .2, 11: .18 }, 44, 70),
  g('motorbikes', 'Motorbikes', 5, { 1: .05, 2: .12, 6: .16, 8: .16, 11: .05 }, 40, 70),
  g('turbines', 'Wind turbines', 6, { 1: .14, 2: .26, 11: .16 }, 50, 52),
  g('boats', 'Boats', 6, { 1: .1, 2: .14, 8: .24, 9: .1, 11: .04 }, 44, 52),
  g('engines', 'Train engines', 6, { 1: .14, 2: .1, 10: .3 }, 40, 58),
]
const N = CARGO.length
const RULES = { slack: [1.2, 1.32, 1.19, 1.19, 1.19, 1.1, 1.1, 1.1, 1.1, 1.1, 1.13, 1.13], berth: 3, due: 36, more: 1.2, turn: 6, book: 60, half: 1.2, full: 100, lose: +(typeof process !== 'undefined' && process.env.LOSE || 10), most: 2, bad: .05, lump: .6, door: .6, office: 1.08, burst: .35, desk: 30, ahead: 1.3, tugs: 1.2, team: +(typeof process !== 'undefined' && process.env.TEAM || .1) }
// Points work together: each one makes all the points of its part this much better.
const can = (v) => v * (1 + RULES.team * (v - 1))
let PRICE = CARGO.map((C) => 330 * C.need.reduce((a, b, d) => a + (d === CUS || d === PACK ? b / 2 : b), 0)) // what a ship's load brings in an ordinary place; set by balance.js
const setPrices = (p) => { PRICE = p.slice() }, setGas = (v) => SHIPS.forEach((s, k) => s.gas = v[k])
const roll = (st) => { st.a = (st.a + 0x6d2b79f5) >>> 0; let t = st.a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const rng = (seed) => { const d = { a: seed >>> 0 }; return () => roll(d) }
const ones = (n) => Array(n).fill(1), nils = (n) => Array(n).fill(0), sum = (a) => a.reduce((x, y) => x + y, 0)
// A port: buys and sells: how prices here differ. need: how much more of a part each ship takes. big: how much each kind of ship carries. gas, tax.
const PLAIN = { name: 'Plain', buys: ones(N), sells: ones(N), need: ones(H), big: ones(K), gas: 1, tax: .1 }
// News: in and out: prices. need: like a port's. gas. deep: buyers for a good. big: like a port's. run: how much one perfect ship counts.
const CALM = { in: ones(N), out: ones(N), need: ones(H), gas: 1, deep: ones(N), big: ones(K), run: 1 }
const bigOf = (port, news, s) => port.big[s] * news.big[s], gasOf = (port, news, s) => SHIPS[s].gas * port.gas * news.gas, kindOf = (y) => CARGO[y[0] >= 0 ? y[0] : y[1]].ship
// What one load brings when n ships an hour carry it, and other ports of the company bring as many loads as `others` says.
const net = (port, news, dir, c, n, others = 0) => PRICE[c] * (dir ? port.sells : port.buys)[c] * (dir ? news.out : news.in)[c] * (1 - port.tax) / (1 + (n * bigOf(port, news, CARGO[c].ship) + others) / (CARGO[c].depth * news.deep[c]))
// Points a ship takes of a part.
const takes = (s, a, b, big, d) => d === TUG ? SHIPS[s].tug : big * ((a >= 0 && d !== PACK ? CARGO[a].need[d] : 0) + (b >= 0 && d !== CUS ? CARGO[b].need[d] : 0))

function newPort(seed) { return { t: 0, a: seed >>> 0, cash: 0, next: Array(K).fill(-1), sheet: [], queue: [], berth: [], along: nils(K), tug: 0, wait: nils(N), free: nils(N), exp: nils(N), bad: nils(N), day: nils(H), slow: nils(H), run: 0, stamp: 0, id: 0, log: newLog() } }
function newLog() { return { hours: 0, calls: 0, late: 0, gone: 0, perfect: 0, paid: 0, gas: 0, base: 0, extra: 0, spoilt: 0, rot: nils(N), turned: nils(H), full: nils(H), use: nils(H), landed: nils(N), sent: nils(N), came: nils(N), left: nils(N), wentIn: nils(N), wentOut: nils(N) } }
// A ship that brings less than her gas earns nothing, but never costs the port money.
// Reliability, 0 to 100: a perfect ship adds one, any other takes some away. Every ship pays that many percent more, so double at 100.
const mult = (st) => 1 + (RULES.most - 1) * Math.min(1, st.run / RULES.full)
function miss(st) { st.run = Math.max(0, Math.min(st.run, RULES.full) - RULES.lose); st.stamp = Math.max(0, st.stamp - RULES.lose) }
// Ships are booked ahead. One the port has no hands for is told so, and is turned away when it comes.
function book(st, port, plan, news, others, lv) {
  if (!st.tok) st.tok = Array(H).fill(1e9)
  for (const d of FLOW) { const c = can(lv[d]) * RULES.office / (port.need[d] * news.need[d]); st.tok[d] = Math.min(st.tok[d] + c / WEEK, c * RULES.burst + .3) }
  for (let s = 0; s < K; s++) { const y = plan.l.find((z) => z[2] > 0 && kindOf(z) === s); if (!y) { st.next[s] = -1; continue }
    const [a, b, n] = y, gap = WEEK / n, big = bigOf(port, news, s); if (st.next[s] < 0) st.next[s] = st.t + RULES.book + (st.turn ? RULES.turn : 0) + roll(st) * gap
    while (st.next[s] <= st.t + RULES.book) { const at = st.next[s] + (roll(st) - .5) * .7 * Math.min(gap, 40), qa = a >= 0 ? CARGO[a].need[QUAY] : 0, qb = b >= 0 ? CARGO[b].need[QUAY] : 0
      let no = -1, worst = 0; for (const d of FLOW) { const k = takes(s, a, b, big, d); if (k > 0 && st.tok[d] < k && (k - st.tok[d]) / k > worst) { no = d; worst = (k - st.tok[d]) / k } } if (no < 0) for (const d of FLOW) st.tok[d] -= takes(s, a, b, big, d)
      st.sheet.push({ id: ++st.id, s, a, b, qa, qb, big, at, no, due: RULES.due + RULES.more * (qa + qb) * big * Math.max(1, port.need[QUAY] * news.need[QUAY]) * WEEK / RULES.berth / RULES.slack[QUAY], left: a >= 0 ? big : 0, load: b >= 0 ? big : 0, send: b >= 0 ? big : 0, pay: a >= 0 ? big * net(port, news, 0, a, n, others ? others.in[a] : 0) : 0, sell: b >= 0 ? big * net(port, news, 1, b, n, others ? others.out[b] : 0) : 0, gas: gasOf(port, news, s) })
      st.next[s] += gap } } }
function turn(st, lv) { st.turn = { id: st.id, by: st.t + RULES.book + 48, lv: st.turn ? st.turn.lv.map((v, d) => Math.max(v, lv[d])) : lv.slice() }; st.next = Array(K).fill(-1) }
function turned(st, plan) { if (!st.turn) return false; if (st.t < st.turn.by) for (const l of [st.sheet, st.queue, st.berth]) for (const x of l) if (x.id <= st.turn.id) return false
  // Room that is gone cannot hold what lay in it: goods the new plan does not land are sent off.
  for (let c = 0; c < N; c++) if (!plan.l.some((y) => y[0] === c && y[2] > 0)) { st.log.left[c] += st.wait[c] + st.free[c]; st.wait[c] = st.free[c] = 0 }
  st.turn = null; return true }
function step(st, port, plan, news, others) {
  const L = st.log, t = st.t, S = RULES.slack; if (st.P !== plan) { st.P = plan; st.half = DIALS.map((_, d) => { let i = 0, o = 0; for (const [a, b, n] of plan.l) { if (a >= 0) i += n * CARGO[a].need[d]; if (b >= 0) o += n * CARGO[b].need[d] } return i + o ? Math.max(.12, Math.min(1, o / (i + o) * RULES.half)) : 1 }); st.A = CARGO.map((_, c) => c).filter((c) => plan.l.some((y) => y[2] > 0 && (y[0] === c || y[1] === c)) || st.wait[c] + st.free[c] + st.exp[c] > 1e-9 || [st.sheet, st.queue, st.berth].some((l) => l.some((x) => x.a === c || x.b === c))) } const A = st.A
  const cap = Array(H), LV = st.turn ? plan.lv.map((v, d) => Math.max(v, st.turn.lv[d])) : plan.lv // while the last ships of the old plan are here the port has the points of both
  for (let d = 0; d < H; d++) cap[d] = (LV[d] > 0 ? can(LV[d]) + (d > 1 && d < CUS ? RULES.lump : 0) : 0) / (port.need[d] * news.need[d]) * S[d]
  book(st, port, plan, news, others, LV)
  const nb = Math.max(2, Math.round(can(LV[QUAY]) / RULES.berth)), rate = cap[QUAY] / WEEK / nb // quay work a step at one berth
  st.tug = Math.min(st.tug + cap[TUG] / WEEK, cap[TUG] * RULES.tugs / 6 + .2)
  for (let i = st.sheet.length - 1; i >= 0; i--) if (st.sheet[i].at <= t) { const x = st.sheet[i]; st.sheet.splice(i, 1); if (x.no < 0) st.queue.push(x); else { L.gone++; L.calls++; L.late++; miss(st); L.turned[x.no]++; if (st.watch) st.watch(x, 'left', 0) } }
  if (st.queue.length > 1) st.queue.sort((x, y) => x.at - y.at)
  // What lies here, in points of each part.
  const use = nils(H), ex = nils(H)
  for (const c of A) { const q = st.wait[c] + st.free[c] + st.exp[c]; if (q > 0) { const C = CARGO[c], k = WEEK / C.stay; for (let d = 2; d < CUS; d++) use[d] += (d === PACK ? st.exp[c] : q) * C.need[d] * k; for (const d of ROOM) ex[d] += st.exp[c] * C.need[d] * k } }
  const fits = (c, n, half) => { const C = CARGO[c], k = WEEK / C.stay; for (const d of ROOM) if (C.need[d]) { const r = (half ? Math.min(cap[d] - use[d], cap[d] * st.half[d] - ex[d]) : cap[d] - use[d]) / (C.need[d] * k); if (r < n) n = Math.max(0, r) } return n }
  const papers = () => { let n = 0; for (const c of A) if (st.wait[c] > 0) n += st.wait[c] * CARGO[c].need[CUS]; for (const y of st.berth) if (y.a >= 0) n += y.left * CARGO[y.a].need[CUS]; return n * WEEK }
  const slow = (c) => { for (const d of GO) if (CARGO[c].need[d] && st.slow[d] > 6) return d; return -1 }
  // Whether a ship may come alongside, and if not, which part of the port is in the way (-1: none).
  const bars = (x) => { if (st.tug < SHIPS[x.s].tug - 1e-9 && st.tug < cap[TUG] * RULES.tugs / 6 + .2 - 1e-6) return TUG
    if (x.a >= 0) { const C = CARGO[x.a]; if (C.need[CUS] && papers() > cap[CUS] * RULES.desk) return CUS
      for (const d of ROOM) if (C.need[d]) { let on = 0; for (const y of st.berth) if (y.a >= 0) on += y.left * CARGO[y.a].need[d] * WEEK / CARGO[y.a].stay; if (cap[d] - use[d] - on < C.need[d] * WEEK / C.stay * RULES.door * x.big) { const z = slow(x.a); return z < 0 ? d : z } } }
    if (x.b >= 0) { let own = 0; for (const y of st.berth) if (y.b === x.b) own += y.load - y.send; if (st.exp[x.b] - own < RULES.door * x.big && x.send > .05 * x.big) { const z = slow(x.b); return z >= 0 ? z : ROOM.find((d) => CARGO[x.b].need[d]) ?? GO.find((d) => CARGO[x.b].need[d]) } }
    return -1 }
  for (let i = 0; i < st.queue.length;) { const x = st.queue[i], need = Math.max((x.qa + x.qb) * x.big / rate, st.along[x.s])
    if (t - x.at + need > x.due) { st.queue.splice(i, 1); L.gone++; L.calls++; L.late++; miss(st); L.turned[x.why ?? QUAY]++; if (st.watch) st.watch(x, 'left', 0); continue }
    if (st.berth.length < nb && (x.bar = bars(x)) < 0) { x.in0 = t; st.tug -= SHIPS[x.s].tug; L.use[TUG] += SHIPS[x.s].tug * WEEK; st.berth.push(x); st.queue.splice(i, 1); continue }
    x.why = st.berth.length >= nb ? QUAY : x.bar; i++ }
  for (let s = 0; s < K; s++) st.along[s] *= 1 - 1 / 72
  const put = (c, n, e) => { const C = CARGO[c], k = WEEK / C.stay; for (let d = 2; d < CUS; d++) if (d !== PACK || e) use[d] += n * C.need[d] * k; if (e) for (const d of ROOM) ex[d] += n * C.need[d] * k }
  // One that has lain here far too long sails as she is, paid for what was moved. So nothing can block a berth for good.
  for (let i = 0; i < st.berth.length;) { const x = st.berth[i]; let work = rate, stuck = false; if (t - x.at > x.due * 2) { if (x.left > 0) { x.pay *= 1 - x.left / x.big; x.left = 0 } if (x.load > 0) { x.sell *= 1 - x.load / x.big; x.load = 0; x.send = 0 } }
    if (x.left > 1e-9) { const want = Math.min(x.left, work / x.qa), n = fits(x.a, want); x.left -= n; st.wait[x.a] += n; put(x.a, n); L.landed[x.a] += n; work -= want * x.qa; if (n < want - 1e-9) { stuck = true; work = 0 } }
    if (!stuck && x.left <= 1e-9 && x.load > 1e-9 && work > 1e-9) { const want = Math.min(x.load, work / x.qb), n = Math.min(want, st.exp[x.b]); x.load -= n; st.exp[x.b] -= n; put(x.b, -n, true); L.sent[x.b] += n; if (n < want - 1e-9 && x.send < 1e-6 && st.exp[x.b] < 1e-6) x.load = 0 } // nothing more is coming: she sails with what she has
    if (x.left <= 1e-9 && x.load <= 1e-9) { const stay = t + 1 - x.at, late = stay > x.due, m = mult(st), pay = (c, v) => { if (c < 0) return 0; const q = Math.min(x.big, st.bad[c]); st.bad[c] -= q; if (q / x.big > RULES.bad) x.foul = true; L.spoilt += v * q / x.big; L.rot[c] += q / x.big; return v * (1 - q / x.big) }
      const ga = pay(x.a, x.pay), gb = pay(x.b, x.sell), base = Math.max(0, ga + gb - x.gas), got = base * m * (port.city || 1); if (x.a >= 0) L.wentIn[x.a]++; if (x.b >= 0) L.wentOut[x.b]++; L.paid += ga + gb; L.base += base; L.gas += x.gas; L.extra += got - base; st.cash += got; L.calls++; if (late) L.late++; if (late || x.foul) miss(st); else { st.run = Math.min(RULES.full, st.run + news.run); st.stamp += news.run; L.perfect++ } if (st.watch) st.watch(x, late ? 'late' : x.foul ? 'spoilt' : 'perfect', got)
      st.along[x.s] += (t + 1 - x.in0 - st.along[x.s]) * .4; st.berth.splice(i, 1); continue }
    i++ }
  // Customs clears what has landed; buyers fetch it; goods for the ships to come are brought in. Trains and trucks are shared by all who want them.
  let paper = 0; for (const c of A) if (st.wait[c] > 0) { if (CARGO[c].need[CUS] === 0) { st.free[c] += st.wait[c]; st.wait[c] = 0 } else paper += st.wait[c] * CARGO[c].need[CUS] / 4 }
  if (paper > 0) { const k = Math.min(1, cap[CUS] / WEEK / paper) / 4; if (k < .2499) L.full[CUS]++; for (const c of A) if (st.wait[c] > 0) { const n = st.wait[c] * k; st.wait[c] -= n; st.free[c] += n; L.use[CUS] += n * CARGO[c].need[CUS] * WEEK } }
  const bring = [], fetch = [], want = nils(H), ask = (C, n) => { for (const d of GO) want[d] += n * C.need[d] }
  for (const c of A) if (st.free[c] > 1e-12) { const C = CARGO[c], n = st.free[c] / Math.max(4, C.need[CUS] ? C.stay - 8 : C.stay); fetch.push([c, n]); ask(C, n) }
  for (const l of [st.berth, st.queue, st.sheet]) for (const x of l) if (x.send > 1e-9 && x.no < 0) { const C = CARGO[x.b], here = l === st.berth && x.left <= 1e-9; if (here || t >= x.at - RULES.ahead * C.stay) { const n = Math.min(x.send, (here ? 4 : 1) / C.stay * x.big); bring.push([x, n, here]); ask(C, n) } }
  const go = nils(H); for (const d of GO) { go[d] = want[d] > cap[d] / WEEK ? cap[d] / WEEK / want[d] : 1; L.use[d] += want[d] * go[d] * WEEK; st.slow[d] = go[d] < .999 ? st.slow[d] + 1 : Math.max(0, st.slow[d] - 2); if (go[d] < .999) L.full[d]++ }
  const by = (C) => Math.min(...GO.map((d) => C.need[d] ? go[d] : 1))
  for (const [c, n] of fetch) { const k = n * by(CARGO[c]); st.free[c] -= k; L.left[c] += k; put(c, -k) }
  for (const [x, n, here] of bring) { let m = n * by(CARGO[x.b]); if (!here) m = fits(x.b, m, true); x.send -= m; st.exp[x.b] += m; L.came[x.b] += m; put(x.b, m, true) }
  // Goods brought for a ship that sailed on go home again.
  if (t % 6 === 0) for (const c of A) if (st.exp[c] > .01) { let due = 0; for (const l of [st.berth, st.queue, st.sheet]) for (const x of l) if (x.b === c && x.no < 0) due += x.load - x.send; const back = Math.max(0, st.exp[c] - due) / 3; st.exp[c] -= back; L.came[c] -= back }
  // What has no cold room spoils, what has no guard goes missing, what has no fire crew by it burns, what has no packer breaks. It is the average of 24 steps that counts, not one busy moment.
  for (const d of CARE) { st.day[d] += (use[d] - st.day[d]) / 24; if (st.day[d] > cap[d] && use[d] > 1e-9) { L.full[d]++; const bare = 1 - cap[d] / st.day[d]; for (const c of A) { const C = CARGO[c], q = d === PACK ? st.exp[c] : st.wait[c] + st.free[c] + st.exp[c]; if (C.need[d] && q > 0) st.bad[c] += q / C.stay * bare / 2 } } }
  for (let d = 2; d < CUS; d++) L.use[d] += use[d]
  L.hours++; st.t++
}
// How much of each part was in use, in shares of its points, from what went on.
function busy(L, lv, port, news) { const h = Math.max(1, L.hours); return L.use.map((u, d) => { if (d === QUAY) { u = 0; for (let c = 0; c < N; c++) u += (L.landed[c] + L.sent[c]) * CARGO[c].need[QUAY] * WEEK } return lv[d] ? u / h * port.need[d] * news.need[d] / can(lv[d]) : 0 }) }
if (typeof module !== 'undefined') module.exports = { WEEK, H, N, K, DIALS, TUG, QUAY, ROOM, CARE, CUS, PACK, GO, SHIPS, CARGO, RULES, PLAIN, CALM, get PRICE() { return PRICE }, setPrices, setGas, can, mult, roll, rng, sum, net, bigOf, gasOf, kindOf, takes, busy, newPort, newLog, turn, turned, step }
