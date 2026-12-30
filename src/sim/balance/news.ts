// The news: what can happen in the world, in a part of it, and at one port. Numbers somebody chose, and nothing else.
export const PART_KEYS = ['tugs', 'quay', 'yard', 'tanks', 'sheds', 'cold', 'guards', 'fire', 'packers', 'customs', 'trains', 'gate'] as const
export const SHIP_KEYS = ['tanker', 'bulk', 'reefer', 'container', 'courier', 'cars', 'heavy'] as const

export interface Story {
  name: string
  in?: Record<string, number> // Prices of goods as they come in, by `GOODS` id.
  out?: Record<string, number> // And as they go out.
  deep?: Record<string, number> // So many times the buyers for a good, so its price falls more slowly.
  deepAll?: number // The same for every good.
  need?: Partial<Record<(typeof PART_KEYS)[number], number>> // How much more of a part each ship takes.
  big?: Partial<Record<(typeof SHIP_KEYS)[number], number>> // How much more a kind of ship carries.
  gas?: number
  run?: number // How much one perfect ship counts.
}
export interface Stories {
  days: [least: number, most: number] // How many news days a story lasts.
  list: Story[]
}

// The news changes on a news day, every so many hours, and never in between.
export const NEWS_EVERY = 48
// The first news day after a company begins, in hours.
export const FIRST_NEWS = 30

// Everywhere at once.
export const WORLD: Stories = {
  days: [2, 3],
  list: [
    { name: 'Oil glut', in: { oil: 0.75, petrol: 0.8 }, out: { oil: 0.8, petrol: 0.85 }, gas: 0.85 },
    { name: 'Oil runs short', in: { oil: 1.25, petrol: 1.25 }, out: { oil: 1.2 }, gas: 1.25 },
    { name: 'A new phone is out', in: { gadgets: 1.3 }, out: { gadgets: 1.2 }, deep: { gadgets: 1.25 } },
    { name: 'Nobody buys cars', in: { cars: 0.7 }, out: { cars: 0.7, motorbikes: 1.3 } },
    { name: 'Everyone wants a car', in: { cars: 1.35 }, out: { cars: 1.3 } },
    { name: 'New Year everywhere', in: { fireworks: 1.3 }, out: { fireworks: 1.25 }, deep: { fireworks: 1.2 } },
    { name: 'Gems are in fashion', in: { gems: 1.35 }, out: { gems: 1.3 }, deep: { gems: 1.2 } },
    { name: 'Everyone eats fish', in: { fish: 1.25 }, out: { fish: 1.25 } },
    { name: 'Building boom', in: { cement: 1.25, ore: 1.2, timber: 1.2 }, out: { cement: 1.2, ore: 1.2 } },
    { name: 'Building stops', in: { ore: 0.75, timber: 0.75, cement: 0.7 }, out: { ore: 0.75, timber: 0.75, cement: 0.75 } },
    { name: 'Flu goes round', in: { medicine: 1.3 }, out: { medicine: 1.25 } },
    { name: 'Tax on luxuries', in: { gems: 0.7, perfume: 0.7, paintings: 0.7, wine: 0.7, boats: 0.7 } },
    { name: 'A scent everyone wants', in: { perfume: 1.3 }, out: { perfume: 1.25 } },
    { name: 'Harvest machines wanted', in: { tractors: 1.35 }, out: { tractors: 1.3 } },
    { name: 'Wind power everywhere', in: { turbines: 1.35 }, out: { turbines: 1.3 }, deep: { turbines: 1.2 } },
    { name: 'Coffee craze', in: { coffee: 1.2 }, out: { coffee: 1.2 }, deep: { coffee: 1.35 } },
    { name: 'Drought in the big canal', big: { tanker: 0.75, bulk: 0.75, heavy: 0.75 } },
    { name: 'Giant container ships', big: { container: 1.25 } },
    { name: 'Bigger car carriers', big: { cars: 1.25 } },
    { name: 'Cold ships run short', big: { reefer: 0.75 } },
    { name: 'Trade war', in: { cars: 0.7, gadgets: 0.7, clothes: 0.7, motorbikes: 0.7, engines: 0.7 } },
    { name: 'Open borders', in: { gadgets: 1.15, medicine: 1.15, perfume: 1.15, gems: 1.15, cars: 1.15 }, need: { customs: 0.67 } },
    { name: 'Season of gifts', in: { perfume: 1.2, gadgets: 1.15, glassware: 1.2, flowers: 1.2 }, deep: { perfume: 1.4, gadgets: 1.4, glassware: 1.4, flowers: 1.4 } },
    { name: 'Railways boom', in: { engines: 1.35 }, out: { engines: 1.3 } },
    { name: 'Sailing is in fashion', in: { boats: 1.35 }, out: { boats: 1.3 } },
    { name: 'Two wheels are back', in: { motorbikes: 1.35 }, out: { motorbikes: 1.3 } },
    { name: 'Fashion moves fast', in: { clothes: 1.2 }, out: { clothes: 1.2 }, deep: { clothes: 1.25 } },
    { name: 'Quiet at sea' },
  ],
}

