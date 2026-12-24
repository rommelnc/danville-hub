import { factText, STALE_AFTER_DAYS, type Content, type Fact, type Source } from '@danville-hub/content';
import { towns, type Town } from '@danville-hub/design/astro/towns.ts';
import { areas, offices, type Area, type Office } from './offices.ts';

/** An office with its facts filled in, ready to show. */
export interface Row extends Pick<Office, 'need' | 'who' | 'tile' | 'emergency' | 'link' | 'note' | 'unsure'> {
  phone?: string;
  /** The official page the row links to. */
  page: Source;
  where?: string;
  hours?: string;
  closed?: { text: string; until: string };
}

export interface TownList {
  groups: { area: Area; rows: Row[] }[];
  /** Every official page the list rests on. */
  sources: Source[];
  /** The day the oldest fact was checked, and the first day it counts as old. */
  checked: string;
  oldFrom: string;
}

const uses = (office: Office) =>
  [office.phone, office.covers, office.where, office.hours, office.closed].filter((name) => name !== undefined);

/** Who to call in one town. `today` drops closings that are over. */
export function whoToCall(town: Town, content: Content, today: string): TownList {
  const ours = offices.filter((office) => !office.towns || office.towns.includes(town));
  const facts = [...new Set(ours.flatMap(uses))].map((name) => find(content.facts, name));
  const pages = new Set([...facts.map((fact) => fact.source), ...ours.flatMap(({ source }) => source ?? [])]);
  const checked = facts.map((fact) => fact.checked).sort()[0]!;
  return {
    groups: areas.map((area) => ({
      area,
      rows: ours.filter((office) => office.area === area).map((office) => row(office, content, today)),
    })),
    sources: [...pages].map((name) => find(content.sources, name)),
    checked,
    oldFrom: addDays(checked, STALE_AFTER_DAYS + 1),
  };
}

function row(office: Office, { facts, sources }: Content, today: string): Row {
  const { need, who, tile, emergency, link, note, unsure } = office;
  const text = (name: string | undefined) => (name ? factText(find(facts, name)) : undefined);
  const page = office.source ?? (office.phone && find(facts, office.phone).source);
  if (!page || Boolean(office.phone) === Boolean(link)) throw new Error(`"${need}, ${who}" needs a phone, or a link and its source`);
  return {
    need, who, tile, emergency, link, note, unsure,
    phone: text(office.phone),
    page: find(sources, page),
    where: text(office.where),
    hours: text(office.hours),
    closed: office.closed ? closing(find(facts, office.closed), today) : undefined,
  };
}

function closing(fact: Fact, today: string): Row['closed'] {
  if (fact.kind !== 'date' || !fact.until) throw new Error('"closed" needs a date fact with its last day');
  return fact.until < today ? undefined : { text: `Closed ${shortDay(fact.on)} to ${shortDay(fact.until)}`, until: fact.until };
}

export function find<T>(records: Map<string, T>, name: string): T {
  const found = records.get(name);
  if (!found) throw new Error(`hub/content has nothing called "${name}"`);
  return found;
}

const monthAndDay = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
export const shortDay = (day: string) => monthAndDay.format(new Date(day));

function addDays(day: string, days: number): string {
  return new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
}

export const townIds = Object.keys(towns) as Town[];
