import { dangerIn, isEveryday, showsAlone, type Danger } from './danger.ts';
import { addDays, typedDate, type Break, type TypedDate } from './dates.ts';
import { placeIn, schoolIn, type School } from './places.ts';
import { find, meaning, type Item, type Match } from './words.ts';

/**
 * Search and ask, in one box. It answers a date, a place, a thing ("trash"), a worry ("gas smell") or a whole question.
 * The rules: danger first; an answer only when every word fits; "the closest" when some do; and an honest no.
 * It holds no facts and draws nothing: a page gives it a catalog, and shows what comes back.
 */
export type { School } from './places.ts';

export interface Page extends Item {
  /** Where the Enter key leads when this is the one sure answer. */
  href?: string;
  /** Covers many things, so it only answers when every word fits. It is never "the closest". */
  whole?: boolean;
}
export interface Office extends Item {
  phone?: string;
  /** The row says to call 911 first. */
  emergency?: boolean;
  /** An emergency office. Left out when someone only names a town. */
  safety?: boolean;
  /** Can help with any school whose page we don't have. */
  schools?: boolean;
  /** Offered when we have nothing at all. */
  fallback?: boolean;
}
export interface Event extends Item {
  from: string;
  to?: string;
}
export interface TownCatalog {
  answers: readonly Page[];
  offices: readonly Office[];
  dates: readonly Event[];
  /** The offices whose hours we know for any day. */
  hours: readonly OfficeHours[];
}
export type OfficeHours = 'town' | 'permits' | 'library';

export interface Catalog<Town extends string> {
  /** What belongs to one town, without anything that is over. */
  inTown: (town: Town) => TownCatalog;
  guides: readonly Page[];
  /** Pages about the site itself. The first is where "who are you?" leads. */
  site: readonly Page[];
  /** Names people type, in small letters, and the town whose offices serve each. */
  places: Readonly<Record<string, Town>>;
  schools: readonly School[];
  /** The first day of this school year. */
  schoolStarts: string;
  /** The page that answers a school day, or nothing when no calendar we read covers it. */
  schoolDay: (day: string) => string | undefined;
  /** The page with the whole school year. */
  schoolYear: string;
  /** The numbers on each danger's card, so that no number shows twice. */
  onCard: Readonly<Partial<Record<Danger, readonly string[]>>>;
}

/** What a day, a week or a break was asked about. */
export type Asked =
  | { about: 'school'; day: string; level: 'tk8' | 'high' | 'both' }
  | { about: 'school-week'; monday: string }
  | { about: 'school-break'; name: Break; year?: string }
  | { about: 'hours'; office: OfficeHours; day: string }
  /** "There’s no February 30." */
  | { about: 'no-such-day'; says: string };

export type Group =
  | { kind: 'answers' | 'guides' | 'site'; items: Page[] }
  | { kind: 'offices'; items: Office[] }
  | { kind: 'dates'; items: Event[]; /** Only what happens on this day. */ on?: string };

export interface Place<Town extends string> {
  name: string;
  town: Town;
  /** It is not the town the reader is seeing. What is found is for this one. */
  moved: boolean;
}

export interface Results<Town extends string> {
  /**
   * empty: nothing was typed. sure: every word fits. spelling: it fits once a letter is changed. closest: only some words fit.
   * none: we don't have it. For closest and none, 911 and 988 come first on the page: we may have missed what someone means.
   */
  found: 'empty' | 'sure' | 'spelling' | 'closest' | 'none';
  /** Help for this comes before everything else. */
  danger?: Danger;
  /** An everyday name with a danger word in it, like "fire station". */
  everyday?: boolean;
  /** A place to say something about, before the rest. */
  place?: Place<Town>;
  /** Whose offices and answers these are. */
  town: Town;
  /** A school named in the words. */
  school?: School;
  asked?: Asked;
  groups: Group[];
  /** What we took the words to be. */
  fixed?: string;
  /** Where the Enter key leads. Only when we are sure, and never past a danger. */
  go?: string;
}

export interface Options<Town extends string> {
  town: Town;
  /** YYYY-MM-DD, where our readers are. */
  today: string;
  /** 0 to 24. From 3 p.m. on, "is school open" means tomorrow. */
  hour: number;
  /** The last word may be unfinished. */
  typing?: boolean;
}

