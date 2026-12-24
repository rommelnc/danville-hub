# Architecture

**Status:** Draft — **Updated:** 2026-12-24

## Problem

We need to gather small facts from many public sources, keep them right for years and show them
fast on a phone, with one volunteer's time and close to no running cost.

## Goals and non-goals

- **Goals:** no server to look after; one broken source never breaks the site; every fact traceable
  to its source; a new source is one small change.
- **Non-goals:** accounts, live chat, real-time data. Nothing on the roadmap needs them.

## Design

```mermaid
flowchart LR
    S[Public sources<br/>feeds, pages] --> R[Readers<br/>one per source]
    H[Written by hand<br/>guides, school dates] --> C
    R --> C[Check<br/>shape, dates, duplicates]
    C --> D[(Data files)]
    C -->|a source fails| L[Keep last good data<br/>mark it stale, open an issue]
    D --> W[Static site + search]
    D --> F[Calendar feeds]
    D -.->|later| Q[Question box<br/>answers from guides only]
```

One repository holds every sub-project, each in its own folder: `research/`, `hub/`, `packages/` for the
shared design and data shapes, `sites/<name>/` and `jobs/`. A site's facts, words and readers live in its folder. Its pages are
built in `hub/src/pages/<its path>/`, because together they are one site with one menu, one search and one link check.
The cost: a page that breaks the build stops the next publish for everyone. The checks catch it before the merge, and
the site already online stays up.

A scheduled job runs the readers once a day, checks the results and rebuilds the site.

| Part | Choice |
|---|---|
| Site | [Astro](https://astro.build) with TypeScript, built to plain files |
| Search | Our own [rules for danger, dates and towns](look-and-feel.md#search) first, then [Pagefind](https://pagefind.app). Both run in the browser |
| Readers | TypeScript, one folder per source, each with a saved sample and a test |
| Data | JSON checked against a schema |
| Schedule and checks | GitHub Actions |
| Hosting | GitHub Pages to start |

**Clear pages and guides** are Markdown files. Each rule in one carries its source link, the section it comes
from and the date it was checked. One not checked in 90 days shows a
notice. The site also publishes each page as plain text and structured data, so a resident's own
assistant can use it. The exact shape is in [Pages, facts and sources](content.md).

Every other record has: `id`, `kind` (school date, event, place, service, alert), `title`, `where`,
`start` and `end` with a time zone, `source`, `sourceUrl`, `readAt`.

## Key decisions

- **D1. Static files, no database.** Cheapest to run and hardest to break. Hub 0.3 adds one
  small hosted function for questions. Suggestions from residents will need somewhere to go later.
- **D2. School dates are entered by hand and tested against the PDF.** They change a few times a
  year and must be exactly right.
- **D3. A failing source keeps its last good data, marked stale.** Wrong is worse than old, and
  old with a label is better than missing.
- **D4. Preferences stay on the device.** No accounts means no personal data to protect.
- **D5. Times are stored with `America/Los_Angeles`.** All-day dates stay dates, so nothing shifts
  a day.
- **D6. The question box answers from guides, with sources, or says it doesn't know.** It needs a
  spending limit and a test set before it opens to the public.
- **D7. Official pages are watched for changes,** within their robots rules and slowly. A change
  opens an issue for a person or agent to review; it never edits a page by itself.

## Risks and open questions

- **Risk:** public sites may block the job's machine. Tested before each source is used. Fallbacks, in order: ask the
  owner, enter by hand, link only.
- **Risk:** GitHub can pause schedules in a repository with no recent activity. The site shows when
  it last refreshed, so a pause is visible.
- **Question:** the public name and web address. The owner decides, before Hub 0.2 ships.
- **Question:** how we count visits without tracking people. Decide in Hub 0.1.

## Plan

See the [roadmap](../roadmap.md).
