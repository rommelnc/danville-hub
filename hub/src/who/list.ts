import { factText, STALE_AFTER_DAYS, type Content, type Source } from '@danville-hub/content';
import { towns, type Town } from '@danville-hub/design/astro/towns.ts';
import { add, say, weekday, type Day } from '@danville-hub/schools/days.ts';
import { holiday, holidays, sure } from '../today/days.ts';
import type { Services } from '../today/types.ts';
import { areas, offices, type Area, type Office } from './offices.ts';

/** An office with its facts filled in, ready to show. */
export interface Row extends Pick<Office, 'need' | 'who' | 'tile' | 'emergency' | 'link' | 'note' | 'unsure'> {
  /** Its place on the town's page. */
  id: string;
  phone?: string;
  /** The official page the row links to. */
  page: Source;
  where?: string;
  hours?: string;
  /** Each closing still ahead, and the last day it matters. */
  closed: { text: string; until: string }[];
  /** Holidays coming up when we can't say whether it is open, and the last of them. */
  doubt?: { text: string; until: string };
  /** What to do while they're closed. It takes the place of the note. */
  meanwhile?: { text: string; until: string };
}

export interface TownList {
  groups: { area: Area; rows: Row[] }[];
  /** Every official page the list rests on. */
  sources: Source[];
  /** The day the oldest fact was checked, and the first day it counts as old. */
  checked: string;
  oldFrom: string;
}

type Closing = NonNullable<Office['closed']>[number];

/** The names of every fact an office's row rests on. */
export const uses = (office: Office) =>
  [office.phone, office.steps, office.meanwhile, office.covers, office.where, office.hours, ...(office.closed ?? []).flatMap(closingFacts)].filter((name) => name !== undefined);
export const closingFacts = (closing: Closing) => (typeof closing === 'string' ? [closing] : [closing.early, closing.at]);

/** How many closings a row shows at most, so it stays short. The next one moves in when the first is over. */
const CLOSINGS = 3;

/** Who to call in one town. `today` drops closings that are over. `services` has the lists of closings. */
export function whoToCall(town: Town, content: Content, today: string, services: Services): TownList {
  const ours = offices.filter((office) => !office.towns || office.towns.includes(town));
  const facts = [...new Set(ours.flatMap(uses))].map((name) => find(content.facts, name));
  const pages = new Set([...facts.map((fact) => fact.source), ...ours.flatMap(({ source }) => source ?? [])]);
  const checked = facts.map((fact) => fact.checked).sort()[0]!;
  return {
    groups: areas.map((area) => ({
      area,
      rows: ours.filter((office) => office.area === area).map((office) => rowFor(office, content, today, services)),
    })),
    sources: [...pages].map((name) => find(content.sources, name)),
    checked,
    oldFrom: addDays(checked, STALE_AFTER_DAYS + 1),
  };
}

/** "anything-else-at-the-town": a link to a town's page can lead to one row. */
export const rowId = ({ need }: Office) => need.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function rowFor(office: Office, { facts, sources }: Content, today: string, services: Services): Row {
  const { need, who, tile, emergency, link, unsure } = office;
  const text = (name: string | undefined) => (name ? factText(find(facts, name)) : undefined);
  const page = office.source ?? (office.phone && find(facts, office.phone).source);
  if (!page || Boolean(office.phone) === Boolean(link)) throw new Error(`"${need}, ${who}" needs a phone, or a link and its source`);
  const closed = (office.closed ?? []).map((closing) => closingText(closing, facts)).filter(({ until }) => until >= today).slice(0, CLOSINGS);
  const during = closed[0] && text(office.meanwhile);
  return {
    id: rowId(office),
    need, who, tile, emergency, link, unsure,
    note: during ? undefined : (office.note ?? text(office.steps)),
    meanwhile: during ? { text: during, until: closed[0]!.until } : undefined,
    phone: text(office.phone),
    page: find(sources, page),
    where: text(office.where),
    hours: text(office.hours),
    closed,
    doubt: doubtOf(office, today, services),
  };
}

/** The holidays in the next two weeks, as on the front page. */
function doubtOf({ holidays: kept }: Office, today: Day, services: Services): Row['doubt'] {
  if (!kept) return undefined;
  const list = kept === 'danville' ? services.offices.closings : kept === 'san-ramon' ? services.cityClosings : undefined;
  const days = Array.from({ length: 14 }, (_, i) => add(today, i)).filter((day) => weekday(day) % 6 > 0 && (list ? sure(list, day) === 'unsure' : holiday(day)));
  return days.length > 0 ? { text: `We don’t know if they’re open ${holidays(days, shortDay)}. Call before you go.`, until: days.at(-1)! } : undefined;
}

function closingText(closing: Closing, facts: Content['facts']): Row['closed'][number] {
  const early = typeof closing !== 'string';
  const day = find(facts, early ? closing.early : closing);
  if (day.kind !== 'date') throw new Error('"closed" needs a date fact');
  const until = day.until ?? day.on;
  if (early) return { text: `Closes at ${factText(find(facts, closing.at))} on ${shortDay(day.on)}`, until };
  if (!day.until) return { text: `Closed ${shortDay(day.on)}`, until };
  // Two days are "24 and 25", and more are "25 to January 3".
  if (day.until !== addDays(day.on, 1)) return { text: `Closed ${shortDay(day.on)} to ${shortDay(day.until)}`, until };
  const sameMonth = day.on.slice(0, 7) === day.until.slice(0, 7);
  return { text: `Closed ${shortDay(day.on)} and ${sameMonth ? Number(day.until.slice(8)) : shortDay(day.until)}`, until };
}

export function find<T>(records: Map<string, T>, name: string): T {
  const found = records.get(name);
  if (!found) throw new Error(`hub/content has nothing called "${name}"`);
  return found;
}

export const shortDay = (day: string) => say(day, { month: 'long', day: 'numeric' });

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
}

export const townIds = Object.keys(towns) as Town[];
