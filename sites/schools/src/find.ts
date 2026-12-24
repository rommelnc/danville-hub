import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factText, loadContent, type Fact, type Source } from '@danville-hub/content';
import { parse } from 'yaml';
import { z } from 'zod';
import { brief } from './one-school.ts';
import { DISTRICT } from './schools.ts';

const words = z.string().trim().min(1);
const everyPlace = { need: words, where: words.optional(), say: words.optional() };

const place = z.union([
  z.strictObject({ ...everyPlace, page: z.templateLiteral(['/', z.string(), '/']) }),
  z.strictObject({ ...everyPlace, url: z.url({ protocol: /^https$/ }), act: words, source: words }),
  z.strictObject({ ...everyPlace, phone: words }),
]);
const group = z.strictObject({ id: words, title: words, link: words, places: z.array(place).min(1) });

/** One need, and where it leads: a page of ours, someone else's site, or a phone number. */
export interface Place {
  need: string;
  /** What it is, and the one thing to know first. */
  about: string;
  page?: `/${string}/`;
  url?: string;
  phone?: string;
  /** What the button says. */
  act: string;
}

export interface PlaceGroup {
  id: string;
  title: string;
  /** A shorter title, for the links at the top. */
  link: string;
  places: Place[];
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
      places: places.map((row): Place => {
        const about = [row.where, row.say && say(row.say), 'phone' in row && brief(say(`${row.phone}-hours`))]
          .filter((part) => typeof part === 'string')
          .map((part) => part.replace(/\.$/, ''))
          .join('. ')
          .replace(/^.*\. .*$/, '$&.');
        if ('page' in row) return { need: row.need, about, page: row.page, act: 'Open' };
        if ('phone' in row) return { need: row.need, about, phone: say(`${row.phone}-phone`), act: 'Call' };
        source(row.source);
        return { need: row.need, about, url: row.url, act: row.act };
      }),
    }));
  return { groups, sources: [...used].map((name) => sources.get(name)!), checked: checks.sort()[0]! };
}
