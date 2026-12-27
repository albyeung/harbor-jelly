// The yards that are no container berths: what founding one costs, what comes to it, how much work that is and what it pays. Each row is a card, with its
// words beside its numbers.
import { C } from '../../style'

// What a stretch of quay is given over to. A yard does one thing at a time: it is a container berth, or one
// of the works below. The first berth is always a container berth.
export type Works = 'shipyard' | 'repair' | 'navy' | 'ferry'
export type Industry = 'boxes' | Works
export type VesselId = 'tugboat' | 'trawler' | 'patrol' | 'ferry' | 'frigate' | 'coaster'

// One kind of work a yard takes: the vessel, the seconds of one gang's work in it, and what it pays.
export interface Job {
  vessel: VesselId
  name: string
  work: number
  fee: number
  bonus: number
  hull: string
}

export interface WorksDef {
  name: string
  short: string
  blurb: string
  // What founding one costs, against a container berth on the same site, and any permits on top.
  price: number
  permits: number
  // Seconds between ships for the yard, least and most. A shipyard makes its own work and has none.
  every: [number, number] | null
  // Booked ships come whether the yard is free or not and wait offshore. Others only come to a free yard.
  booked: boolean
  // Dollars a minute paid for keeping the yard ready, while the port's reliability holds up.
  retainer: number
  // A ship's deadline: the time the work takes, as much again as `slack`, and seconds to come and go. A booked
  // ship's is reckoned for one gang, so more gangs earn the bonus for an early turn; any other is quoted from
  // the gangs the yard has when she is taken on.
  slack: number
  transit: number
  jobs: Job[]
  names: string[]
}

export const WORKS: Record<Works, WorksDef> = {
  shipyard: {
    name: 'Shipyard', short: 'Shipyard', price: 1, permits: 0, every: null, booked: false, retainer: 0, slack: 1.25, transit: 0,
    blurb: 'Builds one vessel at a time, section by section under its gantry, and launches her sideways. '
      + 'The price is paid in stages as the hull grows, and the delivery date is quoted from the gangs on the slip.',
    jobs: [
      { vessel: 'tugboat', name: 'Harbour tug', work: 1500, fee: 2000, bonus: 400, hull: C.maroon },
      { vessel: 'trawler', name: 'Stern trawler', work: 2400, fee: 3300, bonus: 660, hull: C.tealDeep },
      { vessel: 'patrol', name: 'Patrol boat', work: 3600, fee: 5200, bonus: 1040, hull: C.slate },
      { vessel: 'ferry', name: 'Car ferry', work: 5400, fee: 8300, bonus: 1660, hull: C.navy },
    ],
    names: ['HULL 101', 'HULL 102', 'HULL 103', 'HULL 104', 'HULL 105', 'HULL 106', 'HULL 107', 'HULL 108'],
  },
  repair: {
    name: 'Repair dock', short: 'Dock', price: 0.8, permits: 0, every: [200, 380], booked: false, retainer: 0, slack: 1.4, transit: 100,
    blurb: 'A ship lift between two piers. Ships come in for hull cleaning, painting and engine work whenever '
      + 'the dock is free, are lifted clear of the water, and pay when they float off again.',
    jobs: [
      { vessel: 'tugboat', name: 'Tug refit', work: 260, fee: 340, bonus: 85, hull: C.maroon },
      { vessel: 'trawler', name: 'Trawler overhaul', work: 380, fee: 500, bonus: 125, hull: C.tealDeep },
      { vessel: 'coaster', name: 'Hull survey and paint', work: 700, fee: 920, bonus: 230, hull: C.iron },
      { vessel: 'ferry', name: 'Ferry dry-docking', work: 900, fee: 1200, bonus: 300, hull: C.navy },
    ],
    names: ['BULLDOG', 'SKUA', 'NORTHERN LIGHT', 'GANNET', 'ROSA', 'HAVSULA', 'TEAL', 'AURORA', 'BRISK', 'DUNLIN'],
  },
  navy: {
    name: 'Naval base', short: 'Navy', price: 0.7, permits: 1, every: [300, 420], booked: true, retainer: 60, slack: 1.5, transit: 120,
    blurb: 'The navy pays a standing retainer to keep the berth ready and sends its ships in on a rota to store, '
      + 'fuel and make good. They come whether the berth is free or not, and a port that keeps them waiting loses the retainer.',
    jobs: [
      { vessel: 'patrol', name: 'Patrol boat storing', work: 150, fee: 200, bonus: 100, hull: C.slate },
      { vessel: 'frigate', name: 'Frigate maintenance period', work: 300, fee: 420, bonus: 200, hull: C.slate },
    ],
    names: ['P281 KESTREL', 'P282 MERLIN', 'P283 HOBBY', 'F310 RESOLVE', 'F311 STEADFAST'],
  },
  ferry: {
    name: 'Ferry terminal', short: 'Ferry', price: 0.5, permits: 0, every: [170, 210], booked: true, retainer: 0, slack: 1.5, transit: 100,
    blurb: 'A car ferry runs to a timetable: she is alongside for a few minutes while the linesmen turn her round, '
      + 'and pays for every sailing that leaves on time.',
    jobs: [{ vessel: 'ferry', name: 'Ferry sailing', work: 45, fee: 130, bonus: 50, hull: C.navy }],
    names: ['SOUND LINK', 'ISLAND QUEEN'],
  },
}
