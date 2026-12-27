// What comes in and what is kept of it. Numbers alone: the sums are in `economy.ts`. What each line pays is on her card, in `ports.ts` beside this.

// The company's cut of everything a port takes in. It goes into a purse of its own, which founds new ports.
export const COMPANY_SHARE = 0.05
// Dollars a minute for whoever works a machine, before any pay deals. Every machine comes with its worker.
export const WAGE = 5
// Seconds between paydays.
export const PAYDAY = 60

// Time away: how long of it is paid for at most, and the share of what the port steadily clears.
export const AWAY = { cap: 8 * 3600, share: 0.5 }

// A plain box is worth this share of what the port's first line pays, for that ship brings so few.
export const PLAIN_SHARE = 0.75
// A ship turned round well inside its window earns more than its bonus, and so does a run of ships on time.
export const PACE = [{ within: 0.5, pays: 2, name: 'Express' }, { within: 0.75, pays: 1.5, name: 'Fast' }]
export const STREAK = { step: 0.05, most: 10 }

// How much more ships pay for each step taken in the town, as a share. In a town with designs of its own each level past the first adds more, for
// there are fewer: a whole town comes to about the same.
export const TOWN_PAYS = 0.01
export const CITY_PAYS = 0.02

// How many times the ordinary fee each of the better goods pays, and how much more of the boxes on every ship is one for each step of its building.
export const GOODS_PAY = { cars: 4, medicine: 8, electronics: 16, luxury: 32 }
export const GOODS_SHARE = 0.025

// The wares with a risk to them: how many times the ordinary fee one pays, the share of the boxes that is each ware chosen, and what the dear end of
// each risk is. One in so many of what breaks is dropped, and costs the port so many times what it would have paid. A price swings by this much
// either way.
export const WARE_PAY = { peaches: 4, coffee: 6, marble: 11, glassware: 18, flowers: 26, perfume: 34, bells: 52, paintings: 80 }
export const WARE_SHARE = 0.1
export const DROPS = { one: 14, costs: 2 }
export const SWING = 0.75

// How long a ship off the timetable is given to be turned round: so many seconds, and so many more for each box.
export const WINDOW = { base: 240, perBox: 4 }
// What such a ship pays over the port's going rate, and what share of that comes as her bonus.
export const SPOT = { premium: 1.25, bonus: 0.8, fee: { goods: 1, food: 1.35, machines: 1.6 } }
// Rush jobs: a ship with boxes to be landed by the hour, for a port with a second berth. She pays nothing by the box:
// all of it comes as she leaves in time, `times` over what as many boxes have lately been bringing in here, and the
// port puts up a stake for it, `stake` times that sum, which is lost if she is late. The better the pay, the tighter
// the time: a start, and so long for every box.
export const URGENT = {
  gap: [360, 660], stands: 180, stake: 1.5, trust: 60,
  terms: [{ times: 3, base: 110, perBox: 4 }, { times: 4, base: 90, perBox: 3.2 }, { times: 5, base: 70, perBox: 2.6 }],
}

// Below this name a yard is paid nothing for standing ready.
export const RETAINER_FLOOR = 60
// Share of a newbuilding's price paid at each quarter of the work. The rest is paid on delivery.
export const STAGE_PAY = 0.15
