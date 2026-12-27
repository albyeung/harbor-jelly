// The harbours and the lines that call at them, with every fee, bonus and timetable. A line is one row: her name beside her terms. The only sums here are
// those that scale the big lines to a harbour.
import { C } from '../../style'
import type { ClassId } from '../layout'

// What ships carry, and what it asks of the port. `dwell` is how long an import waits for its truck,
// `heft` how much slower a quay crane handles it, and `liveries` the box colours it comes in.
export type CargoId = 'goods' | 'food' | 'machines'
export const CARGO: Record<CargoId, { name: string; note: string; dwell: [number, number]; heft: number; liveries: number[] }> = {
  goods: {
    name: 'Dry goods', note: 'Ordinary boxes. Nothing special is asked of the port.',
    dwell: [240, 600], heft: 1, liveries: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  },
  food: {
    name: 'Chilled food', note: 'Pays well and cannot wait: short deadlines, and trucks come for it within a couple of minutes.',
    dwell: [60, 150], heft: 1, liveries: [4, 8, 3],
  },
  machines: {
    name: 'Machinery', note: 'Heavy lifts at the best rates. Quay cranes handle them at two thirds of their speed.',
    dwell: [240, 600], heft: 1.5, liveries: [2, 6, 7],
  },
}

// How often a line's ships call, against its timetable. More sailings is more money if the port keeps up.
export const SAILINGS = [
  { name: 'Fewer sailings', every: 1.35 }, { name: 'Usual sailings', every: 1 }, { name: 'More sailings', every: 0.75 },
]

export interface Contract {
  id: string
  line: string
  route: string
  every: number
  unload: number
  load: number
  fee: number
  bonus: number
  window: number
  minReliability: number
  ship: ClassId
  hull: string
  ships: string[]
  // What the line carries. Left out, it is dry goods.
  cargo?: CargoId
}

// Which scenery a port is built with.
export type Look = 'nordic' | 'sunbelt' | 'rotterdam' | 'yokohama' | 'losangeles' | 'shanghai'

// What is different about working one harbour. Anything left out is as it is everywhere else.
export interface Rules {
  name: string
  text: string
  // Dredging already done when the port opens, and how far it can be taken.
  depth?: number
  deepest?: number
  // The tide: seconds from one high water to the next, and the level, from -1 at low water to 1 at high,
  // under which a ship that needs all the channel's depth cannot move.
  tide?: { period: number; sill: number }
  // Typhoons: seconds between them, least and most, the warning given, and how long one blows.
  typhoon?: { every: [number, number]; warning: number; blow: number }
  // The yard blocks the port has ground for: the first and the last of them.
  plots?: [number, number]
  // The share of her bonus a ship that leaves late costs the port.
  fine?: number
  // Imports wait this many times as long for a truck, and in these hours of the day only `crawl` of the
  // trucks get through.
  dwell?: number
  rush?: { hours: [number, number][]; crawl: number }
  // Pay, against what the same hand earns anywhere else.
  wages?: number
}

export interface PortDef {
  id: string
  name: string
  // The country, for the famous ones.
  where?: string
  // Where it lies on the globe, as longitude and latitude: sets how long a ship is at sea between two ports.
  sea: [number, number]
  blurb: string
  // A second-tier harbour, where a new player can start.
  start?: boolean
  // Has a town with designs of its own, built and dressed piece by piece (`city.ts`).
  city?: boolean
  look: Look
  rules?: Rules
  // Smallest line first: a new port opens with only that one signed.
  contracts: Contract[]
}

