import type { Town } from '@danville-hub/design/astro/towns.ts';

/** One row of "Who to call". Numbers, addresses, hours and dates are names of facts in hub/content/facts.yaml. */
export interface Office {
  /** What the reader needs, in their words. */
  need: string;
  who: string;
  area: Area;
  /** A poster in packages/design/art/tiles.svg. */
  tile: string;
  /** Leave out when everyone here calls the same office. */
  towns?: readonly Town[];
  phone?: string;
  /** Shown first, as a button: call 911 before the office. */
  emergency?: boolean;
  /** For an office we only link to: the button's words. */
  link?: string;
  /** The page `who` links to. Left out, it is the page the phone number came from. */
  source?: string;
  /** Why this office is on these towns' lists, when its own page says so. */
  covers?: string;
  where?: string;
  hours?: string;
  /** Days it is shut on top of its usual hours, or closes early, in order. */
  closed?: readonly (string | { early: string; at: string })[];
  /**
   * A town, city or county office, which may be shut on a public holiday. A town's name: that town has a list of its
   * closings (hub/content/services.yaml), so only the days after its end are in doubt. unlisted: we haven't found a list.
   */
  holidays?: 'danville' | 'san-ramon' | 'unlisted';
  note?: string;
  /** What to do before or while you call. It has a source, so it is a fact, not a note. */
  steps?: string;
  /** Said instead of `steps` until the first of `closed` is over. */
  meanwhile?: string;
  /** What we couldn't confirm. */
  unsure?: string;
  /** For the search: other names for what they do, worth as much as `need`. */
  names?: string;
  /** For the search: everyday words that lead here, some in Spanish. */
  also?: string;
  /** For the search: words that fit, but say too little to lead here by themselves. */
  helps?: string;
  /** For the search. main: one of the basics, so it wins a tie and shows for a town's name. fallback: who to try when we have nothing. */
  rank?: 'main' | 'fallback';
}

export const areas = ['Safety', 'Your home', 'School and library', 'Around town'] as const;
export type Area = (typeof areas)[number];
/** Short, so the links to all four fit on one line of a phone. */
export const areaLinks: Record<Area, string> = { Safety: 'Safety', 'Your home': 'Home', 'School and library': 'School', 'Around town': 'Town' };

const COUNTY = ['alamo', 'blackhawk', 'diablo'] as const;
const NOT_SAN_RAMON = ['danville', ...COUNTY] as const;
const LIBRARY_CLOSED = ['library-christmas', { early: 'library-early-day', at: 'library-early-time' }, 'library-new-year', 'library-january'];

// Everyday words, for the search.
const POLICE = 'harassment harass harassing harassed cop cops crime burglary broken broke vandalism noise loud party report stolen theft package porch pirate parking car accident crash neighbor suspicious nonemergency policia ruido';
const BUILDING = 'permits permiso remodel renovate renovation addition deck roof solar pool window electrical construction inspection inspector plans build building kitchen bathroom furnace waterheater siding sink stove cabinet move add install replace counter office hours open closed cost price fee long take';
const PLANNING = 'fence tree oak cut down remove removal zoning setback shed deck adu unit';
/** "Broken" and "main" fit much else, such as a toilet, or the town's main number. */
const WATER_HELPS = 'broken burst main';
const WATER = 'watermain hydrant leak leaking pipe bill meter pressure tap agua';
const SEWER = 'sewage shower bathtub toilet drain sink clog clogged smell backup overflow plumbing';
const GARBAGE = 'trash rubbish waste bulky couch sofa furniture mattress junk cleanup bin can cart green organics recycling compost truck missed late day picked collected collection dump holiday christmas tree basura';
const CARTS = 'pilas compost plastic glass battery batteries mattress food scraps garbage trash organics reciclaje';
const HAZARD = 'pilas pintura hazard toxic poison battery batteries oil disposal dispose garbage dump';
const BOOKS = 'library book books card address location story reading hours open time biblioteca horario';
const STREETS = 'bache storm drain clogged pothole streetlight light lamp sidewalk sign signal road street tree branch fallen broken repair fix graffiti calle';