const ABOUT_US = /^\s*(who are you\b|(are you|is this) (the|a|an|with|from|part|run|official|real|legit)\b(?!.*\b(open|road|street|permit)\b))/i;
const SCHOOL = String.raw`\b((high|middle|elementary) ?school|kindergarten|elementary|school|class|classes|students?|escuela|clases)\b`;
const OPEN = /\b(open|opens|closed?|off|out|holiday|no|short|minimum|half|when|start|starts|end|ends|over)\b/gi;
const TOWN_OFFICE = /^(town|hall|offices?|permit)$/;
const TOWN_WORDS = /^(town|city|hall|offices?|permit|counter|center|hours?|time)$/;
const LIBRARY_WORDS = /^(librar(y|ies)|biblioteca|hours?|time)$/;

const without = (text: string, pattern: string | RegExp) => text.replace(new RegExp(pattern, 'gi'), ' ');
const lastDay = (event: Event) => event.to ?? event.from;
const level = (text: string) =>
  /\b(high school|highschool)\b/i.test(text) ? 'high' : /\b(elementary|middle|kinder\w*|tk)\b/i.test(text) ? 'tk8' : 'both';

export function search<Town extends string>(text: string, catalog: Catalog<Town>, options: Options<Town>): Results<Town> {
  const { today, typing = false } = options;
  const danger = dangerIn(text);
  if (showsAlone(danger)) return { found: 'sure', danger, town: options.town, groups: [] };
  if (text.trim().length < 2 || !/[\p{L}\p{N}]/u.test(text)) return { found: 'empty', town: options.town, groups: [] };

  /** No shortcut past a danger, or past a card about a place. */
  const goTo = (href: string | undefined, place?: unknown) => (danger || place ? undefined : href);
  const mine = catalog.inTown(options.town);
  const school = schoolIn(text, catalog.schools);
  if (school) {
    const groups: Group[] = school.href ? [] : [{ kind: 'offices', items: mine.offices.filter((office) => office.schools) }];
    return { found: 'sure', danger, town: options.town, school, groups, go: goTo(school.href) };
  }

  const named = placeIn(text, catalog.places);
  const town = named?.town ?? options.town;
  const moved = town !== options.town;
  const { answers, dates, hours, ...rest } = moved ? catalog.inTown(town) : mine;
  const card = (danger && catalog.onCard[danger]) ?? [];
  const offices = rest.offices.filter((office) => !danger || !(office.emergency || (office.phone && card.includes(office.phone))));

  if (ABOUT_US.test(text)) {
    return { found: 'sure', danger, town: options.town, groups: [{ kind: 'site', items: [...catalog.site] }], go: goTo(catalog.site[0]?.href) };
  }
  const alone = named && meaning(named.rest).words.length === 0;
  const place = named && (moved || alone) ? { name: named.name, town, moved } : undefined;
  const so = { danger, everyday: isEveryday(text) || undefined, place, town };
  if (alone) {
    return { ...so, found: 'sure', groups: [{ kind: 'offices', items: offices.filter(({ front, safety }) => front && !safety).slice(0, 4) }] };
  }

  // A date by itself, or with a school word, gets the school answer. Everything else different that day comes with it.
  let query = named ? named.rest : text;
  const groups: Group[] = [];
  const date = typedDate(query, today, catalog.schoolStarts) ?? schoolNow(query, options) ?? officeNow(query, options);
  if (date?.wrong) return { ...so, found: 'sure', asked: { about: 'no-such-day', says: date.wrong }, groups };
  if (date) {
    const { day, week, off, year } = date;
    const left = meaning(without(without(date.rest, SCHOOL), OPEN)).words;
    const onDay = day ? dates.filter((event) => event.from <= day && day <= lastDay(event)) : [];
    if (left.length === 0) {
      if (week) return { ...so, found: 'sure', asked: { about: 'school-week', monday: week }, groups };
      if (off) return { ...so, found: 'sure', asked: { about: 'school-break', name: off, year }, groups, go: goTo(catalog.schoolYear, place) };
      const schoolOnly = new RegExp(SCHOOL, 'i').test(date.rest);
      if (onDay.length > 0 && !schoolOnly) groups.push({ kind: 'dates', items: onDay, on: day });
      return { ...so, found: 'sure', asked: { about: 'school', day: day!, level: level(query) }, groups, go: goTo(catalog.schoolDay(day!), place) };
    }
    if (day) {
      const office = officeIn(left, date.rest);
      if (office && hours.includes(office)) return { ...so, found: 'sure', asked: { about: 'hours', office, day }, groups };
      const then = find(onDay, left.join(' '));
      if (then.sure) groups.push({ kind: 'dates', items: then.items, on: day });
    }
    if (!find([...answers, ...offices], query).sure) query = left.join(' '); // "trash pickup christmas" fits an answer as it is
  }

  const guides = moved ? [] : catalog.guides;
  const ahead = dates.filter((event) => lastDay(event) >= today);
  const hits: Hit[] = [
    hit('answers', find(answers, query, typing), 3),
    hit('guides', find(guides, query, typing)),
    hit('offices', find(offices, query, typing), 5),
    hit('dates', find(ahead, query, typing), 3),
    hit('site', find(catalog.site, query, typing)),
  ];
  const ranked = hits.filter(({ match }) => match.items.length > 0).sort((x, y) => y.match.totals[0]! - x.match.totals[0]!);
  const exact = ranked.filter(({ match }) => match.sure && !match.fixed);
  const strong = exact.length > 0 ? exact : ranked.filter(({ match }) => match.sure);
  const [first, second] = strong;
  // "gas is leeking", once we know what was meant, is no ordinary result.
  const meant = first?.match.fixed && !danger ? dangerIn(first.match.fixed) : undefined;
  if (meant) return search(first!.match.fixed, catalog, options);
  if (first) {
    // Items that fit half as well as the best one only get in the way.
    const { match } = first;
    const top = match.totals[0]!;
    const kept = strong
      .map((other) => ({ ...other, items: other.match.items.filter((_, i) => other.match.totals[i]! > top / 2) }))
      .filter(({ items }) => items.length > 0);
    const only = kept.reduce((count, { items }) => count + items.length, 0) === 1;
    const clear = match.words > 1 && (match.totals[1] ?? 0) < top && (second?.match.totals[0] ?? 0) < top;
    const certain = exact.length > 0 && groups.length === 0 && (only || clear);
    return {
      ...so,
      found: exact.length > 0 ? 'sure' : 'spelling',
      fixed: match.fixed || undefined,
      groups: [...groups, ...kept.map(({ kind, items, most }) => ({ kind, items: upTo(most, items) }) as Group)],
      go: certain ? goTo((match.items[0] as Page).href, place) : undefined,
    };
  }

  const loose = ranked
    .map((one) => ({ ...one, match: { ...one.match, items: one.match.items.filter((item) => !(item as Page).whole) } }))
    .filter(({ match }) => match.items.length > 0);
  const near = (from: Hit[], most: number) => from.slice(0, most).map(({ kind, match }) => ({ kind, items: match.items.slice(0, 2) }) as Group);
  // Beside a danger, a wild guess is only in the way.
  if (danger) return { ...so, found: 'sure', groups: [...groups, ...near(loose.filter(({ match }) => match.near), 1)] };
  if (loose.length > 0) return { ...so, found: 'closest', groups: [...groups, ...near(loose, 2)] };
  if (place || groups.length > 0) return { ...so, found: 'sure', groups };
  return { ...so, found: 'none', groups: [{ kind: 'offices', items: offices.filter(({ fallback }) => fallback) }] };
}

