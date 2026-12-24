import { z } from 'zod';

/** Lower-case words joined by dashes. A colon is kept free, to point at another site's facts later. */
export const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lower-case words joined by dashes');

const text = z.string().trim().min(1);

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
  /** Anything the reader should know, such as two official pages that disagree. */
  note: text.optional(),
};

/** One thing that could be wrong or change. */
export const fact = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.enum(['rule', 'fee', 'hours', 'duration', 'place', 'number']),
    /** In our own words, ready to read inside a sentence. */
    text,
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
    phone: z.string().regex(/^(\d{3}-\d{3}-\d{4}|\d{3})$/, 'write it as 925-555-0100, or 911'),
    ...everyFact,
  }),
  z.strictObject({ kind: z.literal('email'), email: z.email(), ...everyFact }),
]);

/** The top of a page's Markdown file. */
export const pageHeader = z.strictObject({
  title: text,
  /** The short answer, in one or two sentences. */
  summary: text,
  /** The ids of the official pages this one explains. Every page links to them. */
  originals: z.array(id).min(1),
  /** Words that look like a fact but aren't, such as "K-12". The reviewer checks each one. */
  notFacts: z.array(text).default([]),
});

export type Source = z.infer<typeof source>;
export type Fact = z.infer<typeof fact>;
export type PageHeader = z.infer<typeof pageHeader>;
