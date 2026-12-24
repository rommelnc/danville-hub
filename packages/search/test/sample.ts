// The design preview's sample data, as a catalog. Its numbers and dates are only here to try the rules on.
import { CALLS, DATES, PLACES, QUESTIONS, SAMPLE, SCHOOLS, TEL, YEAR } from '../../design/preview/data.js';
import { GUIDES } from '../../design/preview/search.js';
import { ours } from '../../design/preview/state.js';
import { schoolOn } from '../../design/preview/today.js';
import type { Catalog, Office, OfficeHours, Page } from '../src/index.ts';

export type Town = 'danville' | 'san-ramon' | 'alamo' | 'blackhawk' | 'diablo' | 'near-danville';
interface Sample {
  id: string;
  name: string;
  need: string;
  q: string;
  what: string;
  names?: string;
  also?: string;
  who?: string;
  front?: boolean;
  href?: string;
  tel?: string;
  first?: string;
  area?: string;
  from: string;
  to?: string;
}

/** Each row is made once, because the search remembers an item's words. */
const once = <T>(make: (row: Sample) => T) => {
  const made = new Map<Sample, T>();
  return (row: Sample): T => made.get(row) ?? made.set(row, make(row)).get(row)!;
};
const words = ({ names, also, who, front }: Sample) => ({ names, also, who, front });
const answer = once((row): Page => ({ ...words(row), title: row.q, href: `#${row.id}` }));
const guide = once((row): Page => ({ ...words(row), title: row.name, href: row.href }));
const office = once((row): Office => ({
  ...words(row),
  title: row.need,
  phone: row.tel,
  emergency: Boolean(row.first),
  safety: row.area === 'Safety',
  schools: /^(Schools|Grades|Messages)/.test(row.need),
  fallback: /^(Anything else|Schools)/.test(row.need),
}));
const event = once((row) => ({ ...words(row), title: row.what, from: row.from, to: row.to }));
const inTown = (list: unknown, town: string) => ours(list as never[], town) as Sample[];

export const sample: Catalog<Town> = {
  inTown: (town) => ({
    answers: inTown(QUESTIONS, town).map(answer),
    offices: inTown(CALLS, town).map(office),
    dates: inTown(DATES, town).map(event),
    hours: (town === 'danville' ? ['town', 'permits', 'library'] : ['library']) satisfies OfficeHours[],
  }),
  guides: (GUIDES as unknown as Sample[]).map(guide),
  site: [
    { title: 'About this site', href: '#about', also: 'privacy private data cookies tracking runs made makes owner official unofficial volunteer trust real ai site website hub' },
    { title: 'Report a mistake', names: 'feedback', also: 'wrong error mistake incorrect outdated broken phone number contact fix correction suggest suggestion site website' },
  ],
  places: PLACES as Record<string, Town>,
  schools: Object.entries(SCHOOLS).flatMap(([kind, names]) =>
    names.map((name) => ({ name, kind, href: `${name} ${kind}` === SAMPLE ? '#alamo-elementary' : undefined })),
  ),
  schoolStarts: YEAR.first,
  schoolDay: (day) => (schoolOn(day).state === 'unknown' ? undefined : `#school-${day}`),
  schoolYear: '#school',
  onCard: {
    gas: ['911', TEL.pge],
    co: ['911'],
    line: ['911', TEL.pge],
    fire: ['911'],
    poison: ['911', TEL.poison],
    danger: ['911'],
  },
};
