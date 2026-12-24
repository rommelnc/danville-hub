import { STALE_AFTER_DAYS, type Content } from '@danville-hub/content';
import type { Town } from '@danville-hub/design/astro/towns.ts';
import type { SchoolYear } from '@danville-hub/schools';
import { add, type Day } from '@danville-hub/schools/days.ts';
import type { Danger, School } from '@danville-hub/search';
import { parse } from 'yaml';
import { z } from 'zod';
import type { Services } from '../today/types.ts';
import { find, rowFor, townIds, uses, type Row } from '../who/list.ts';
import { offices, type Office } from '../who/offices.ts';
import { cardFacts, dangerCards, type Card } from './cards.ts';

/** An office, for every town it serves, with the words that find it. */
export interface Found extends Row, Pick<Office, 'names' | 'also' | 'helps' | 'rank' | 'area' | 'towns'> {}

/** Everything the search needs in the browser, so that nothing anyone types has to leave it. */
export interface SearchData {
  towns: Record<Town, string>;
  offices: Found[];
  cards: Record<Danger, Card>;
  services: Services;
  years: SchoolYear[];
  /** `id` is its page's address, under /school/. */
  schools: (School & { id: string })[];
  /** The official pages behind the dates, by their name in sources.yaml. */
  pages: Record<string, { publisher: string; url: string }>;
  /** The first day some of this counts as old, and the day it was checked. */
  checked: Day;
  oldFrom: Day;
}

const KINDS = { elementary: 'Elementary School', middle: 'Middle School', high: 'High School', 'independent-study': 'Independent Study' };

/** Only what the search needs. The Schools team checks the rest of that file. */
const schoolsIn = z.record(z.string(), z.object({ name: z.string().min(1), level: z.enum(['elementary', 'middle', 'high', 'independent-study']) }));

interface From {
  content: Content;
  services: Services;
  years: SchoolYear[];
  /** The text of the Schools team's schools.yaml. */
  schoolList: string;
  towns: Record<Town, { name: string }>;
  today: Day;
}

export function searchData({ content, services, years, schoolList, towns, today }: From): SearchData {
  const { offices: town, cityClosings, libraries, libraryClosings, garbage } = services;
  const read = [town, town.closings, cityClosings, ...Object.values(libraries), libraryClosings, ...Object.values(garbage)];
  const facts = [...offices.flatMap(uses), ...cardFacts].map((name) => find(content.facts, name));
  const checked = [...facts, ...read, ...years.map(({ source }) => source)].map((item) => item.checked).sort()[0]!;
  return {
    towns: Object.fromEntries(townIds.map((id) => [id, towns[id].name])) as Record<Town, string>,
    offices: offices.map((office) => {
      const { names, also, helps, rank, area, towns } = office;
      return { ...rowFor(office, content, today, services), names, also, helps, rank, area, towns };
    }),
    cards: dangerCards(content),
    services,
    years,
    // "Alamo Elementary" is an Elementary School called Alamo.
    schools: Object.entries(schoolsIn.parse(parse(schoolList))).map(([id, { name, level }]) => ({ id, name: name.replace(/ (Elementary|Middle|High|Independent Study)$/, ''), kind: KINDS[level] })),
    pages: Object.fromEntries(
      read.map(({ source }) => {
        const { publisher, url } = find(content.sources, source);
        return [source, { publisher, url }];
      }),
    ),
    checked,
    oldFrom: add(checked, STALE_AFTER_DAYS + 1),
  };
}
