import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factText, loadContent, type Fact, type Source } from '@danville-hub/content';
import { parse } from 'yaml';
import { z } from 'zod';
import { brief } from './one-school.ts';
import { DISTRICT } from './schools.ts';

const words = z.string().trim().min(1);
const everyPlace = { need: words, where: words.optional(), say: words.optional(), tip: words.optional() };

const place = z.union([
  z.strictObject({ ...everyPlace, page: z.templateLiteral(['/', z.string(), '/']) }),
  z.strictObject({ ...everyPlace, url: z.url({ protocol: /^https$/ }), act: words, source: words }),
  z.strictObject({ ...everyPlace, where: words, tile: words, phone: words, doubt: words.optional() }),
]);
const group = z.strictObject({ id: words, title: words, link: words, places: z.array(place).min(1) });

/** One need, and where it leads: a page of ours or someone else's site. */
export interface Place {
  need: string;
  /** What it is, and the one thing to know first. */
  about: string;
  page?: `/${string}/`;
  url?: string;
  /** What the button says. */
  act: string;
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
  /** A shorter title, for the links at the top. */
  link: string;
  places: Place[];
  /** After the places. */
  calls: Call[];
}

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

  const groups = z
    .array(group)
    .parse(parse(readFileSync(join(folder, 'find.yaml'), 'utf8')))
    .map(({ places, ...rest }) => ({
      ...rest,
      calls: places.flatMap((row) => ('phone' in row ? [call(row)] : [])),
      places: places.flatMap((row): Place[] => {
        if ('phone' in row) return [];
        const about = [row.where, row.say && say(row.say), row.tip]
          .filter((part) => typeof part === 'string')
          .map((part) => part.replace(/\.$/, ''))
          .join('. ')
          .replace(/^.*\. .*$/, '$&.');
        if ('page' in row) return [{ need: row.need, about, page: row.page, act: 'Open' }];
        source(row.source);
        return [{ need: row.need, about, url: row.url, act: row.act }];
      }),
    }));
  return { groups, sources: [...used].map((name) => sources.get(name)!), checked: checks.sort()[0]! };
}
