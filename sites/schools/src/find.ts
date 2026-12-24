import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factText, loadContent, type Fact, type Source } from '@danville-hub/content';
import { parse } from 'yaml';
import { z } from 'zod';
import { brief } from './one-school.ts';
import { DISTRICT } from './schools.ts';

const words = z.string().trim().min(1);
const day = z.iso.date();
/** Words that hold for a while. "until" is their last day, "from" their first. */
const dates = { from: day.optional(), until: day.optional() };
const written = z.union([words, z.strictObject({ text: words, ...dates }), z.strictObject({ say: words, ...dates })]);
const some = z.union([written, z.array(written).min(1)]);
const everyPlace = { need: words, where: z.union([words, z.array(written).min(1)]).optional(), say: words.optional(), tip: words.optional() };
const link = { ...everyPlace, short: some.optional(), url: z.url({ protocol: /^https$/ }), source: words };

const place = z.union([
  z.strictObject({ ...everyPlace, page: z.templateLiteral(['/', z.string(), '/']) }),
  z.strictObject(link),
  z.strictObject({ ...link, short: some, more: z.array(z.union([words, z.strictObject({ say: words, ...dates })])).min(1), act: words, danger: z.literal(true).optional() }),
  z.strictObject({ ...everyPlace, where: words, tile: words, phone: words, doubt: words.optional() }),
]);
const group = z.strictObject({ id: words, title: words, tile: words, places: z.array(place).min(1) });

/** Words on the page, and the days they are true. */
export interface Words {
  text: string;
  /** The first day. */
  from?: string;
  /** The last day. */
  until?: string;
}

/** One need, and where it leads: a page of ours or someone else's site. */
export interface Place {
  need: string;
  /** The short answer beside the name. */
  short: Words[];
  /** What it is, or the one thing to know first. */
  about: Words[];
  /** What opens in place. Empty for a row that leads straight to its page. */
  more: Words[];
  page?: `/${string}/`;
  url?: string;
  /** What the button inside says. */
  act?: string;
  /** Someone could be in danger: "Call 911" goes beside the button. */
  danger: boolean;
}

/** One need, and the office to call. */
export interface Call {
  need: string;
  office: string;
  /** The official page with the number. */
  page: Source;
  phone: string;
  hours: string;
  about?: string;
  /** Why the number could be wrong. */
  doubt?: string;
  tile: string;
}

export interface PlaceGroup {
  id: string;
  title: string;
  tile: string;
  places: Place[];
  /** After the places. */
  calls: Call[];
}

/** Is it still true on this day, or will it be later? */
export const notPast =
  (today: string) =>
  ({ until }: Words): boolean =>
    !until || until >= today;

/** Is it true on this day? */
export const holdsOn =
  (today: string) =>
  (words: Words): boolean =>
    notPast(today)(words) && !(words.from && words.from > today);

/** Everything on the "Where to find things" page. Throws if a row names a fact or a source we don't have. */
export function loadPlaces(folder = fileURLToPath(new URL('..', import.meta.url))): { groups: PlaceGroup[]; sources: Source[]; checked: string } {
  const { facts, sources, problems } = loadContent(join(folder, 'content'));
  if (problems.length > 0) throw new Error(`sites/schools/content:\n${problems.join('\n')}`);
  const used = new Set<string>();
  const checks: string[] = [];

  const source = (name: string) => {
    if (!sources.has(DISTRICT + name)) throw new Error(`find.yaml: no source is called "${DISTRICT}${name}"`);
    used.add(DISTRICT + name);
  };
  const call = (row: Extract<z.infer<typeof place>, { phone: string }>): Call => ({
    need: row.need,
    office: row.where,
    page: sources.get(facts.get(`${DISTRICT}${row.phone}-phone`)?.source ?? '')!,
    phone: say(`${row.phone}-phone`),
    hours: brief(say(`${row.phone}-hours`)),
    about: row.say && say(row.say),
    doubt: row.doubt && say(row.doubt),
    tile: row.tile,
  });
  const say = (name: string) => {
    const fact: Fact | undefined = facts.get(DISTRICT + name);
    if (!fact) throw new Error(`find.yaml: no fact is called "${DISTRICT}${name}"`);
    used.add(fact.source);
    checks.push(fact.checked);
    return factText(fact);
  };

  const one = (part: z.infer<typeof written>): Words => {
    if (typeof part === 'string') return { text: part };
    const { from, until } = part;
    return { text: 'say' in part ? say(part.say) : part.text, from, until };
  };
  const all = (parts: z.infer<typeof some> | undefined): Words[] => (parts === undefined ? [] : [parts].flat().map(one));

  const groups = z
    .array(group)
    .parse(parse(readFileSync(join(folder, 'find.yaml'), 'utf8')))
    .map(({ places, ...rest }) => ({
      ...rest,
      calls: places.flatMap((row) => ('phone' in row ? [call(row)] : [])),
      places: places.flatMap((row): Place[] => {
        if ('phone' in row) return [];
        const { need } = row;
        // One line under the name, unless its words change with the date.
        const line = [row.where, row.say && say(row.say), row.tip].filter((part) => typeof part === 'string');
        const about = Array.isArray(row.where) ? all(row.where) : line.length > 0 ? [{ text: sentences(line) }] : [];
        if ('page' in row) return [{ need, short: [], about, more: [], page: row.page, danger: false }];
        source(row.source);
        const more = 'more' in row ? row.more.map((part) => one(typeof part === 'string' ? { say: part } : part)) : [];
        return [{ need, short: all(row.short), about, more, url: row.url, act: 'act' in row ? row.act : undefined, danger: 'danger' in row && row.danger === true }];
      }),
    }));
  return { groups, sources: [...used].map((name) => sources.get(name)!), checked: checks.sort()[0]! };
}

/** Joins short pieces into sentences. One piece alone goes without its period. */
function sentences(parts: string[]): string {
  const bare = parts.map((part) => part.replace(/\.$/, ''));
  const joined = bare.join('. ');
  return joined.includes('. ') ? `${joined}.` : joined;
}
