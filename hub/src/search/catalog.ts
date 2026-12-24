// What the search looks through, built from our own facts. Runs in the browser, so nothing here may read a file.
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, weekday, type Day } from '@danville-hub/schools/days.ts';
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
  /** The one day it happens, when people also look for it under another: a late pickup, under the holiday. */
  on?: Day;
  source: string;
}

/** The pages of this site. Add yours here when it goes live. */
export const guidesAt = (root: string): Guide[] => [
  {
    title: 'See if there’s school', names: 'calendar', more: 'Every day off this school year', tile: 'pack', href: `${root}school/`,
    also: 'elementary middle high holiday holidays break vacation minimum short closed open class classes day days off next start starts again back first last year schedule finals exams students escuela',
  },
  {
    title: 'Find your school', names: 'report sick day reach absence bell schedule elementary middle high', more: 'Sick days, office, bell times', tile: 'school', href: `${root}school/all/`,
    also: 'absent ill flu fever attendance call late start end dismissal time times hours office phone find list enfermo enferma hijo hija falta ausencia',
  },
  {
    title: 'Find grades, menus, buses and forms', names: 'grade menu bus form lunch reportcard', more: 'Everything else for school families', tile: 'pack', href: `${root}school/find/`, whole: true,
    also: 'school schools breakfast infinite campus parentsquare nutrislice portal report medicine childcare after before enroll enrollment kindergarten transfer volunteer calificaciones almuerzo escolar escuela inscribir hijo hija hijos autobus',
  },
  {
    title: 'Report bullying or a threat', names: 'bully bullied bullies', more: 'At a public school: where the district takes reports', tile: 'pack', href: `${root}school/find/#report-bullying-or-a-threat`,
    also: 'cyberbullying harassment harass harassed harassing threats threaten threatened discrimination hate acoso acosan amenaza amenazan',
    helps: 'being student students child kid kids older school schools class sufre escolar escuela hijo hija',
  },
  { title: 'Find who to call', names: 'phone numbers contacts', more: 'Every office and its number', tile: 'phone', href: `${root}who/`, also: 'office offices list telefono' },
];
/** The home project guides are the Town of Danville's, so they answer only there. */
const danvilleAt = (root: string): Guide[] => {
  const at = (page: string) => `${root}danville/permits/${page}/`;
  return [
    { title: 'See if you need a permit', names: 'project projects', more: 'For home projects in Danville', tile: 'hammer', href: at('do-i-need-one'), also: 'permits build building remodel shed deck fence wall tree addition adu patio construction permiso' },
    { title: 'Redo a kitchen or bathroom', names: 'remodel', more: 'Danville: the permit, step by step', tile: 'kitchen', href: at('kitchen-or-bathroom'), also: 'permit renovate renovation sink shower tub toilet counter cabinets cocina bano' },
    { title: 'Replace a water heater, furnace or AC', names: 'air conditioner conditioning hvac tankless', more: 'Danville: the permit, step by step', tile: 'heater', href: at('water-heater-furnace-ac'), also: 'permit new install heat pump heating cooling' },
    { title: 'Get a permit, step by step', names: 'inspection inspections', more: 'Danville: apply, pay and book an inspection', tile: 'tower', href: at('apply-and-inspections'), also: 'apply application schedule book inspector plan review status permits' },
  ];
};
const siteAt = (root: string, report: string): Guide[] => [
  { title: 'About this site', more: 'Made by neighbors, not by the town', href: '#about', also: 'privacy private data cookies tracking runs made makes owner official unofficial volunteer trust real ai site website hub' },
  {
    title: 'What this device remembers', names: 'privacy private cookies cookie forget remember', more: 'Your town, garbage day and schools. See them, and forget them', tile: 'device', href: `${root}device/`,
    also: 'data tracking track store stored storage save saved keep kept delete clear remove reset picks my town garbage day school',
  },
  { title: 'Report a mistake', names: 'feedback', more: 'On GitHub, with a free account', href: report, also: 'wrong error mistake incorrect outdated broken phone number contact fix correction suggest suggestion site website' },
];

const PLACES = { danville: 'danville', 'san ramon': 'san-ramon', 'dougherty valley': 'san-ramon', alamo: 'alamo', blackhawk: 'blackhawk', diablo: 'diablo' } as const;

