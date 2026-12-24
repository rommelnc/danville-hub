import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { daysBetween, type Day } from '@danville-hub/schools/days.ts';
import { WEEKDAYS, type Services } from './types.ts';

const day = z.iso.date();
const hour = z.number().min(0).max(24);
const read = { source: z.string().min(1), checked: day };
const range = z
  .strictObject({ from: day, through: day.optional() })
  .transform(({ from, through }) => ({ from, through: through ?? from }))
  .refine(({ from, through }) => from <= through, 'ends before it starts');
const hours = z
  .partialRecord(z.enum(WEEKDAYS), z.tuple([hour, hour]).refine(([opens, closes]) => opens < closes, 'closes before it opens'))
  .refine((week) => Object.keys(week).length > 0, 'never opens');

const closings = z
  .strictObject({
    covers: range,
    closed: z.array(range),
    early: z.array(z.strictObject({ on: day, closes: hour })).default([]),
    ...read,
  })
  .superRefine(({ covers, closed, early }, problem) => {
    const say = (message: string) => problem.addIssue({ code: 'custom', message });
    closed.forEach(({ from, through }, i) => {
      if (from < covers.from || through > covers.through) say(`${from} is outside the days the list covers`);
      const before = closed[i - 1];
      if (before && from <= before.through) say(`${from} is out of order, or listed twice`);
    });
    for (const { on } of early) if (closed.some(({ from, through }) => from <= on && on <= through)) say(`${on} is both closed and open`);
  });

const hauler = z
  .strictObject({ name: z.string().min(1), moved: z.array(day), unsure: z.array(day), through: day, trees: range, ...read })
  .refine(({ moved, unsure }) => !moved.some((d) => unsure.includes(d)), 'a day is both moved and unsure')
  .refine(({ trees }) => daysBetween(trees.from, trees.through) === 4, 'tree week is Monday to Friday');

const branch = z.strictObject({ name: z.string().min(1), hours, ...read });
const services = z
  .strictObject({
    offices: z.strictObject({ name: z.string().min(1), hours, ...read, closings }),
    'city-closings': closings,
    libraries: z.strictObject({ danville: branch, 'san-ramon': branch }),
    'library-closings': closings,
    garbage: z.strictObject({ republic: hauler, aci: hauler }),
  })
  .transform(({ 'city-closings': cityClosings, 'library-closings': libraryClosings, ...rest }): Services => ({ ...rest, cityClosings, libraryClosings }));

/** Reads services.yaml, and throws if anything in it can't be right. */
export function readServices(yaml: string, sources: ReadonlyMap<string, unknown>, today: Day): Services {
  const found = services.parse(parse(yaml));
  const { offices, cityClosings, libraries, libraryClosings, garbage } = found;
  for (const { source, checked } of [offices, offices.closings, cityClosings, ...Object.values(libraries), libraryClosings, ...Object.values(garbage)]) {
    if (!sources.has(source)) throw new Error(`services.yaml: no source is called "${source}"`);
    if (checked > today) throw new Error(`services.yaml: ${source}: checked is in the future`);
  }
  return found;
}

export const loadServices = (content: string, sources: ReadonlyMap<string, unknown>, today: Day) =>
  readServices(readFileSync(join(content, 'services.yaml'), 'utf8'), sources, today);