// In one part of the world.
export const REGION: Stories = {
  days: [1, 2],
  list: [
    { name: 'Heat wave', in: { fruit: 1.25, wine: 1.3 }, need: { cold: 1.33 } },
    { name: 'Bumper harvest', in: { wheat: 0.75, fruit: 0.8 }, out: { wheat: 1.25, fruit: 1.2 } },
    { name: 'Poor harvest', in: { wheat: 1.3, fruit: 1.2 }, out: { wheat: 0.75, fruit: 0.8 } },
    { name: 'New houses going up', in: { timber: 1.3, cement: 1.25 } },
    { name: 'Steelworks reopen', in: { ore: 1.3 } },
    { name: 'New ore mine', in: { ore: 0.75 }, out: { ore: 1.3 } },
    { name: 'Sawmills busy', in: { timber: 0.8 }, out: { timber: 1.3 } },
    { name: 'Jewellery fair', in: { gems: 1.35 }, deep: { gems: 1.4 } },
    { name: 'Art auctions', in: { paintings: 1.35 }, out: { paintings: 1.25 }, deep: { paintings: 1.2 } },
    { name: 'Collectors sell up', in: { paintings: 0.75 }, out: { paintings: 1.4 } },
    { name: 'Weeks of fiesta', in: { fireworks: 1.35, wine: 1.25 } },
    { name: 'Fishing ban', in: { fish: 1.3 }, out: { fish: 0.65 } },
    { name: 'Perfume makers boom', out: { perfume: 1.4 } },
    { name: 'New gem mine', in: { gems: 0.75 }, out: { gems: 1.4 } },
    { name: 'New factories open', out: { gadgets: 1.25, clothes: 1.2 } },
    { name: 'Car plant opens', in: { cars: 0.8 }, out: { cars: 1.35, motorbikes: 1.25 } },
    { name: 'Medicine makers boom', out: { medicine: 1.35 } },
    { name: 'Hospitals run short', in: { medicine: 1.35 }, out: { medicine: 0.7 } },
    { name: 'New oil wells', in: { oil: 0.75 }, out: { oil: 1.3 } },
    { name: 'Refinery shut', in: { petrol: 1.3 }, out: { petrol: 0.7 } },
    { name: 'New refinery', in: { oil: 1.2 }, out: { petrol: 1.25 } },
    { name: 'Farms are growing', in: { tractors: 1.4 } },
    { name: 'Tractor plant opens', out: { tractors: 1.4 } },
    { name: 'Wedding season', in: { flowers: 1.25, perfume: 1.2, glassware: 1.2 } },
    { name: 'Glassblowers boom', out: { glassware: 1.35 } },
    { name: 'Great year for wine', in: { wine: 0.75 }, out: { wine: 1.35 } },
    { name: 'Coffee harvest', in: { coffee: 0.75 }, out: { coffee: 1.3 } },
    { name: 'New wind farms', in: { turbines: 1.4 } },
    { name: 'New railway', in: { engines: 1.35, cement: 1.2 } },
    { name: 'Boat show', in: { boats: 1.3 }, out: { boats: 1.2 }, deep: { boats: 1.4 } },
    { name: 'Tulip time', in: { flowers: 0.75 }, out: { flowers: 1.3 } },
    { name: 'Rail strike', need: { trains: 1.33 } },
    { name: 'More trains run', need: { trains: 0.67 } },
    { name: 'Border checks', need: { customs: 1.33 } },
    { name: 'Trade deal on food', out: { fruit: 1.2, fish: 1.2, wheat: 1.2, coffee: 1.2, wine: 1.2 } },
    { name: 'Export tax on raw goods', out: { oil: 0.7, ore: 0.7, timber: 0.7, wheat: 0.75, gems: 0.75 } },
    { name: 'Import tax on machines', in: { tractors: 0.7, engines: 0.7, turbines: 0.7, cars: 0.75, motorbikes: 0.75 } },
    { name: 'Fuel tax', gas: 1.25 },
    { name: 'Cheap fuel', gas: 0.7 },
    { name: 'Crime wave', need: { guards: 1.33 } },
    { name: 'Rival ports shut', deepAll: 1.5 },
    { name: 'Fireworks banned', in: { fireworks: 0.65 }, out: { fireworks: 1.2 } },
  ],
}

