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

### Pages that are guides

A guide is a page in the [shared look](look-and-feel.md#topic-page-a-guide): the answer in the sky, then the steps. Its
header has two more lines, and its text follows a few rules, so nobody writes HTML.

```markdown
---
title: Build a deck
summary: In Example, {{deck-permit}}.
answer:
  - "Yes, **a deck needs a permit** in Example."
tile: hammer # a poster in packages/design/art/tiles.svg
originals: [permit-page]
---

## Your steps, in order

1. ### Call before you draw

   *You*

   - Open {{desk-hours}}

   Say how high the deck is, and ask:

   > - Do I need a drawing?

   {{permit-phone}}

   > The town doesn't say how long it takes.

## Not inside the town?
```

| Write | To get |
|---|---|
| A numbered list where every item starts with a `###` title | The steps |
| The first line of a step in `*italics*` | Who does it |
| A list right after that line | The short facts |
| A quote, `>` | A dashed box: we don't know, or two pages disagree |
| A quoted list, `> -` | What to ask, in a speech bubble |
| A line with only links, phone numbers or emails | Buttons |
| A bulleted list where every item starts with a `###` title | [Rows](#rows), with a short answer beside each name |
| `[the list](source:permit-page)` | A link to that source, named in the receipt too |
| `[Trees](trees.md)` | A link to another of our pages. A wrong one fails |

- **Receipts write themselves,** from the facts and the `source:` links in each step, or under each `###` title.
- **A paragraph, bullet or answer line with a `date` fact goes away** the day after its last date. Give it a
  line of its own. A list or a dashed box goes away once everything in it has.
- **The last section starts with "Not inside",** for people whose home is somewhere else.

### Rows

For what only some people need, and for a page to look things up in. How they should read is in [Rows with a short
answer](look-and-feel.md#rows-with-a-short-answer).

```markdown
- ### Shed (Without wires or pipes)

  *Usually not if small*

  You don't need a permit if {{portable-shed}}.
```

| Write | To get |
|---|---|
| The `###` title, in six words or fewer | The name, and the row's address: `#shed` |
| Words in round brackets after it | The smaller second line |
| The line in `*italics*`, in four words or fewer | The short answer. A price is large, "Ask first" is dashed, "Your turn" is orange |
| Anything after that | What a tap opens, with its own receipt. Without it, the row can't be pressed |
| A link as the whole title | A row that leads to another page |
| A title in `**bold**` | The last line of a bill |

- **The build stops** when a short answer is missing or too long, or when a doubt has no phone number to ask.
  A dashed box in a step or in plain text needs a number beside it too. The build can't tell if it is the right office's.
- **`office: Permit desk`** on a phone fact names who answers, on its button.
- **A page to look things up in** has a `lookup` in its header: `asks`, the question over the short answers, and
  `tiles`, the poster for each `##` title. The first groups go on the left of a wide screen. The last one says what
  comes next.

| Kind | Holds |
|---|---|
| `rule`, `fee`, `hours`, `duration`, `place`, `number` | `text`, in our own words |
| `date` | `on`, and `until` for a range. Whole days only |
| `phone`, `email` | `phone` or `email` |

The code is in [`packages/content`](../../packages/content/src/schema.ts), and what turns a page into a guide is in
[`hub/src/guide`](../../hub/src/guide/render.ts). A site calls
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
- **Risk: a site could ignore the problems it is given.** Each site's page file in `hub/src/pages/` stops the build when
  there are any. Copy that from the Town's.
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
