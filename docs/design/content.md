# Pages, facts and sources

**Status:** In review — **Issue:** [#7](https://github.com/rommelnc/danville-hub/issues/7) — **Updated:** 2026-12-23

## Problem

A wrong fee or date is the worst thing we can publish. Every rule, date and phone number needs a
source and a check date, and a page without them must not get through by accident.

## Goals and non-goals

- **Goals:** a fact without a source fails the checks; a fact used on five pages is corrected once; a
  person who doesn't code can write a page.
- **Non-goals:** school calendars, events and places. They are lists, not pages, and get their own
  design when the Schools team needs them. How a fact looks on the page is for the
  [shared design](https://github.com/rommelnc/danville-hub/issues/9).

## Design

Each site has one content folder, such as `sites/town/content/`:

```mermaid
flowchart LR
    S[sources.yaml<br/>pages we read] --> F[facts.yaml<br/>what they say, and when we checked]
    F --> P[pages/*.md<br/>our words, pointing to facts]
    P --> C{npm run check:content}
    C -->|a number with no source| X[Fails, with file and line]
    C -->|all good| W[Site]
```

A made-up example. The rule and the numbers are not real.

```yaml
# sources.yaml
permit-page:
  title: Permits
  publisher: Town of Example
  url: https://town.example.org/permits
  official: true # false for a directory or a news site
```

```yaml
# facts.yaml
deck-permit:
  kind: rule
  text: a deck higher than 40 inches needs a permit
  source: permit-page
  section: Decks # optional: where to look
  checked: 2026-12-01 # the day someone opened the source itself
  note: Call first. The town may change this soon. # optional, with no new facts
permit-phone:
  kind: phone
  phone: 925-555-0100
  source: permit-page
  checked: 2026-12-01
```

```markdown
---
title: Build a deck
summary: In Example, {{deck-permit}}.
originals: [permit-page]
---

Questions? Call {{permit-phone}}.
```

| Kind | Holds |
|---|---|
| `rule`, `fee`, `hours`, `duration`, `place`, `number` | `text`, in our own words |
| `date` | `on`, and `until` for a range. Whole days only |
| `phone`, `email` | `phone` or `email` |

The code is in [`packages/content`](../../packages/content/src/schema.ts). A site calls
`loadContent(folder)` and gets its pages, with every fact and source.

Opening hours, closings and garbage weeks that code has to work with are in
[`hub/content/services.yaml`](../../hub/content/services.yaml), each with its source and check date too.

**So people can find your page,** add it to `guidesAt` in
[`hub/src/search/catalog.ts`](../../hub/src/search/catalog.ts), with the everyday words people type for it.

## Key decisions

- **D1. Facts live outside the page.** The check can then prove each has a source, one correction
  reaches every page, and the source steward has one list to go through.
- **D2. Numbers, weekdays, months, amounts, phone numbers and emails typed into a page fail.** That is what
  catches the fact someone forgot to list. For words like "K-12" or "Step 1", the page lists them under
  `notFacts`, where the reviewer sees them.
- **D3. `checked` means someone opened the source.** A search result or a saved copy doesn't count.
- **D4. Old facts don't fail the checks.** After 90 days the page says so. Failing would block every other
  change on the day a fact turned 91 days old.
- **D5. No HTML in pages.** It could hide text from the check, and it ties words to a design.
- **D6. When two official pages disagree, that is two facts,** each with its own source. The page says so:
  "one page says {{hours-faq}}, another says {{hours-center}}".
- **D7. Unknown fields fail,** so a typo such as `secton` is caught.

## Risks and open questions

- **Risk: some facts get past the check.** A rule in plain words ("You need a permit for a fence"), "free",
  "takes a week", "from eight to five", a count such as "fifty homes", or a
  sentence that starts with the month of May. The reviewer and the content editor look for these.
- **Risk: only Markdown pages are checked.** A fact typed into the site's own code, such as the front page, is not.
- **Risk: a site could ignore the problems it is given.** Checks on each pull request catch them today. The first
  site to use this must also stop its build when there are any.
- **Risk: a source is listed but doesn't say what we claim.** Only a person or agent opening it can tell. That is the
  source steward's weekly job.
- **Question:** a rule that rests on two sources, such as an ordinance and the code. For now, cite the one that sets the rule.
- **Question:** how a page in one site uses another site's fact, such as the school fee in the renovation guide.
  Decide when Jobs starts. Names can't contain a colon, so `town:deck-permit` stays free for it.

## Plan

| Phase | Builds | Done when |
|---|---|---|
| This change | The shape, the check and tests | A page with a fact that has no source fails the checks |
| Shared design (#9) | How facts, sources and "checked on" look | A page can be read on the site |
| First Town pages | Real facts | The content editor can add a page without help |
