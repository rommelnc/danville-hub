// What the search looks through, built from our own facts. Runs in the browser, so nothing here may read a file.
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, type Day } from '@danville-hub/schools/days.ts';
import { schoolOn } from '@danville-hub/schools/school-day.ts';
import type { Catalog, Danger, Event, Office, Page, TownCatalog } from '@danville-hub/search';
import { clock, holiday, nameOf, sure } from '../today/days.ts';
import { haulerOf } from '../today/lines.ts';
import type { Closings, Services } from '../today/types.ts';
import type { Found, SearchData } from './data.ts';

/** A result that opens a page. */
export interface Guide extends Page {
  href: string;
  more: string;
  tile?: string;
}
/** An office as the search sees it, with its row to draw. */
export interface OfficeHit extends Office {
  row: Found;
}
/** Something that happens on a day, and the name of the page that says so. */
export interface Dated extends Event {
  source: string;
}

/** The pages of this site. Add yours here when it goes live. */
export const guidesAt = (root: string): Guide[] => [
  {
    title: 'See if there’s school', names: 'calendar', more: 'Every day off this school year', tile: 'pack', href: `${root}school/`,
    also: 'holiday holidays break vacation minimum short closed open class classes day days off next start starts again back first last year schedule finals exams students escuela',
  },
  { title: 'Find who to call', names: 'phone numbers contacts', more: 'Every office and its number', tile: 'phone', href: `${root}who/`, also: 'office offices list telefono' },
];
const siteAt = (report: string): Guide[] => [
  { title: 'About this site', more: 'Made by neighbors, not by the town', href: '#about', also: 'privacy private data cookies tracking runs made makes owner official unofficial volunteer trust real ai site website hub' },
  { title: 'Report a mistake', names: 'feedback', more: 'On GitHub, with a free account', href: report, also: 'wrong error mistake incorrect outdated broken phone number contact fix correction suggest suggestion site website' },
];

const PLACES = { danville: 'danville', 'san ramon': 'san-ramon', 'dougherty valley': 'san-ramon', alamo: 'alamo', blackhawk: 'blackhawk', diablo: 'diablo' } as const;

/** Public holidays an office's list doesn't reach. We say so, because saying nothing would read as "open". */
function unknownDays(what: string, closings: Closings, today: Day): Dated[] {
  const days = Array.from({ length: 366 }, (_, i) => add(today, i)).filter((day) => sure(closings, day) === 'unsure');
  return days.map((day) => ({ title: `We don’t know if ${what} are open on ${holiday(day)}`, also: 'closed holiday', from: day, source: closings.source }));
}

function datesIn(services: Services, town: Town, today: Day): Dated[] {
  const { offices, libraryClosings } = services;
  const { moved, unsure, trees, source } = haulerOf(services, town);
  const closed = (title: string, { closed: ranges, source: page }: Closings): Dated[] =>
    ranges.map(({ from, through }) => ({ title, also: 'open holiday holidays', from, to: through, source: page }));
  return [
    ...(town === 'danville' ? [...closed('Town offices are closed', offices.closings), ...unknownDays('town offices', offices.closings, today)] : []),
    ...closed('Libraries are closed', libraryClosings),
    ...libraryClosings.early.map(({ on, closes }) => ({ title: `Libraries close at ${clock(closes)}`, from: on, source: libraryClosings.source })),
    ...unknownDays('libraries', libraryClosings, today),
    ...moved.map((day) => ({ title: `${nameOf(day)}’s garbage is picked up on ${nameOf(add(day, 1))}`, also: 'trash truck late delay delayed holiday basura', from: add(day, 1), source })),
    ...unsure.map((day) => ({ title: `We don’t know if garbage comes on ${holiday(day) ?? 'this holiday'}`, also: 'trash pickup truck late delay delayed holiday basura', from: day, source })),
    { title: 'Holiday trees go out on your garbage day', names: 'christmas tree', also: 'xmas pickup recycle arbol navidad', from: trees.from, to: trees.through, source },
  ];
}

export interface HubCatalog extends Catalog<Town> {
  guides: readonly Guide[];
  site: readonly Guide[];
  inTown: (town: Town) => TownCatalog & { offices: readonly OfficeHit[]; dates: readonly Dated[] };
}

/** `root` is the address of the front page, with a slash at the end. */
export function catalogFor(data: SearchData, today: Day, { root, report }: { root: string; report: string }): HubCatalog {
  const { offices, services, years, cards, schools } = data;
  const hits = offices.map((row): OfficeHit => ({
    row,
    title: row.need, who: row.who, names: row.names, also: row.also, phone: row.phone, emergency: row.emergency,
    front: row.rank === 'main',
    safety: row.area === 'Safety',
    fallback: row.rank === 'fallback',
    schools: row.need === 'Public schools',
  }));
  const made = new Map<Town, ReturnType<HubCatalog['inTown']>>();
  const inTown = (town: Town) => ({
    answers: [], // written answers come with the question box (Hub 0.3)
    offices: hits.filter(({ row }) => !row.towns || row.towns.includes(town)),
    dates: datesIn(services, town, today),
    hours: town === 'danville' ? (['town', 'library'] as const) : (['library'] as const),
  });
  const school = `${root}school/`;
  return {
    inTown: (town) => made.get(town) ?? made.set(town, inTown(town)).get(town)!, // the search remembers each item's words
    guides: guidesAt(root),
    site: siteAt(report),
    places: PLACES,
    schools,
    schoolStarts: (years.find(({ last }) => today <= last) ?? years.at(-1)!).first,
    schoolDay: (day) => (schoolOn(years, day, 'tk8').state === 'unknown' ? undefined : `${school}?day=${day}`),
    schoolYear: school,
    onCard: Object.fromEntries(Object.entries(cards).map(([danger, { buttons }]) => [danger, buttons.map(({ phone }) => phone)])) as Record<Danger, string[]>,
  };
}