interface Hit {
  kind: Group['kind'];
  match: Match<Item>;
  most: number;
}
const hit = (kind: Group['kind'], match: Match<Item>, most = Infinity): Hit => ({ kind, match, most });

/** The first few, where a line that repeats on other days counts once. */
function upTo(most: number, items: Item[]): Item[] {
  const titles = [...new Set(items.map(({ title }) => title))].slice(0, most);
  return items.filter(({ title }) => titles.includes(title));
}

/** "Is town hall open?" means today. */
function officeNow(query: string, { today }: Options<string>): TypedDate | undefined {
  if (!/\bopen\b/i.test(query) || /\bwhen\b/i.test(query)) return undefined; // 'library closed' asks for the list of closings
  return officeIn(meaning(query.replace(OPEN, '')).words, query) ? { day: today, rest: query } : undefined;
}

/** "Is school open?" with no date means today, or tomorrow once today's classes are over. */
function schoolNow(query: string, { today, hour }: Options<string>): TypedDate | undefined {
  if (!new RegExp(SCHOOL, 'i').test(query) || !/\b(open|closed|out)\b/i.test(query) || /\b(year|summer|last|next)\b/i.test(query)) return undefined;
  if (meaning(query.replace(new RegExp(SCHOOL, 'i'), '').replace(OPEN, '')).words.length > 0) return undefined;
  return { day: hour >= 15 ? addDays(today, 1) : today, rest: '' };
}

/** Which office's hours were asked for, when the words say nothing else. */
function officeIn(words: string[], text: string): OfficeHours | undefined {
  if (words.some((word) => TOWN_OFFICE.test(word)) && words.every((word) => TOWN_WORDS.test(word))) return /\b(permit|counter)\b/.test(text) ? 'permits' : 'town';
  return words.length > 0 && words.every((word) => LIBRARY_WORDS.test(word)) ? 'library' : undefined;
}