/** Public holidays an office's list doesn't reach. We say so, because saying nothing would read as "open". */
function unknownDays(what: string, closings: Closings, today: Day): Dated[] {
  const days = Array.from({ length: 366 }, (_, i) => add(today, i)).filter((day) => sure(closings, day) === 'unsure');
  return days.map((day) => ({ title: `We don’t know if ${what} are open on ${holiday(day)}`, also: 'closed holiday', from: day, source: closings.source }));
}

function datesIn(services: Services, town: Town, today: Day): Dated[] {
  const { offices, cityClosings, libraryClosings } = services;
  const { moved, unsure, through, trees, source } = haulerOf(services, town);
  const closed = (title: string, { closed: ranges, source: page }: Closings): Dated[] =>
    ranges.map(({ from, through: to }) => ({ title, also: 'open closed close holiday holidays', from, to, source: page }));
  // Past the days we worked out, a holiday may move the pickup.
  const later = Array.from({ length: 366 }, (_, i) => add(today, i)).filter((day) => day > through && weekday(day) % 6 > 0 && holiday(day));
  return [
    ...(town === 'danville' ? [...closed('Town office closing days', offices.closings), ...unknownDays('town offices', offices.closings, today)] : []),
    ...(town === 'san-ramon' ? [...closed('City office closing days', cityClosings), ...unknownDays('city offices', cityClosings, today)] : []),
    ...closed('Library closing days', libraryClosings),
    ...libraryClosings.early.map(({ on, closes }) => ({ title: `Library early closing, at ${clock(closes)}`, also: 'close closes closed', from: on, source: libraryClosings.source })),
    ...unknownDays('libraries', libraryClosings, today),
    ...moved.map((day) => ({ title: `Holiday pickup: ${nameOf(day)}’s garbage comes ${nameOf(add(day, 1))}`, also: 'trash truck pickup picked late delay delayed basura', from: day, to: add(day, 1), on: add(day, 1), source })),
    ...[...unsure, ...later].map((day) => ({ title: `We don’t know if garbage comes on ${holiday(day) ?? 'this holiday'}`, also: 'trash pickup truck late delay delayed holiday basura', from: day, source })),
    { title: `${town === 'san-ramon' ? 'Houses: holiday' : 'Holiday'} trees go out on your garbage day`, names: 'christmas tree', also: 'xmas pickup recycle arbol navidad', from: trees.from, to: trees.through, source },
  ];
}

export interface HubCatalog extends Catalog<Town> {
  guides: readonly Guide[];
  site: readonly Guide[];
  inTown: (town: Town) => TownCatalog & { answers: readonly Guide[]; offices: readonly OfficeHit[]; dates: readonly Dated[] };
}

/** `root` is the address of the front page, with a slash at the end. */
export function catalogFor(data: SearchData, today: Day, { root, report }: { root: string; report: string }): HubCatalog {
  const { offices, services, years, cards, schools } = data;
  const hits = offices.map((row): OfficeHit => ({
    row,
    title: row.need, who: row.who, names: row.names, also: row.also, helps: row.helps, phone: row.phone, emergency: row.emergency,
    front: row.rank === 'main',
    safety: row.area === 'Safety',
    fallback: row.rank === 'fallback',
    schools: row.need === 'Public schools',
  }));
  const made = new Map<Town, ReturnType<HubCatalog['inTown']>>();
  const inTown = (town: Town) => ({
    answers: town === 'danville' ? danvilleAt(root) : [], // written answers come with the question box (Hub 0.3)
    offices: hits.filter(({ row }) => !row.towns || row.towns.includes(town)),
    dates: datesIn(services, town, today),
    hours: town === 'danville' ? (['town', 'library'] as const) : (['library'] as const),
  });
  const school = `${root}school/`;
  return {
    inTown: (town) => made.get(town) ?? made.set(town, inTown(town)).get(town)!, // the search remembers each item's words
    guides: guidesAt(root),
    site: siteAt(root, report),
    places: PLACES,
    schools: schools.map((one) => ({ ...one, href: `${school}${one.id}/` })),
    schoolStarts: (years.find(({ last }) => today <= last) ?? years.at(-1)!).first,
    schoolDay: (day) => (schoolOn(years, day, 'tk8').state === 'unknown' ? undefined : `${school}?day=${day}`),
    schoolYear: school,
    onCard: Object.fromEntries(Object.entries(cards).map(([danger, { buttons }]) => [danger, buttons.map(({ phone }) => phone)])) as Record<Danger, string[]>,
  };
}
