import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadContent, type Fact, type Source } from '@danville-hub/content';
import { parse } from 'yaml';
import { z } from 'zod';

const words = z.string().trim().min(1);
const webPage = z.url({ protocol: /^https$/ });

const school = z.strictObject({
  name: words,
  level: z.enum(['elementary', 'middle', 'high', 'independent-study']),
  /** Where it is. Families from other towns go there too. */
  town: z.enum(['Alamo', 'Danville', 'San Ramon']),
  /** The district's file with its bell times. We link to it and have not read inside. */
  bells: webPage,
  calendar: webPage,
  /** What its pages don't say, or what we left out, about reporting an absence. */
  gap: words.optional(),
});

export interface School extends z.infer<typeof school> {
  id: string;
  /** What its own pages say, by short name: "office-phone", "absence-say", "bell-wednesday". */
  facts: Map<string, Fact>;
}

type Listed = Omit<School, 'facts'>;

/** Gives each school its facts. Throws if one belongs to no school, or cites another school's page. */
export function giveFacts(list: readonly Listed[], facts: ReadonlyMap<string, Fact>): School[] {
  const schools = list.map((listed): School => ({ ...listed, facts: new Map() }));
  for (const [name, fact] of facts) {
    const owner = schools.find(({ id }) => name.startsWith(`${id}-`));
    if (!owner) throw new Error(`facts.yaml: ${name} doesn't start with the name of a school in schools.yaml`);
    if (!fact.source.startsWith(`${owner.id}-`)) throw new Error(`facts.yaml: ${name} has another school's source`);
    owner.facts.set(name.slice(owner.id.length + 1), fact);
  }
  return schools;
}

/** Every school with its facts, in the district's order. Throws if anything in the files can't be right. */
export function loadSchools(): { schools: School[]; sources: Map<string, Source> } {
  const { facts, sources, problems } = loadContent(fileURLToPath(new URL('../content', import.meta.url)));
  if (problems.length > 0) throw new Error(`sites/schools/content:\n${problems.join('\n')}`);
  const list = z.record(z.string(), school).parse(parse(readFileSync(new URL('../schools.yaml', import.meta.url), 'utf8')));
  return { schools: giveFacts(Object.entries(list).map(([id, details]) => ({ id, ...details })), facts), sources };
}