// The biggest business there is, at every port: what it is worth is counted from the size of the port. The ships are
// larger than any the first dredging lets in, and each needs far more of the quay than the lines before.
const GRAND: Omit<Contract, 'line' | 'route' | 'ships'>[] = [
  { id: 'polar', every: 420, unload: 56, load: 48, fee: 46, bonus: 5200, window: 420, minReliability: 84, ship: 'neo', hull: C.tealDeep, cargo: 'food' },
  { id: 'mega', every: 600, unload: 120, load: 100, fee: 40, bonus: 9000, window: 660, minReliability: 85, ship: 'mega', hull: C.navy },
  { id: 'plant', every: 720, unload: 70, load: 40, fee: 80, bonus: 9500, window: 660, minReliability: 86, ship: 'mega', hull: C.maroon, cargo: 'machines' },
  { id: 'grand', every: 720, unload: 180, load: 150, fee: 48, bonus: 18000, window: 780, minReliability: 88, ship: 'malacca', hull: C.tealDeep },
  { id: 'titan', every: 900, unload: 260, load: 220, fee: 60, bonus: 36000, window: 900, minReliability: 90, ship: 'titan', hull: C.iron },
]
type Names = [line: string, route: string, ships: string[]]
const grandLines = (first: number, lines: Names[]): Contract[] => GRAND.map((terms, i) => ({
  ...terms, fee: Math.round((terms.fee * first) / 20), bonus: Math.round((terms.bonus * first) / 2000) * 100,
  line: lines[i][0], route: lines[i][1], ships: lines[i][2],
}))

// The timetable of the smallest ports. Every one of them grows at the same pace; the lines are their own.
const SMALL: Omit<Contract, 'line' | 'route' | 'ships'>[] = [
  { id: 'feeder', every: 210, unload: 6, load: 6, fee: 27, bonus: 150, window: 300, minReliability: 0, ship: 'coaster', hull: C.navy },
  { id: 'intra', every: 300, unload: 14, load: 10, fee: 22, bonus: 400, window: 420, minReliability: 60, ship: 'feeder', hull: C.maroon },
  { id: 'coast', every: 270, unload: 20, load: 16, fee: 23, bonus: 520, window: 400, minReliability: 66, ship: 'feeder', hull: C.iron },
  { id: 'ocean', every: 420, unload: 32, load: 24, fee: 26, bonus: 1200, window: 480, minReliability: 72, ship: 'panamax', hull: C.tealDeep },
  { id: 'long', every: 460, unload: 40, load: 32, fee: 28, bonus: 1700, window: 520, minReliability: 78, ship: 'panamax', hull: C.navy },
  { id: 'world', every: 600, unload: 72, load: 56, fee: 30, bonus: 3600, window: 720, minReliability: 82, ship: 'neo', hull: C.iron },
  { id: 'fresh', every: 260, unload: 12, load: 10, fee: 30, bonus: 620, window: 290, minReliability: 68, ship: 'feeder', hull: C.tealDeep, cargo: 'food' },
  { id: 'heavy', every: 540, unload: 22, load: 12, fee: 44, bonus: 1900, window: 540, minReliability: 76, ship: 'panamax', hull: C.maroon, cargo: 'machines' },
]
const smallLines = (lines: Names[], grand: Names[]): Contract[] =>
  [...SMALL.map((terms, i) => ({ ...terms, line: lines[i][0], route: lines[i][1], ships: lines[i][2] })), ...grandLines(20, grand)]