// At one port.
export const HERE: Stories = {
  days: [1, 1],
  list: [
    { name: 'Storms at sea', need: { tugs: 1.33, quay: 1.33 } },
    { name: 'Dockers on strike', need: { quay: 1.33, yard: 1.33 } },
    { name: 'Yard dug up', need: { yard: 1.33, gate: 1.33 } },
    { name: 'Leaking tanks', need: { tanks: 1.33, fire: 1.33 } },
    { name: 'Days of rain', need: { quay: 1.33, sheds: 1.33 } },
    { name: 'Power cuts', need: { cold: 1.33, trains: 1.33 } },
    { name: 'Gang of thieves about', need: { guards: 1.33, gate: 1.33 } },
    { name: 'Fires in the hills', need: { fire: 1.33, trains: 1.33 } },
    { name: 'Packers walk out', need: { sheds: 1.33, packers: 1.33 } },
    { name: 'New customs forms', need: { customs: 1.33, gate: 1.33 } },
    { name: 'Rails under repair', need: { yard: 1.33, trains: 1.33 } },
    { name: 'Truckers on strike', need: { sheds: 1.33, gate: 1.33 } },
    { name: 'Flu in town', need: { quay: 1.33, guards: 1.33, packers: 1.33 } },
    { name: 'Tugs in for repair', need: { tugs: 1.33, customs: 1.33 } },
    { name: 'Tugs on loan', need: { tugs: 0.67 } },
    { name: 'Extra dockers', need: { quay: 0.67 } },
    { name: 'Spare ground next door', need: { yard: 0.67 } },
    { name: 'New tanks on loan', need: { tanks: 0.67 } },
    { name: 'Dry weather', need: { sheds: 0.67 } },
    { name: 'Cool weather', need: { cold: 0.67 } },
    { name: 'Police on patrol', need: { guards: 0.67 } },
    { name: 'Fire brigade visits', need: { fire: 0.67 } },
    { name: 'Students help pack', need: { packers: 0.67 } },
    { name: 'Customs waves you through', need: { customs: 0.67 } },
    { name: 'Extra trains', need: { trains: 0.67 } },
    { name: 'New road opens', need: { gate: 0.67 } },
    { name: 'Low water', big: { tanker: 0.75, bulk: 0.75, heavy: 0.75 } },
    { name: 'High water', big: { tanker: 1.25, bulk: 1.25, heavy: 1.25 } },
    { name: 'Regatta days', run: 2 },
    { name: 'Fuel barge in port', gas: 0.7 },
    { name: 'City festival', in: { wine: 1.2, flowers: 1.2, fireworks: 1.2 }, deep: { wine: 1.4, flowers: 1.4, fireworks: 1.4 } },
    { name: 'Grand hotel opens', in: { fish: 1.2, wine: 1.2, flowers: 1.2 }, deep: { fish: 1.25 } },
    { name: 'Motor show', in: { cars: 1.25, motorbikes: 1.25 } },
    { name: 'All quiet here' },
  ],
}
