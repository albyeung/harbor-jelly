// The sums the economy is made of, each written once: what things cost, what comes in, what is kept, what a name is worth. Every one works from what it is
// given and from `balance/`, and knows nothing of a port at work. `Port` and `Game` say what it is to be worked out for, and keep what comes of it;
// the averages (`outlook.ts`) and the advice ask the same sums. So a number changed in `balance/` is felt in the port, out of sight, in what the
// advice recommends and in the tools that judge the economy, without anybody being told.
import {
  AWAY, CITY_PAYS, COMPANY_SHARE, DROPS, PACE, PAYDAY, PLAIN_SHARE, SPOT, STAGE_PAY, STREAK, TOWN_PAYS, URGENT, WAGE, WINDOW,
} from './balance/pay'
import type { CargoId } from './balance/ports'
import { CONVERT, FOUNDING, RESALE, RESTORING, type Climb } from './balance/prices'
import { CREW_SHARE, ENGINES, FITS, FREIGHT, HAUL, HOLDS, OVERSEAS } from './balance/ships'
import { TRUST } from './balance/standing'
import type { ClassId } from './layout'

const tens = (sum: number): number => Math.round(sum / 10) * 10

// ---- What things cost ----

// The bare price of a level, counted from 0, at the smallest port.
export const climb = ({ first, step, later }: Climb, level: number): number =>
  (later && level >= later.from ? later.first * later.step ** (level - later.from) : first * step ** level)
// What a bare sum comes to at a harbour: by the size of its trade (1 where a thing costs the same everywhere) and the share of a price that is asked there.
export const priced = (sum: number, size: number, thrift: number): number => tens(sum * size * thrift)
export const restoring = (built: number, stage: number): number => built * (stage ? RESTORING * stage : 1)
export const converting = (berth: number, share: number): number => berth * share * CONVERT
export const shipPrice = (size: ClassId, engine: number, fit: CargoId): number => tens((HOLDS[size]?.price ?? 0) * ENGINES[engine].price * FITS[fit].price)
export const resale = (price: number): number => tens(price * RESALE)
// The next port, for a company that has so many.
export const founding = (count: number, size: number): number => Math.round(((FOUNDING.first[count - 1] ?? FOUNDING.each * count) * size) / 1000) * 1000

// ---- What comes in ----

// What a plain box pays at a port, by what its first line does.
export const plainFee = (first: number): number => Math.round(first * PLAIN_SHARE)
// How many times the bare price ships pay for the town they come to, by its steps, or by its levels past the first where it has designs of its own.
export const townAppeal = (steps: number): number => 1 + TOWN_PAYS * steps
export const cityAppeal = (levels: number, sight: number): number => (1 + CITY_PAYS * levels) * sight
// The step of haste a ship was turned round in, if any, and how much a run of ships on time adds.
export const paceOf = (used: number): (typeof PACE)[number] | undefined => PACE.find(({ within }) => used <= within)
export const runShare = (streak: number): number => Math.min(streak, STREAK.most) * STREAK.step
// A bonus for leaving on time, by the share of her time that she used.
export const bonusFor = (bonus: number, used: number, streak: number, appeal: number): number => tens(bonus * (paceOf(used)?.pays ?? 1) * ((1 + runShare(streak)) * appeal))
export const fineOn = (bonus: number, share: number): number => tens(bonus * share)
// What is left of what a fragile ware pays, once the port has paid for what it drops.
export const UNBROKEN = 1 - (1 + DROPS.costs) / DROPS.one

// A ship that came for work: a stage of the price of a hull on the slip, and what is left to be paid as she leaves after so many.
export const stagePay = (fee: number, appeal: number): number => Math.round(fee * STAGE_PAY * appeal)
export const restPay = (fee: number, stages: number, appeal: number): number => Math.round(fee * (1 - stages * STAGE_PAY) * appeal)

// A ship off the timetable: her fee a box, her bonus and the time she gives. The same time is given to the player's own.
export const spotFee = (plain: number, cargo: CargoId): number => Math.round(plain * SPOT.premium * SPOT.fee[cargo])
export const spotBonus = (boxes: number, fee: number): number => tens(boxes * fee * SPOT.bonus)
export const windowFor = (boxes: number, heft: number): number => WINDOW.base + WINDOW.perBox * boxes * heft
// What a box brings at a port that has not moved enough of them to tell: what one off such a ship would.
export const usualBox = (plain: number, worth: number, appeal: number): number => plain * SPOT.premium * (worth + SPOT.bonus) * appeal
export const rushPay = (boxes: number, perBox: number, times: number): number => tens(boxes * perBox * times)
export const rushStake = (pay: number): number => tens(pay * URGENT.stake)

// One of the player's own ships: freight a box, by the seconds at sea each way, and what a voyage of so many such ways costs.
export const freightFor = (plain: number, fit: CargoId, leg: number): number => Math.round(plain * FREIGHT * FITS[fit].freight * (HAUL.base + (HAUL.perLeg * leg) / OVERSEAS))
export const voyage = (size: ClassId, engine: number, leg: number, ways: number): number => {
  const { pace, fuel } = ENGINES[engine]
  return Math.round((HOLDS[size]?.running ?? 0) * ((leg * ways) / (OVERSEAS * 2)) * (CREW_SHARE / pace + (1 - CREW_SHARE) * fuel))
}

// ---- What is kept ----

// The company's share of a sum. A cost falls on the port alone.
export const companyCut = (amount: number): number => Math.max(0, amount) * COMPANY_SHARE
export const portsOwn = (amount: number): number => amount * (1 - COMPANY_SHARE)
// Wages a minute for so many machines, at the pay deals so far and what the hands of that harbour hold out for.
export const wagesFor = (machines: number, level: number, local: number): number => machines * WAGE * level * local
// What a port keeps a second for itself: of what comes in, less the company's share and the wages.
export const keeps = (pays: number, wages: number): number => portsOwn(pays) - wages / PAYDAY
// Time away: the seconds of it that are paid for, and what a port that clears so much a second makes in them.
export const paidAway = (seconds: number): number => Math.min(seconds, AWAY.cap)
export const madeAway = (steady: number, seconds: number, share: number): number => Math.max(0, Math.round(steady * seconds * share))
// A payment that goes by what is in the purse, but is never less than something.
export const ofPurse = ({ least, share }: { least: number; share: number }, purse: number): number => Math.max(least, Math.round(purse * share))

// ---- A name ----

// What a port's reliability comes to as a ship leaves. `spared` is the share of a loss that is let off.
export function trustAfter(before: number, onTime: boolean, spared: number): number {
  const after = before * (1 - TRUST.weight) + (onTime ? 100 : 0) * TRUST.weight
  return onTime ? after : after + (before - after) * spared
}
