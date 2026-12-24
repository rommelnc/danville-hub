import { z } from 'zod';

/** Lower-case words joined by dashes. A colon is kept free, to point at another site's facts later. */
export const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lower-case words joined by dashes');

const text = z
  .string({
    error: ({ input }) => (input === undefined ? 'missing' : 'should be text. Put it in quotes if it is only a number'),
  })
  .trim()
  .min(1, 'missing');
const noFactInside = (words: string) => !/[{}]/.test(words);

/** A public page or document that we read. */
export const source = z.strictObject({
  title: text,
  /** Who publishes it: "Town of Danville". */
  publisher: text,
  url: z.url({ protocol: /^https?$/, hostname: z.regexes.domain }),
  /** False for a directory, a news site or anyone else who isn't the body that sets the rule. */
  official: z.boolean(),
});

const everyFact = {
  /** The id of the source that says so. */
  source: id,
  /** Where in the source to look, for a long page or a PDF: "Section 4-2", "page 3". */
  section: text.optional(),
  /** The day someone last opened the source itself and saw this. A search result doesn't count. */
  checked: z.iso.date(),
  /** Anything the reader should know, without new facts: "Call first, the town's pages disagree." */
  note: text.refine(noFactInside, "can't point to another fact").optional(),
};

/** One thing that could be wrong or change. */
export const fact = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.enum(['rule', 'fee', 'hours', 'duration', 'place', 'number']),
    /** In our own words, ready to read inside a sentence. Can't point to another fact. */
    text: text.refine(noFactInside, "can't point to another fact: use both on the page"),
    ...everyFact,
  }),
  z
    .strictObject({
      kind: z.literal('date'),
      /** A whole day, never a moment, so it can't shift with the time zone. */
      on: z.iso.date(),
      /** The last day, for a range. */
      until: z.iso.date().optional(),
      ...everyFact,
    })
    .refine((date) => !date.until || date.until > date.on, { path: ['until'], error: 'must be after "on"' }),
  z.strictObject({
    kind: z.literal('phone'),
    /** A bare 911 reaches us as a number, so numbers are accepted here. */
    phone: z
      .union([z.string(), z.int()], 'missing, or not a phone number')
      .transform(String)
      .pipe(
        z.string().regex(
          /^((1-)?\d{3}-\d{3}-\d{4}( ext\. \d+)?|\d{3}|\d{6})$/,
          'write it as 925-555-0100, 1-800-555-0100, 925-555-0100 ext. 12, 911, or 233733 for texts',
        ),
      ),
    /** Who answers, for the button that calls them: "Permit desk". */
    office: text.optional(),
    ...everyFact,
  }),
  z.strictObject({ kind: z.literal('email'), email: z.email(), ...everyFact }),
]);

/** The top of a page's Markdown file. */
export const pageHeader = z.strictObject({
  title: text,
  /** The short answer, in one or two sentences. */
  summary: text,
  /** The answer in large type at the top: one to four short lines, with the words that matter in **bold**. */
  answer: z.array(text).min(1).max(4).optional(),
  /** The small poster for the subject, from packages/design/art/tiles.svg: "kitchen". */
  tile: id.optional(),
  /** For a page to look things up in, where the ## titles are groups of rows. */
  lookup: z
    .strictObject({
      /** The question that the short answers answer, in a word or two: "Permit?". */
      asks: text,
      /** The poster of each group, by its ## title. */
      tiles: z.record(text, id),
    })
    .optional(),
  /** The ids of the official pages this one explains. Every page links to them. */
  originals: z.array(id).min(1),
  /** Words that look like a fact but aren't, such as "K-12" or "Step 1". The reviewer checks each one. */
  notFacts: z.array(text.regex(/\p{L}/u, 'add the words around it, such as "Step 1"')).default([]),
});

export type Source = z.infer<typeof source>;
export type Fact = z.infer<typeof fact>;
export type PageHeader = z.infer<typeof pageHeader>;