export const PORTS: PortDef[] = [
  {
    sea: [5, 60], id: 'sound', name: 'Jelly Sound', blurb: 'A small northern harbour.', start: true, look: 'nordic',
    contracts: [
      { id: 'feeder', line: 'Baltic Feeder', route: 'Coastal loop', every: 210, unload: 6, load: 6, fee: 27, bonus: 150, window: 300, minReliability: 0, ship: 'coaster', hull: C.navy, ships: ['NORDHAVN', 'MOLLY B'] },
      { id: 'intra', line: 'Kittiwake Lines', route: 'Regional', every: 300, unload: 14, load: 10, fee: 22, bonus: 400, window: 420, minReliability: 60, ship: 'feeder', hull: C.maroon, ships: ['KITTIWAKE', 'FULMAR'] },
      { id: 'skerry', line: 'Skerry Line', route: 'North Sea', every: 270, unload: 20, load: 16, fee: 23, bonus: 520, window: 400, minReliability: 66, ship: 'feeder', hull: C.iron, ships: ['SKERRY', 'EIDER'] },
      { id: 'transpac', line: 'Sea Glass Maritime', route: 'Transpacific', every: 420, unload: 32, load: 24, fee: 26, bonus: 1200, window: 480, minReliability: 72, ship: 'panamax', hull: C.tealDeep, ships: ['SEA GLASS', 'TIDEWATER'] },
      { id: 'atlantic', line: 'Grey Heron Atlantic', route: 'Transatlantic', every: 460, unload: 40, load: 32, fee: 28, bonus: 1700, window: 520, minReliability: 78, ship: 'panamax', hull: C.navy, ships: ['GREY HERON', 'PETREL'] },
      { id: 'asiaeu', line: 'Iron Star', route: 'Asia–Europe', every: 600, unload: 72, load: 56, fee: 30, bonus: 3600, window: 720, minReliability: 82, ship: 'neo', hull: C.iron, ships: ['IRON STAR', 'POLARIS'] },
      { id: 'fresh', line: 'Fjord Fresh', route: 'Fish and dairy', every: 260, unload: 12, load: 10, fee: 30, bonus: 620, window: 290, minReliability: 68, ship: 'feeder', hull: C.tealDeep, ships: ['SILVERFIN', 'COLDWATER'], cargo: 'food' },
      { id: 'heavy', line: 'Nordic Heavy Lift', route: 'Turbines and plant', every: 540, unload: 22, load: 12, fee: 44, bonus: 1900, window: 540, minReliability: 76, ship: 'panamax', hull: C.maroon, ships: ['ATLAS', 'STRONGBACK'], cargo: 'machines' },
      ...grandLines(20, [
        ['Aurora Reefer', 'Arctic catch', ['AURORA', 'ICEBLINK']],
        ['Kraken Line', 'Asia–Europe', ['KRAKEN', 'MAELSTROM']],
        ['Mjolnir Heavy', 'Wind farms', ['MJOLNIR', 'SLEIPNIR']],
        ['Midnight Sun', 'Round the world', ['MIDNIGHT SUN', 'SOLSTICE']],
        ['Jotun', 'The big run', ['JOTUN', 'YMIR']],
      ]),
    ],
  },
  {
    sea: [-6, 36], id: 'amber', name: 'Amber Bay', start: true, look: 'sunbelt',
    blurb: 'A busier coast, where every line pays more and everything costs more.',
    contracts: [
      { id: 'coastal', line: 'Pelican Coastal', route: 'Bay shuttle', every: 210, unload: 6, load: 6, fee: 37, bonus: 220, window: 300, minReliability: 0, ship: 'coaster', hull: C.tealDeep, ships: ['PELICAN', 'SANDPIPER'] },
      { id: 'sunbelt', line: 'Mesa Lines', route: 'Gulf run', every: 290, unload: 16, load: 12, fee: 30, bonus: 520, window: 420, minReliability: 60, ship: 'feeder', hull: C.iron, ships: ['MESA', 'SAGUARO'] },
      { id: 'reef', line: 'Coral Coast Line', route: 'Island run', every: 260, unload: 22, load: 18, fee: 31, bonus: 680, window: 400, minReliability: 66, ship: 'feeder', hull: C.navy, ships: ['CORAL COAST', 'TRADEWIND'] },
      { id: 'pacific', line: 'Long Swell Pacific', route: 'Transpacific', every: 400, unload: 36, load: 28, fee: 36, bonus: 1600, window: 480, minReliability: 72, ship: 'panamax', hull: C.maroon, ships: ['LONG SWELL', 'PACIFICA'] },
      { id: 'andes', line: 'Condor Pacific', route: 'South Pacific', every: 450, unload: 44, load: 34, fee: 38, bonus: 2200, window: 520, minReliability: 78, ship: 'panamax', hull: C.tealDeep, ships: ['CONDOR', 'ALTIPLANO'] },
      { id: 'meridian', line: 'Meridian', route: 'Round the world', every: 580, unload: 76, load: 60, fee: 42, bonus: 4800, window: 720, minReliability: 82, ship: 'neo', hull: C.navy, ships: ['MERIDIAN', 'ZENITH'] },
      { id: 'citrus', line: 'Citrus Reefer', route: 'Fruit run', every: 250, unload: 14, load: 12, fee: 40, bonus: 820, window: 300, minReliability: 68, ship: 'feeder', hull: C.maroon, ships: ['VALENCIA', 'TANGELO'], cargo: 'food' },
      { id: 'sierra', line: 'Sierra Heavy Lift', route: 'Mining plant', every: 520, unload: 24, load: 14, fee: 56, bonus: 2500, window: 560, minReliability: 76, ship: 'panamax', hull: C.iron, ships: ['SIERRA', 'BULLDOG'], cargo: 'machines' },
      ...grandLines(28, [
        ['Mango Express', 'Tropical fruit', ['MANGO', 'PAPAYA']],
        ['Blue Whale Pacific', 'Transpacific', ['BLUE WHALE', 'HUMPBACK']],
        ['Copperhead Heavy', 'Mines and mills', ['COPPERHEAD', 'RATTLER']],
        ['Golden Hour', 'Round the world', ['GOLDEN HOUR', 'AFTERGLOW']],
        ['Colossus', 'The big run', ['COLOSSUS', 'GOLIATH']],
      ]),
    ],
  },
  {
    sea: [4, 52], id: 'rotterdam', name: 'Rotterdam', where: 'Netherlands', look: 'rotterdam',
    blurb: 'Europe\'s front door, at the mouth of the Maas.',
    rules: {
      name: 'North Sea tide',
      text: 'A ship that needs all the depth the channel has moves only around high water. Dredge deeper than she needs, one step further than anywhere else, and she comes and goes at any tide.',
      deepest: 6, tide: { period: 720, sill: -0.3 },
    },
    contracts: [
      { id: 'maas', line: 'Maas Shuttle', route: 'River run', every: 210, unload: 6, load: 6, fee: 47, bonus: 280, window: 300, minReliability: 0, ship: 'coaster', hull: C.navy, ships: ['MAASVLIET', 'WAAL'] },
      { id: 'hansa', line: 'Hansa Feeder', route: 'Baltic loop', every: 290, unload: 16, load: 12, fee: 38, bonus: 650, window: 420, minReliability: 60, ship: 'feeder', hull: C.maroon, ships: ['HANSA', 'KOGGE'] },
      { id: 'dogger', line: 'Doggerbank Line', route: 'North Sea', every: 260, unload: 22, load: 18, fee: 39, bonus: 850, window: 400, minReliability: 66, ship: 'feeder', hull: C.iron, ships: ['DOGGERBANK', 'NOORDZEE'] },
      { id: 'oranje', line: 'Oranje Atlantic', route: 'Transatlantic', every: 400, unload: 36, load: 28, fee: 45, bonus: 2000, window: 540, minReliability: 72, ship: 'panamax', hull: C.tealDeep, ships: ['ORANJE', 'ZEELAND'] },
      { id: 'kaap', line: 'Kaap Lijn', route: 'Cape route', every: 450, unload: 44, load: 34, fee: 48, bonus: 2750, window: 580, minReliability: 78, ship: 'panamax', hull: C.navy, ships: ['GOEDE HOOP', 'BATAVIA'] },
      { id: 'zijde', line: 'Zijde Express', route: 'Asia–Europe', every: 580, unload: 76, load: 60, fee: 53, bonus: 6000, window: 780, minReliability: 82, ship: 'neo', hull: C.maroon, ships: ['ZIJDE', 'MERWEDE'] },
      { id: 'bloem', line: 'Westland Bloem', route: 'Flowers and greens', every: 250, unload: 14, load: 12, fee: 50, bonus: 1000, window: 300, minReliability: 68, ship: 'feeder', hull: C.tealDeep, ships: ['TULP', 'WESTLAND'], cargo: 'food' },
      { id: 'rijn', line: 'Rijn Heavy Lift', route: 'Dredgers and cranes', every: 520, unload: 24, load: 14, fee: 70, bonus: 3100, window: 600, minReliability: 76, ship: 'panamax', hull: C.iron, ships: ['SCHELDE', 'KRAANVOGEL'], cargo: 'machines' },
      ...grandLines(35, [
        ['Polder Vers', 'Cheese and greens', ['GOUDA', 'EDAM']],
        ['Nieuwe Waterweg', 'Asia–Europe', ['WATERWEG', 'EUROPOORT']],
        ['Delta Works', 'Storm barriers', ['OOSTERSCHELDE', 'MAESLANT']],
        ['Gouden Eeuw', 'Round the world', ['NACHTWACHT', 'VERMEER']],
        ['Leviathan', 'The big run', ['LEVIATHAN', 'BEHEMOTH']],
      ]),
    ],
  },
  {
    sea: [140, 35], id: 'yokohama', name: 'Yokohama', where: 'Japan', look: 'yokohama',
    blurb: 'Tokyo Bay, under Mount Fuji: a port hemmed in by its own city.',
    rules: {
      name: 'No room, no excuses',
      text: 'The city keeps both ends of the waterfront, so the yard has seven blocks and no more. The lines run to the minute: a ship that leaves late is fined half her bonus.',
      plots: [3, 9], fine: 0.5,
    },
    contracts: [
      { id: 'bay', line: 'Tokyo Bay Feeder', route: 'Bay shuttle', every: 210, unload: 6, load: 6, fee: 65, bonus: 380, window: 280, minReliability: 0, ship: 'coaster', hull: C.navy, ships: ['HAMAKAZE', 'SHIOKAZE'] },
      { id: 'seto', line: 'Seto Inland Line', route: 'Inland Sea', every: 280, unload: 16, load: 14, fee: 53, bonus: 900, window: 390, minReliability: 62, ship: 'feeder', hull: C.tealDeep, ships: ['SETO', 'AWAJI'] },
      { id: 'kuroshio', line: 'Kuroshio Lines', route: 'East Asia loop', every: 270, unload: 22, load: 18, fee: 54, bonus: 1190, window: 380, minReliability: 68, ship: 'feeder', hull: C.iron, ships: ['KUROSHIO', 'OYASHIO'] },
      { id: 'hokuto', line: 'Hokuto Pacific', route: 'North Pacific', every: 410, unload: 36, load: 30, fee: 62, bonus: 2760, window: 450, minReliability: 74, ship: 'panamax', hull: C.maroon, ships: ['HOKUTO', 'TSUBAME'] },
      { id: 'minami', line: 'Minami Cross', route: 'Australia run', every: 460, unload: 42, load: 34, fee: 66, bonus: 3840, window: 490, minReliability: 80, ship: 'panamax', hull: C.navy, ships: ['MINAMI', 'TANCHO'] },
      { id: 'asahi', line: 'Asahi World Line', route: 'Round the world', every: 600, unload: 76, load: 60, fee: 73, bonus: 8400, window: 680, minReliability: 84, ship: 'neo', hull: C.iron, ships: ['ASAHI', 'FUJISAN'] },
      { id: 'sanriku', line: 'Sanriku Fresh', route: 'Tuna and scallops', every: 240, unload: 14, load: 12, fee: 70, bonus: 1440, window: 280, minReliability: 70, ship: 'feeder', hull: C.tealDeep, ships: ['MAGURO', 'HOTATE'], cargo: 'food' },
      { id: 'keihin', line: 'Keihin Heavy', route: 'Machine tools', every: 500, unload: 24, load: 18, fee: 97, bonus: 4320, window: 520, minReliability: 78, ship: 'panamax', hull: C.maroon, ships: ['KEIHIN', 'DAIKOKU'], cargo: 'machines' },
      ...grandLines(49, [
        ['Sakura Reefer', 'Wagyu and melons', ['SAKURA', 'UME']],
        ['Kujira Line', 'Transpacific', ['KUJIRA', 'SHACHI']],
        ['Shinkansen Heavy', 'Trains and robots', ['HAYABUSA', 'NOZOMI']],
        ['Rising Sun World', 'Round the world', ['HINODE', 'AKATSUKI']],
        ['Ryujin', 'The big run', ['RYUJIN', 'RAIJIN']],
      ]),
    ],
  },
  {
    sea: [-118, 34], id: 'losangeles', name: 'Los Angeles', where: 'United States', look: 'losangeles',
    blurb: 'San Pedro Bay, where the Pacific trade meets the American road.',
    rules: {
      name: 'The long road inland',
      text: 'Imports wait nearly twice as long for a truck, and in the morning and evening rush the freeway lets a third of the trucks through. The dockers are union hands, on a third more pay.',
      dwell: 1.8, rush: { hours: [[7, 9.5], [16, 19]], crawl: 0.35 }, wages: 1.35,
    },
    contracts: [
      { id: 'catalina', line: 'Catalina Coastal', route: 'Coast shuttle', every: 210, unload: 6, load: 6, fee: 56, bonus: 330, window: 300, minReliability: 0, ship: 'coaster', hull: C.tealDeep, ships: ['CATALINA', 'AVALON'] },
      { id: 'baja', line: 'Baja Lines', route: 'Mexico run', every: 290, unload: 16, load: 12, fee: 45, bonus: 770, window: 420, minReliability: 60, ship: 'feeder', hull: C.maroon, ships: ['BAJA', 'ENSENADA'] },
      { id: 'aloha', line: 'Aloha Island Line', route: 'Hawaii run', every: 260, unload: 22, load: 18, fee: 47, bonus: 1020, window: 400, minReliability: 66, ship: 'feeder', hull: C.navy, ships: ['ALOHA', 'MAUNA KEA'] },
      { id: 'jade', line: 'Jade Pacific', route: 'Transpacific', every: 400, unload: 40, load: 22, fee: 54, bonus: 2380, window: 480, minReliability: 72, ship: 'panamax', hull: C.tealDeep, ships: ['JADE', 'GOLDEN GATE'] },
      { id: 'southern', line: 'Southern Cross Pacific', route: 'Oceania', every: 450, unload: 48, load: 26, fee: 57, bonus: 3260, window: 520, minReliability: 78, ship: 'panamax', hull: C.iron, ships: ['SOUTHERN CROSS', 'KIWI'] },
      { id: 'sunset', line: 'Sunset Express', route: 'Asia–America', every: 580, unload: 88, load: 40, fee: 62, bonus: 7200, window: 720, minReliability: 82, ship: 'neo', hull: C.maroon, ships: ['SUNSET', 'EL DORADO'] },
      { id: 'valley', line: 'Central Valley Reefer', route: 'Fruit and nuts', every: 250, unload: 12, load: 16, fee: 60, bonus: 1230, window: 300, minReliability: 68, ship: 'feeder', hull: C.navy, ships: ['ALMOND', 'NAVEL'], cargo: 'food' },
      { id: 'mojave', line: 'Mojave Heavy Lift', route: 'Aerospace and plant', every: 520, unload: 24, load: 14, fee: 84, bonus: 3740, window: 560, minReliability: 76, ship: 'panamax', hull: C.iron, ships: ['MOJAVE', 'JOSHUA TREE'], cargo: 'machines' },
      ...grandLines(42, [
        ['Avocado Reefer', 'Avocados and berries', ['HASS', 'FUERTE']],
        ['Big Sur Pacific', 'Transpacific', ['BIG SUR', 'MONTEREY']],
        ['Rocket Row', 'Rockets and stages', ['APOLLO', 'GEMINI']],
        ['Silver Screen', 'Round the world', ['SILVER SCREEN', 'MATINEE']],
        ['Blockbuster', 'The big run', ['BLOCKBUSTER', 'ENCORE']],
      ]),
    ],
  },
  {
    sea: [122, 31], id: 'shanghai', name: 'Shanghai', where: 'China', look: 'shanghai',
    blurb: 'Yangshan: the busiest container port in the world, built on islands in deep water.',
    rules: {
      name: 'Typhoon season',
      text: 'The water is deep enough for any ship from the first day, and the ships are the biggest afloat. Typhoons cross the port: the signal goes up two minutes ahead, then nothing moves until it has blown over.',
      depth: 2, typhoon: { every: [900, 1500], warning: 120, blow: 70 },
    },
    contracts: [
      { id: 'yangtze', line: 'Yangtze Feeder', route: 'River shuttle', every: 200, unload: 6, load: 6, fee: 79, bonus: 480, window: 300, minReliability: 0, ship: 'coaster', hull: C.navy, ships: ['CHANG JIANG', 'WUSONG'] },
      { id: 'bohai', line: 'Bohai Coastal', route: 'Coastal loop', every: 300, unload: 18, load: 14, fee: 63, bonus: 1150, window: 420, minReliability: 60, ship: 'feeder', hull: C.tealDeep, ships: ['BOHAI', 'HAI YAN'] },
      { id: 'strait', line: 'Strait Runner', route: 'Straits run', every: 290, unload: 24, load: 20, fee: 65, bonus: 1500, window: 440, minReliability: 66, ship: 'feeder', hull: C.maroon, ships: ['YU LONG', 'BAI HE'] },
      { id: 'dragon', line: 'Dragon Pacific', route: 'Transpacific', every: 460, unload: 48, load: 36, fee: 76, bonus: 3900, window: 540, minReliability: 72, ship: 'panamax', hull: C.maroon, ships: ['LONG TENG', 'PACIFIC DRAGON'] },
      { id: 'silk', line: 'Maritime Silk Road', route: 'Asia–Europe', every: 800, unload: 84, load: 66, fee: 80, bonus: 8600, window: 840, minReliability: 78, ship: 'neo', hull: C.navy, ships: ['SI LU', 'ZHENG HE'] },
      { id: 'pearl', line: 'Oriental Pearl World', route: 'Round the world', every: 960, unload: 104, load: 84, fee: 88, bonus: 12500, window: 1000, minReliability: 84, ship: 'neo', hull: C.iron, ships: ['DONG FANG', 'MING ZHU'] },
      { id: 'zhoushan', line: 'Zhoushan Fresh', route: 'Seafood', every: 240, unload: 16, load: 12, fee: 84, bonus: 1900, window: 300, minReliability: 68, ship: 'feeder', hull: C.tealDeep, ships: ['ZHOUSHAN', 'HAI XIAN'], cargo: 'food' },
      { id: 'baoshan', line: 'Baoshan Heavy', route: 'Steel and plant', every: 500, unload: 28, load: 18, fee: 118, bonus: 5600, window: 600, minReliability: 76, ship: 'panamax', hull: C.iron, ships: ['BAOSHAN', 'GANG TIE'], cargo: 'machines' },
      ...grandLines(59, [
        ['Hairy Crab Reefer', 'Crab and tea', ['DA ZHA XIE', 'LONG JING']],
        ['Jade Emperor', 'Asia–America', ['YU HUANG', 'NE ZHA']],
        ['Great Wall Heavy', 'Bridges and plant', ['CHANG CHENG', 'DA QIAO']],
        ['Ten Thousand Li', 'Round the world', ['WAN LI', 'QIAN LI']],
        ['Golden Dragon', 'The big run', ['JIN LONG', 'KUN PENG']],
      ]),
    ],
  },
  {
    sea: [-70, 44], id: 'portland', name: 'Portland', where: 'Maine', start: true, look: 'nordic',
    blurb: 'Lobster boats and lighthouses in the American Northeast, a day up the coast from the giants.',
    contracts: smallLines([
      ['Casco Feeder', 'Coastal loop', ['CASCO', 'DOWNEASTER']], ['Penobscot Lines', 'Gulf of Maine', ['PENOBSCOT', 'KATAHDIN']],
      ['Fundy Line', 'Maritimes run', ['FUNDY', 'BLUENOSE']], ['Pine Tree Maritime', 'North Atlantic', ['PINE TREE', 'CHICKADEE']],
      ['Puffin Atlantic', 'Transatlantic', ['PUFFIN', 'EGG ROCK']], ['Dirigo World', 'Round the world', ['DIRIGO', 'ACADIA']],
      ['Lobster Pot Reefer', 'Lobster and berries', ['LOBSTER POT', 'BLUEBERRY']], ['Allagash Heavy Lift', 'Turbines and timber', ['ALLAGASH', 'LOGGERHEAD']],
    ], [
      ['Maple Reefer', 'Syrup and scallops', ['MAPLE', 'SUGARHOUSE']],
      ['Moby Atlantic', 'Transatlantic', ['MOBY', 'PEQUOD']],
      ['Timberline Heavy', 'Wind and timber', ['TIMBERLINE', 'LUMBERJACK']],
      ['Nor\'easter', 'Round the world', ['NOR\'EASTER', 'FIRST SNOW']],
      ['Bunyan', 'The big run', ['BUNYAN', 'BABE']],
    ]),
  },
  {
    sea: [-89, 30], id: 'gulfport', name: 'Gulfport', where: 'Mississippi', start: true, look: 'sunbelt',
    blurb: 'White sand and banana boats on the American Gulf Coast.',
    contracts: smallLines([
      ['Magnolia Feeder', 'Coastal loop', ['MAGNOLIA', 'BILOXI BELLE']], ['Ship Island Lines', 'Gulf run', ['SHIP ISLAND', 'PASCAGOULA']],
      ['Yucatan Line', 'Mexico run', ['YUCATAN', 'COZUMEL']], ['Pelican State', 'Caribbean loop', ['BROWN PELICAN', 'BAYOU']],
      ['Gulf Stream Atlantic', 'Transatlantic', ['GULF STREAM', 'SARGASSO']], ['Delta World', 'Round the world', ['DELTA QUEEN', 'BIG RIVER']],
      ['Banana Boat Reefer', 'Fruit run', ['BANANA BOAT', 'PLANTAIN']], ['Stennis Heavy Lift', 'Rockets and plant', ['STENNIS', 'BOOSTER']],
    ], [
      ['Shrimp Boil Reefer', 'Shrimp and okra', ['SHRIMP BOIL', 'GUMBO']],
      ['Hurricane Line', 'Transatlantic', ['HURRICANE', 'THUNDERHEAD']],
      ['Saturn Heavy', 'Rocket stages', ['SATURN', 'ATLANTIS']],
      ['Mardi Gras World', 'Round the world', ['MARDI GRAS', 'KING CAKE']],
      ['Mississippi', 'The big run', ['OLD MAN RIVER', 'MAGNOLIA STATE']],
    ]),
  },
  {
    sea: [5, 60], id: 'bergen', name: 'Bergen', where: 'Norway', start: true, look: 'nordic',
    blurb: 'Seven mountains, a fish market and a great deal of rain.',
    contracts: smallLines([
      ['Bryggen Feeder', 'Fjord loop', ['BRYGGEN', 'ASKOY']], ['Hanseatic Coast', 'Regional', ['KONTOR', 'STOCKFISH']],
      ['Vestland Line', 'North Sea', ['VESTLAND', 'SOGNEFJORD']], ['Seven Mountains', 'Iceland run', ['ULRIKEN', 'FLOYEN']],
      ['Viking Atlantic', 'Transatlantic', ['LEIF', 'FREYDIS']], ['Northern Light', 'Asia–Europe', ['NORTHERN LIGHT', 'POLAR NIGHT']],
      ['Fisketorget Fresh', 'Salmon run', ['SALMON', 'SKREI']], ['Hardanger Heavy', 'Offshore plant', ['HARDANGER', 'TROLL']],
    ], [
      ['Glacier Fresh', 'Cod and cloudberries', ['CLOUDBERRY', 'GLACIER']],
      ['Valkyrie Line', 'Asia–Europe', ['VALKYRIE', 'BRYNHILD']],
      ['Thor Heavy Lift', 'Offshore wind', ['THOR', 'MJOLNIR']],
      ['Sognefjord World', 'Round the world', ['NAEROYFJORD', 'GEIRANGER']],
      ['Fenrir', 'The big run', ['FENRIR', 'JORMUNGANDR']],
    ]),
  },
  {
    sea: [-4, 37], id: 'malaga', name: 'Málaga', where: 'Spain', start: true, city: true, look: 'sunbelt',
    blurb: 'Oranges, olive oil and three hundred days of sun on the Mediterranean.',
    contracts: smallLines([
      ['Costa Feeder', 'Coastal loop', ['COSTA', 'NERJA']], ['Alboran Lines', 'Morocco run', ['ALBORAN', 'TANGIER']],
      ['Balear Line', 'Island run', ['MALLORCA', 'MENORCA']], ['Mare Nostrum', 'Mediterranean', ['MARE NOSTRUM', 'SIROCCO']],
      ['Biznaga Atlantic', 'Transatlantic', ['BIZNAGA', 'JAZMIN']], ['Gibralfaro World', 'Asia–Europe', ['GIBRALFARO', 'ALCAZABA']],
      ['Naranja Reefer', 'Citrus and olives', ['NARANJA', 'ACEITUNA']], ['Andaluz Heavy Lift', 'Wind and plant', ['ANDALUZ', 'TORO']],
    ], [
      ['Aguacate Reefer', 'Avocados and mangoes', ['AGUACATE', 'CHIRIMOYA']],
      ['Pablo Line', 'Asia–Europe', ['MINOTAURO', 'ARLEQUIN']],
      ['Ronda Heavy', 'Bridges and turbines', ['PUENTE NUEVO', 'TAJO']],
      ['Sol y Sombra', 'Round the world', ['SOL', 'SOMBRA']],
      ['Hercules', 'The big run', ['HERCULES', 'COLUMNAS']],
    ]),
  },
]
