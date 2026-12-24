# Look and feel

**Status:** In review. The owner picks between this look and [two others](#key-decisions). — **Issue:**
[#9](https://github.com/rommelnc/danville-hub/issues/9) — **Updated:** 2026-12-24

## Problem

People open a public website to settle one thing: is there school on Friday, do I need a permit, who fixes
this light. The official pages answer by department, in PDFs and legal words. Several teams are about to
rebuild those pages. Without one shared look, each would draw its own, and readers would have to learn every
site again.

## Goals and non-goals

**Goals**

- On a phone, the first screen of every page holds the answer, before any tap or scroll.
- It feels like this valley, and nobody takes it for an official site.
- Every answer shows who says so and when we checked. What we don't know looks different from what we know.
- A site team makes a finished page from these blocks with no new design work.
- It works on a screen 320 pixels wide, with text at 200%, by keyboard, by ear, in the dark and in high
  contrast.
- The shared styles, fonts and drawings weigh less than 150 KB together.

**Non-goals:** the public name and a logo ([#8](https://github.com/rommelnc/danville-hub/issues/8);
"Danville Hub" stands in for it), what the question box answers (Hub 0.3; its page is drawn here), events
(Hub 0.4), and finished code. The site teams build these pages in Astro.

## Design

The top of every page is the sky, and the answer is written in it, large. Below it stands Mount Diablo as
you really see it from your town, worked out from public elevation maps. The hills are green after the rains
and gold in summer. The sky follows the sun. Below the hills, the page is plain paper.

![Six phone screens: the front page in the evening and at night, a guide, the phone list, and two searches](look-and-feel/screens.webp)

*The front page in the evening and at night, a guide, the phone list at dusk, a date typed into the search,
and a danger typed into the search.*

**Try it.** Run `python3 -m http.server 8123 -d packages/design` and open <http://localhost:8123>. The gray
bar at the top changes the day and the light; it isn't part of the design. The preview is the reference for
anything this page leaves out. Its facts are samples, read on December 23, 2026. Take yours from the
official sources, never from the preview.

**The parts:** [`packages/design/`](../../packages/design/README.md) holds the colors and sizes
(`tokens.css`), the blocks (`design.css`), the fonts, the drawings and the preview. Site teams use the first
two as they are.

### Who comes, and what they read first

| Who | Comes to | Lands on | Reads first |
|---|---|---|---|
| A parent at 7 a.m. | Know if there's school | Front page | "No school until Tuesday, January 5." |
| A parent with a sick child | Report it | One school | "Kid sick? Call or write by 9:30." and the number |
| Someone planning a kitchen | Learn what it takes | Guide | "Yes, a kitchen remodel needs a permit in Danville." |
| Someone with a broken streetlight | Reach the right office | Who to call | The office and its number |
| Someone who smells gas | Get help | Search | "Smell gas? Leave now." |

### Rules for every page

1. **Answer first.** One to four short lines in the sky. Everything else is below.
2. **The bold words are true on their own.** People skim. "**No school** until **January 5**" tells them the
   opposite of what it says, so "until", "back" and "closed" are always bold too: "**No school until January
   5**".
3. **Sources stay with the answer:** which page says so, linked, and the day we checked it.
4. **Dashed means not sure.** When we don't know, or two official pages disagree, we say so in a dashed box.
5. **"Unofficial" is under the name on every page.** No official seal, logo, flag, photo or colors.
6. **Every answer has its own address,** with the town in it. A shared link shows the next person the same
   thing.
7. **Back works.** It closes a sheet, or returns to the same spot on the page before.
8. **What people pick stays on their device.** Town, garbage day, finished steps. "Forget all of it" is on
   the About page.
9. **A picture always has words beside it,** and never replaces them.

### Front page

![The front page on a phone, cut into three columns, with its parts numbered](look-and-feel/front.webp)

1. **Name, "Unofficial" and the town.** The button changes the town. On a wide screen the main links and the
   search are here too.
2. **The date and the big sentence.** One line for each service that is different today, with its poster.
   The whole line is a link to the page that says more. [How to write the lines](#the-big-sentence).
3. **Sources,** folded: "4 official sources, checked Dec 23". Then "This is for Danville. Live somewhere
   else?" until they pick a town.
4. **The view.** Mount Diablo is named. The sun and moon are drawn only when they are really in that part of
   the sky, and never behind words.
5. **What do you need to do?** The five things people come for, as posters. The same poster marks the same
   subject everywhere.
6. **The next two weeks.** One row for each service. The words say everything; the bar shows the same thing.
   Someone who tells us their garbage day sees their own days marked.
7. **After that.** The next three dates worth knowing.
8. **Who serves one home.** The house, what runs to it, and who runs it, with phone numbers.
9. **Footer.** Who makes the site, how to report a mistake, how the view was drawn, and every page.

On phones, **Search or ask** and **Menu** stay at the bottom. They step aside while you read down and return
when you scroll up.

### Topic page (a guide)

![The kitchen permit guide on a phone, cut into four columns, with its parts numbered](look-and-feel/topic.webp)

It answers the seven questions in [the use cases](../use-cases.md#what-every-guide-answers), in this order:

1. **Back link and the poster** of the subject.
2. **Can I, and do I need a permit?** The big sentence, with the price, the time, and anything different
   this week.
3. **Is this for my address?** A question until they answer it, then one quiet line. Someone in another town
   sees who to ask there instead.
4. **Sources** for the whole page.
5. **What are you changing?** For guides that depend on the project. Ticks change the drawing, the sentence
   and the steps. A guide without choices skips parts 5 to 7.
6. **How much, how long, how many offices.** While you tick, a bar at the bottom of the screen repeats
   these.
7. **How the waits add up.** Solid is the least an office says, dashed is the most.
8. **The steps, in order.** Number, title, who does it, the two or three facts you need, what to do, the
   button, the source. Tapping the number marks the step as done. "Do this first" is on the first one only.
   A dotted line leads out of a step that may not apply.
9. **What to ask on the phone,** in a speech bubble, in words you can read aloud, with a button to copy
   them.
10. **Not sure,** dashed, exactly where the doubt is.
11. **Source and check date** under every step.

### List page

![Who to call on a phone, cut into three columns, with its parts numbered](look-and-feel/list.webp)

1. **What the list is,** in one line, with shorter hills so that the list starts sooner.
2. **The emergency number,** on this list only.
3. **Search,** with three examples from the list.
4. **Links to the groups,** when there are more than eight rows.
5. **Rows.** The poster, what you need in your own words, then the office, linked to the page the number
   came from. The number is the biggest thing in the row. On a wide screen the rows stand in two columns.
6. **Closed until…** when an office is shut for longer than a night.
7. **What we're not sure of,** with the dashed icon.
8. **One receipt for the list,** and a way to tell us what's missing.

### Pages made from the same parts

| Page | What changes |
|---|---|
| **One place** (a school, a library, an office) | The big sentence is the one thing people come for. Then one large button for what works right now: email while the office is closed, the phone while it's open. Then a shaded box, "Have this ready", and where everything else is. [Picture](look-and-feel/one.webp) |
| **A calendar** (the school year) | The sentence answers for the day you pick. Arrows, a date box and the year below all change it. The day picked is orange, today has a ring |
| **An answer** (`/ask/…`) | The question is small, the answer is the big sentence. Below: one paragraph, what we're not sure of, one button, "Where this comes from", then other questions |
| **About** | Who makes it, where answers come from, what it isn't, and what this device remembers |

## Blocks

Class names are in [`design.css`](../../packages/design/design.css). The
[README](../../packages/design/README.md) has the markup.

| Block | Class | Use it for | Needs |
|---|---|---|---|
| Sky and hills | `scene home`, `scene low`, `scene low short` | The top of every page. Tall on the front page, low elsewhere, short above a list | The town |
| Big sentence | `say` | The answer. One line, one sentence. The first line is the page's only `h1` | Facts with dates |
| Sources | `sources` | Under the big sentence, folded | Source name, address, day checked |
| Receipt | `receipt` | Under a step, a row of facts or an answer | The same |
| Not sure | `unknown`, `fact unsure`, `maybe` | A gap, or two sources that disagree | What we don't know, and who would |
| Posters | `posters` | Up to five ways into the site | A tile, the words people use for the job |
| Two weeks | `weeks` | What is different, day by day | Closings and moved days |
| Steps | `route` | Anything done in order | For each: title, who, facts, what to do, source |
| Facts | `facts`, `fact` | Hours, limits and formats, two or three to a step | Short facts |
| What to ask | `speech` | Questions to read aloud on the phone | Questions |
| Who to call | `calls` | Offices and numbers | Need, office, number, source, closings, doubts |
| Call to action | `big`, `btn`, `btn quiet` | `big` once at the top of a page. One `btn` in each step; the second choice is `quiet` | A verb |
| Open now | `state`, `state shut` | Whether an office is open. A green dot, or an empty ring | Its hours |
| Project | `print`, `ticks`, `verdict`, `lanes` | Choices that change the answer, on blueprint | The rules behind the choices |
| Days | `d off`, `d half`, `d test` | A calendar. Always with its key | Dates |
| Notice | `notice` | A question we need answered before the page is right for you | — |
| Sheet | `sheet`, `places` | Search, menu, towns and reports, over the page | — |

## Words

The content editor owns the words. These are the patterns and the lines every site shares.

### The big sentence

- One line for each service that is different: school, town offices, libraries, garbage. What you do tonight
  goes first.
- Say what happens, then when: "Libraries are closed today and tomorrow."
- "Today", "tomorrow" or the weekday within a week. After that, the weekday and the date.
- After 3 p.m., school lines talk about the next day.
- When fewer than two things are different, add the useful basics: "Danville Library opens at 10."
- Never guess. A day we have no date for gets no line, or a line that says we don't know.

[`today.test.ts`](../../packages/design/test/today.test.ts) holds the exact lines for the days that are easy
to get wrong.

### The same words everywhere

| Where | Words |
|---|---|
| Under the name | Unofficial, by neighbors. *On a phone:* Unofficial |
| Sources | 4 official sources, checked Dec 23 |
| Receipt | Danville Permit Center. Checked Dec 23 |
| First versions of a page | This page is new. Something wrong or missing? Tell us. |
| Who makes it | Made by neighbors, not by the town |
| About the AI | AI reads the official pages and puts them in plain words. It can be wrong, so every answer links to its page. Open it before you count on it. |
| Search box | Search or ask. *Inside it:* Try "trash" or "jan 15" |
| Town | Where's home? *Then a list, with a note under each:* Inside the town limits · The whole city · Run by the county. *Below it:* "Near Danville" is for homes with a Danville address outside the town limits. The county handles their permits. |
| Closed office | Closed until Monday, January 4 |
| Report | Report a mistake. *Then:* What's wrong here? · Tell us in your own words · Your email, if you'd like an answer · Please leave out names and anything private. · Send |
| Forget | Forget all of it |

Buttons start with a verb and say what happens: "Open the town's checklist", not "More". Phone buttons show
the number. Write 7:30, 5, noon, and "p.m." only when it could be misread. Write $797, 2 to 5 weeks, TK–8.
In running text, no abbreviations people wouldn't say aloud. "Your kid", not "your student". No exclamation
marks.

## Empty, loading, old and broken

| When | What people see |
|---|---|
| Nothing is different today | "School today, as usual. The next day off is Monday, February 15." On a weekend, "An ordinary Sunday." Then the basics |
| Nothing matches the search | "We don't have that yet. We won't guess. Tell us what you were looking for, and we'll try to add it." Then who to call |
| Something close matches | "We don't have exactly that. This is the closest:" |
| A letter is off | "Did you mean garbage?" and its results |
| A page isn't written for this town | Who to ask there, their number and hours, and "Read the Danville guide anyway" |
| A fact hasn't been checked in 90 days | Dashed box under the answer: "We last checked this on October 2, so it may have changed. Open the official page before you count on it." |
| A source couldn't be read | The last good answer, its real check date, and the same dashed box |
| A date is past | The line or question goes away by itself. Every dated fact has an end |
| The page is loading | Words first. The hills draw themselves when they arrive, and their space is already there |
| Search is loading | The box can be typed in at once. After half a second: "Looking…" |
| The question box can't answer (Hub 0.3) | "We couldn't get an answer just now. These pages may help:" and the search results |
| A report is sent | "Thank you. A neighbor reads every one." |
| A report can't be sent | "That didn't go through. Your words are still here. Try again in a minute." |
| No scripts | Every page still reads right for the whole day. The search button leads to a page with every guide and number |
| Wrong address | "That page isn't here." Then the search and the front page |

**What day is it?** The site is built every night, so each page already holds the day's lines when it
arrives. A small script then adds the hour ("open until 5") and what the device remembers, and works the day
out again when an old tab comes back to the front. The date is always on the page, so an old copy shows its
age. Each town has its own pages (`/danville/…`, `/san-ramon/…`), so nothing changes in front of the reader.

## Search

One box for a word, a date, a place or a whole question. The rules, in order:

1. **Danger first.** Gas, smoke, fallen power lines, carbon monoxide, someone hurt: what to do now, and the
   number, before any result. Someone who may hurt themselves sees 988 and nothing else.
2. **An answer only when every word that matters fits.** Otherwise "the closest", or an honest no.
3. **A date gets the school answer,** then everything else different that day.
4. **A place name switches the town** for that search, and offers to switch the site.
5. **Enter opens a page only when one result is clearly right.** Otherwise it puts the keyboard away and
   shows the list.
6. **Everyday words count:** trash, basura, "christmas tree", "my kid is sick", "3/18".

[`phrases.json`](../../packages/design/test/phrases.json) has 281 phrases from testing, with what each must
show first. Whatever search engine the site ends up with has to pass it. Every phrase that fails a real
person gets added.

## Type, color and light

**Type.** [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk) speaks: headlines, names,
large numbers. [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next)
carries the rest; the Braille Institute had it drawn so that letters are hard to mix up. Both are free to
use and come from our own site, so no reader is reported to a font company.

| Use | Size on a phone | On a wide screen |
|---|---|---|
| Big sentence | 33 px | 58 px, smaller in a short window |
| Section title | 28 px | 42 px |
| Lead | 19 px | 22 px |
| Text | 17 px | 17 px |
| Small | 15 px | 15 px |

**Color means something.** It never carries the meaning alone; a word or a shape says the same.

| Color | Means | Light | Dark |
|---|---|---|---|
| Blue | Closed, no school | `--off` #23618f | #8ec5ee |
| Half blue | A short day | `--short` #bcdcf2 | #2c4f6d |
| Poppy orange | Yours, or do this now. Always with dark ink on it, never as text | `--poppy` #ff7a1c | #ff8d3d |
| Green dot | Open now, or done | `--open` #1d6847 | #7fcf9d |
| Dashed line | Not sure | `--line-strong` #78877b | #6d8376 |
| Ring | Today | the color of the text | the same |

**Light.** Set `data-season` and `data-sky` on `<html>`. Without them it's a winter day, or night when the
device is dark. Every pair of text and background passes 4.5 to 1 in all 20 combinations, and a test checks
it. Dark mode is the same place at night, not gray boxes.

**Tiles** are small posters on a 44-pixel grid: flat shapes, no outlines, no gradients, three to five colors
from the ones already in [`tiles.svg`](../../packages/design/art/tiles.svg), one object, cut off by the edge
if that makes it bolder. A new subject needs a new tile, from the designer.

**Space** comes in steps from 4 to 104 pixels (`--s1` to `--s9`). Buttons, and links on a line of their own,
are at least 44 pixels tall; days in a calendar are 36. Corners grow with the block, from 8 pixels to 22.

**Three layouts,** switched by the size of the reader's text as well as the screen, so large text on a
laptop gets the roomy phone layout: under 50em, links in the menu; from 50em, links at the top and search at
the bottom; from 62.5em, all at the top, and two columns.

**Motion** happens once and means something: the hills rise when the town changes, a page flows into the
next, a new thing pops into the kitchen drawing. With "reduce motion" on, nothing moves.

## Keyboard, screen readers and large text

- **"Skip to the answer"** is the first stop. The answer is the page's only `h1`, so a screen reader gets
  there with one key.
- **Focus** is a 3-pixel ring that shows on every background.
- **Sheets** are real dialogs. The cursor starts in the box, Escape and Back close them, and focus returns
  to where it was.
- **The school year is one stop** for Tab. Arrows move by day and week and skip weekends. Each day says
  itself in full: "Friday, January 15: school".
- **Changing answers** (the day picked, the ticks, the results) are announced politely, without moving the
  reader.
- **Numbers are read with their office:** "Water, 1-866-403-2683".
- **Drawings and bars are hidden** from screen readers, because the words beside them say the same. The
  kitchen plan has a description that follows the ticks.
- **At 200% text or 320 pixels,** everything wraps into one column and nothing scrolls sideways.
- **High contrast:** blue becomes solid, half days get stripes, buttons get borders.

## A page is done when

- [ ] A person who has never seen it finds the answer on the first screen of a phone.
- [ ] Reading only the bold words tells the same story.
- [ ] Every fact has its receipt, and every doubt its dashed box.
- [ ] It names the towns it covers, and tells the others who to ask.
- [ ] It says when it's new, and lets people report a mistake.
- [ ] `npm run check` passes, and someone has looked at it on a phone and a wide screen, in light and dark,
      with 200% text and by keyboard only.
- [ ] No official seal, logo, photo or copied text.
- [ ] The designer has reviewed it.

## Key decisions

- **D1. The answer is the picture.** The largest thing on a page is a sentence, not a photo, a banner or a
  search box. It's what people came for, and it loads first.
- **D2. The real view, worked out from elevation maps.** It says "here" without a seal, a flag or a stock
  photo. Each town gets its own, it needs nobody's photo rights, and its colors follow the season and the
  hour. The hills are drawn 1.5 to 2.4 times as tall as they are, so they show on a phone, and the footer
  says so.
- **D3. "Unofficial" goes at the top,** where people look, not only in the footer.
- **D4. Gaps are part of the design.** Pages that hide what they don't know get trusted for the wrong
  things.
- **D5. Search would rather say no.** A wrong answer about a permit costs more than an extra phone call.
- **D6. No design library.** Plain styles and a few small scripts are lighter, last longer and are easier to
  hand to a town.
- **D7. Two other looks were drawn and set aside:** *road signs*, quick to read but easy to mistake for an
  official agency, and *plain words on white*, calm and cheap to build but it could be any town's site. The
  owner chooses among the three.

![Three phone screens side by side: the sky over Mount Diablo, road signs, and plain words on white](look-and-feel/three-looks.webp)

## Risks and open questions

- **Risk:** a wrong "today" is worse than none. The lines come only from dated facts, and the tests walk
  through the days that are easy to get wrong.
- **Risk:** a page that looks finished gets trusted too much. "Unofficial", sources, dashed boxes and an
  easy way to report a mistake all push the other way.
- **Risk:** the colors change through the day, so people may not know the site again. Type, posters and
  layout never change. We ask about it when neighbors try it.
- **Question, for the owner:** which of the three looks, and the public name
  ([#8](https://github.com/rommelnc/danville-hub/issues/8)).
- **Question, for the owner:** who the About page names, and where a report goes from someone without a
  GitHub account. The sheet is designed; it needs an address. Until then it opens the repository's form, and
  says that it needs an account.
- **Question, for the content editor:** is the AI note clear, and is "by neighbors" the right way to say who
  we are?
- **Question, for research:** do people understand half blue and dashed without the key?

## Plan

| Phase | Builds | Done when |
|---|---|---|
| 1. Shared look | Tokens, styles, fonts, drawings, preview, tests: this change | Someone new has reviewed it, and the owner has picked the look |
| 2. Shared blocks | The blocks above as Astro components in `packages/design`, with their states; the search rules in TypeScript | A page made only of blocks passes `npm run check`; search passes `phrases.json` |
| 3. Front door | The front page for each town, who to call, search, About, wrong address (Hub 0.2) | It works on a real phone, and the owner gives the go |
| 4. First pages | The kitchen guide (Town); the school year and a page for each school (Schools) | Every fact comes from that site's own files, with its source |
| 5. Try it | Five neighbors, five tasks, on their own phones | Four of five get each answer in ten seconds. What confuses them becomes an issue |
| Later | Add to my calendar, a printed version, other languages, events | Each has its own issue |