export const offices: readonly Office[] = [
  { area: 'Safety', tile: 'beacon', need: 'Police, when it’s not an emergency', who: 'Danville Police', phone: 'danville-police-phone', towns: ['danville'], also: POLICE },
  { area: 'Safety', tile: 'beacon', need: 'Police, when it’s not an emergency', who: 'San Ramon Police, any hour', phone: 'san-ramon-police-phone', towns: ['san-ramon'], also: POLICE },
  { area: 'Safety', tile: 'beacon', need: 'Police, when it’s not an emergency', who: 'County Sheriff, dispatch', phone: 'sheriff-phone', towns: COUNTY, also: POLICE },
  { area: 'Safety', tile: 'beacon', need: 'The sheriff’s station in Alamo, when it’s not an emergency', who: 'County Sheriff, Valley Station', phone: 'valley-station-phone', towns: ['alamo', 'diablo'], also: 'police cop' },
  { area: 'Safety', tile: 'beacon', need: 'Blackhawk’s own police, when it’s not an emergency', who: 'Blackhawk Police, part of the sheriff’s office', phone: 'blackhawk-police-phone', covers: 'blackhawk-police-covers', towns: ['blackhawk'], also: POLICE },
  { area: 'Safety', tile: 'hydrant', need: 'Fire district, when it’s not an emergency', who: 'San Ramon Valley Fire', phone: 'fire-phone', covers: 'fire-covers', also: 'station department smoke alarm burn hydrant', rank: 'main' },
  { area: 'Safety', tile: 'gas', need: 'You smell gas', who: 'PG&E says to call 911', phone: 'gas-smell-phone', steps: 'gas-first', also: 'leak odor natural pge' },
  { area: 'Safety', tile: 'line', need: 'Power line on the ground', who: 'Call 911 first, then PG&E', phone: 'line-down-phone', emergency: true, steps: 'line-first', also: 'wire wires down downed fallen electricity pge' },
  { area: 'Safety', tile: 'care', need: 'Thinking about suicide, or in crisis', who: '988 Suicide and Crisis Lifeline, any hour', phone: 'crisis-phone', note: 'Call or text.', also: 'lifeline hotline counselor therapist' },
  { area: 'Safety', tile: 'care', need: 'A partner or someone at home is hurting you', who: 'National Domestic Violence Hotline, any hour', phone: 'violence-phone', also: 'hotline shelter husband wife abuse' },
  { area: 'Safety', tile: 'care', need: 'You think a child is being hurt', who: 'Childhelp, National Child Abuse Hotline', phone: 'child-phone', also: 'abuse neglect cps hotline report' },
  { area: 'Safety', tile: 'poison', need: 'Poison, or too much medicine', who: 'Poison Help', phone: 'poison-phone', steps: 'poison-first', also: 'control center swallowed pills overdose bleach mushroom' },
  { area: 'Safety', tile: 'phone', need: 'Emergency alerts on your phone', who: 'County Community Warning System', link: 'Sign up', source: 'county-alerts', also: 'evacuation evacuate wildfire siren warning alert text' },

  { area: 'Your home', tile: 'house', need: 'Building permit', who: 'Town of Danville, Permit Center', phone: 'danville-permit-phone', closed: ['danville-closed'], holidays: 'danville', towns: ['danville'], names: 'roof', also: BUILDING, rank: 'main' },
  { area: 'Your home', tile: 'house', need: 'Building permit', who: 'City of San Ramon, Building', phone: 'san-ramon-permit-phone', closed: ['san-ramon-closed'], holidays: 'san-ramon', towns: ['san-ramon'], names: 'roof', also: BUILDING, rank: 'main' },
  { area: 'Your home', tile: 'house', need: 'Building permit', who: 'Contra Costa County, Permit Center', phone: 'county-permit-phone', holidays: 'unlisted', towns: COUNTY, names: 'roof', also: `${BUILDING} ${PLANNING}`, rank: 'main' },
  { area: 'Your home', tile: 'fence', need: 'What you can build, and where', who: 'Town of Danville, Planning', phone: 'danville-planning-phone', closed: ['danville-closed'], holidays: 'danville', towns: ['danville'], names: 'planning', also: PLANNING },
  { area: 'Your home', tile: 'fence', need: 'What you can build, and where', who: 'City of San Ramon, Planning', phone: 'san-ramon-planning-phone', closed: ['san-ramon-closed'], holidays: 'san-ramon', towns: ['san-ramon'], names: 'planning', also: PLANNING },
  { area: 'Your home', tile: 'water', need: 'Water', who: 'EBMUD', phone: 'ebmud-phone', covers: 'ebmud-danville-covers', note: 'For a broken water main or fire hydrant, call at any hour.', towns: ['danville'], also: WATER, helps: WATER_HELPS, rank: 'main' },
  { area: 'Your home', tile: 'water', need: 'Water', who: 'EBMUD', phone: 'ebmud-phone', covers: 'ebmud-covers', note: 'For a broken water main or fire hydrant, call at any hour.', towns: COUNTY, also: WATER, helps: WATER_HELPS, rank: 'main' },
  { area: 'Your home', tile: 'water', need: 'Water, in Dougherty Valley', who: 'Dublin San Ramon Services District', phone: 'dsrsd-phone', covers: 'dsrsd-water-covers', towns: ['san-ramon'], also: `${WATER} dsrsd`, helps: WATER_HELPS, rank: 'main' },
  { area: 'Your home', tile: 'water', need: 'Water, in the rest of San Ramon', who: 'EBMUD', phone: 'ebmud-phone', covers: 'ebmud-covers', note: 'For a broken water main or fire hydrant, call at any hour.', towns: ['san-ramon'], also: WATER, helps: WATER_HELPS, rank: 'main' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer', who: 'Central San', phone: 'central-san-phone', covers: 'central-san-covers', towns: ['danville', 'alamo'], also: SEWER, helps: 'burst pipe' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer', who: 'Central San, we think', phone: 'central-san-phone', covers: 'central-san-covers', unsure: 'Central San covers county land in this part of the county, but its page doesn’t name your community. Ask if they serve your address.', towns: ['blackhawk', 'diablo'], also: SEWER, helps: 'burst pipe' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer, in south San Ramon', who: 'Dublin San Ramon Services District', phone: 'dsrsd-phone', covers: 'dsrsd-sewer-covers', unsure: 'We don’t know which street divides the two sewer agencies. This one has an address search on its map.', source: 'dsrsd-map', towns: ['san-ramon'], also: SEWER, helps: 'burst pipe' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer, in the rest of San Ramon', who: 'Central San', phone: 'central-san-phone', covers: 'central-san-covers', towns: ['san-ramon'], also: SEWER, helps: 'burst pipe' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer spilling or backing up', who: 'Central San', phone: 'central-san-spill-phone', covers: 'central-san-covers', towns: ['danville', 'alamo'], also: SEWER, helps: 'burst pipe', rank: 'main' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer spilling or backing up', who: 'Central San, we think', phone: 'central-san-spill-phone', covers: 'central-san-covers', unsure: 'Its page doesn’t name your community. If they don’t serve you, ask them who does.', towns: ['blackhawk', 'diablo'], also: SEWER, helps: 'burst pipe', rank: 'main' },
  { area: 'Your home', tile: 'pipe', need: 'Sewer spilling or backing up', who: 'Central San', phone: 'central-san-spill-phone', covers: 'central-san-covers', note: 'For homes this agency serves.', towns: ['san-ramon'], also: SEWER, helps: 'burst pipe', rank: 'main' },
  { area: 'Your home', tile: 'pipe', need: 'Water or sewer emergency, in office hours', who: 'Dublin San Ramon Services District', phone: 'dsrsd-day-phone', hours: 'dsrsd-hours', note: 'For homes this agency serves.', towns: ['san-ramon'], also: 'dsrsd leak backup overflow' },
  { area: 'Your home', tile: 'pipe', need: 'Water or sewer emergency, at all other times', who: 'Dublin San Ramon Services District', phone: 'dsrsd-night-phone', note: 'Holidays too. For homes this agency serves.', towns: ['san-ramon'], also: 'dsrsd leak backup overflow' },
  { area: 'Your home', tile: 'bin', need: 'Garbage pickup', who: 'Republic Services', phone: 'republic-phone', covers: 'republic-covers', towns: NOT_SAN_RAMON, also: GARBAGE, rank: 'main' },
  { area: 'Your home', tile: 'bin', need: 'Garbage pickup', who: 'ACI of San Ramon', phone: 'aci-phone', covers: 'aci-covers', towns: ['san-ramon'], names: 'recycle recycling green bin', also: `${GARBAGE} ${CARTS}`, rank: 'main' },
  { area: 'Your home', tile: 'carts', need: 'What goes in which cart', who: 'RecycleSmart', phone: 'recyclesmart-phone', covers: 'recyclesmart-covers', towns: NOT_SAN_RAMON, names: 'recycle recycling green bin', also: CARTS, rank: 'main' },
  { area: 'Your home', tile: 'carts', need: 'Paint, chemicals and other hazardous waste', who: 'Central San drop-off', phone: 'hazardous-phone', source: 'hazardous-waste', covers: 'hazardous-covers', where: 'hazardous-place', hours: 'hazardous-hours', closed: ['hazardous-closed'], towns: ['danville', 'san-ramon', 'alamo', 'blackhawk'], also: HAZARD },
  { area: 'Your home', tile: 'carts', need: 'Paint, chemicals and other hazardous waste', who: 'Central San drop-off', phone: 'hazardous-phone', source: 'hazardous-waste', covers: 'hazardous-covers', where: 'hazardous-place', hours: 'hazardous-hours', closed: ['hazardous-closed'], unsure: 'Their list doesn’t name Diablo, so call before you drive there.', towns: ['diablo'], also: HAZARD },
  { area: 'Your home', tile: 'bulb', need: 'Power and gas', who: 'PG&E', phone: 'power-phone', also: 'electricity electric energy bill meter pge luz', rank: 'main' },
  { area: 'Your home', tile: 'bulb', need: 'Power is out', who: 'PG&E outage line, any hour', phone: 'outage-phone', also: 'outage blackout lights off electricity electric went pge luz fue apagon' },

  { area: 'School and library', tile: 'pack', need: 'Public schools', who: 'San Ramon Valley Unified', phone: 'schools-phone', also: 'district srvusd enroll enrollment register registration transfer kindergarten teacher escuela', rank: 'fallback' },
  { area: 'School and library', tile: 'pin', need: 'Which school goes with my address?', who: 'School district', link: 'Look it up', source: 'find-your-school', also: 'boundary zone moving move neighborhood assigned' },
  { area: 'School and library', tile: 'book', need: 'Danville Library', who: 'Contra Costa County Library', phone: 'danville-library-phone', where: 'danville-library-place', closed: LIBRARY_CLOSED, towns: NOT_SAN_RAMON, also: BOOKS, rank: 'main' },
  { area: 'School and library', tile: 'book', need: 'San Ramon Library', who: 'Contra Costa County Library', phone: 'san-ramon-library-phone', where: 'san-ramon-library-place', closed: LIBRARY_CLOSED, towns: ['san-ramon'], also: BOOKS, rank: 'main' },
  { area: 'School and library', tile: 'book', need: 'Dougherty Station Library', who: 'Contra Costa County Library', phone: 'dougherty-library-phone', where: 'dougherty-library-place', closed: LIBRARY_CLOSED, towns: ['san-ramon'], also: BOOKS },

  { area: 'Around town', tile: 'cone', need: 'Pothole or broken streetlight', who: 'Town of Danville, Maintenance', phone: 'danville-streets-phone', closed: ['danville-closed'], holidays: 'danville', towns: ['danville'], also: STREETS },
  { area: 'Around town', tile: 'cone', need: 'Pothole, broken light or graffiti', who: 'City of San Ramon, Public Works', phone: 'san-ramon-streets-phone', steps: 'san-ramon-streets-after-hours', meanwhile: 'san-ramon-streets-closing', closed: ['san-ramon-closed'], holidays: 'san-ramon', towns: ['san-ramon'], also: STREETS },
  { area: 'Around town', tile: 'cone', need: 'Pothole on a county road', who: 'Contra Costa County, Public Works', phone: 'county-roads-phone', holidays: 'unlisted', towns: COUNTY, also: STREETS },
  { area: 'Around town', tile: 'paw', need: 'Lost or stray animal', who: 'County Animal Services', link: 'What to do', source: 'county-animals', covers: 'animals-covers', also: 'dog cat pet found injured deer bird raccoon dead coyote shelter abuse cruelty perro gato' },
  { area: 'Around town', tile: 'bug', need: 'Mosquitoes, rats and ticks', who: 'Mosquito and Vector Control', phone: 'mosquito-phone', note: 'No extra charge for people who live in the county.', also: 'mouse mice rodent pest bug insect ratas ratones mosquitos' },
  { area: 'Around town', tile: 'pool', need: 'Classes, camps and renting a room', who: 'Town of Danville, Recreation', phone: 'danville-recreation-phone', closed: ['danville-closed'], holidays: 'danville', towns: ['danville'], also: 'swim swimming pool lesson lessons summer class sports activity activities park party rent hall community center' },
  { area: 'Around town', tile: 'tower', need: 'Anything else at the town', who: 'Town of Danville, main office', phone: 'danville-office-phone', where: 'danville-office-place', closed: ['danville-closed'], holidays: 'danville', towns: ['danville'], also: 'city hall office council mayor event park hours open', rank: 'fallback' },
  { area: 'Around town', tile: 'tower', need: 'Anything else at the city', who: 'City of San Ramon', phone: 'san-ramon-city-phone', closed: ['san-ramon-closed'], holidays: 'san-ramon', towns: ['san-ramon'], also: 'town hall office council mayor event park classes camp', rank: 'fallback' },
];
