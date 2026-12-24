# Look and feel

**Status:** Approved. The owner picked this look over [two others](#key-decisions) on 2026-12-23. —
**Issue:** [#9](https://github.com/rommelnc/danville-hub/issues/9) — **Updated:** 2026-12-24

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
bar at the top changes the day and the light; it isn't part of the design.

**Build from it.** Six finished pages are ready to copy, in plain HTML: [the front
page](../../packages/design/examples/front.html), [a guide](../../packages/design/examples/topic.html), [a
page to look things up in](../../packages/design/examples/lookup.html), [a
list](../../packages/design/examples/list.html), [one place](../../packages/design/examples/place.html) and
[what this device remembers](../../packages/design/examples/device.html). Their comments use the numbers below. For
anything they leave out, look at the live page. If it isn't built yet, the preview is the reference. The
[README](../../packages/design/README.md) says how to use the styles, fonts and drawings in a site. All facts in these
pages are samples, read on December 23, 2026: take yours from the official sources, never from here.

### Who comes, and what they read first

| Who | Comes to | Lands on | Reads first |
|---|---|---|---|
| A parent at 7 a.m. | Know if there's school | Front page | "No school until Tuesday, January 5." |
| A parent with a sick child | Report it | One school | "Kid sick? Leave the school a message." and the number. During a break, when school is back |
| Someone planning a kitchen | Learn what it takes | Guide | "Yes, a kitchen remodel needs a permit in Danville." |
| Someone who wants a fence | Know if it takes a permit | Look-up page | "Most building and repair work needs a permit." Then the row "Fence: ask first" |
| Someone with a broken streetlight | Reach the right office | Who to call | The office and its number |
| Someone who smells gas | Get help | Search | "Smell gas? Leave now." |

### Rules for every page

1. **Answer first.** One to four short lines in the sky. Everything else is below.
2. **The bold words are true on their own.** People skim. "**No school** until **January 5**" tells them the
   opposite of what it says, so "until", "back" and "closed" are always bold too: "**No school until January
   5**".
3. **Sources stay with the answer:** which page says so, linked, and the day we checked it. The folded list
   at the top holds every source that the answer and the receipts further down rest on, and the number beside it
   counts them. An office's name links to the page its number came from.
4. **Dashed means not sure.** When we don't know, or two official pages disagree, we say so in a dashed box, and
   put the office to ask and its number right beside it.
5. **"Unofficial" is under the name on every page.** No official seal, logo, flag, photo or colors.
6. **Every answer has its own address,** with the town in it. A shared link shows the next person the same
   thing.
7. **Back works.** It closes a sheet, or returns to the same spot on the page before. Official pages open in
   the same tab, so Back leads home from there too.
8. **What people pick stays on their device.** Town, garbage day, their schools. Every footer leads to
   [what this device remembers](#what-this-device-remembers), where they can forget any of it.
9. **A picture always has words beside it,** and never replaces them.

### Front page

![The front page on a phone, cut into three columns, with its parts numbered](look-and-feel/front.webp)

1. **Name, "Unofficial" and the town.** The town's name opens "Where's home?", a sheet over the page with the five
   towns. On a wide screen the main links and the search are here too.
2. **The date and the big sentence.** One line for each service that is different today, with its poster.
   The whole line is a link to the page that says more. [How to write the lines](#the-big-sentence). A family that
   [keeps its school](#a-school-that-a-family-keeps) has it in one line right below.
3. **Sources,** folded: "6 official sources, checked Dec 23". They are what the big sentence and the two weeks rest
   on. Then "This is for Danville. Live somewhere else?", which opens the same sheet, until they pick a town.
4. **The view.** Mount Diablo is named. The sun and moon are drawn only when they are really in that part of
   the sky, and never behind words.
5. **What do you need to do?** The five things people come for, as posters. The same poster marks the same
   subject everywhere.
6. **The next two weeks.** One row for each service. The words say everything; the bar shows the same thing.
   Someone who tells us their garbage day sees their own days marked.
7. **After that.** The next three dates worth knowing.
8. **Who serves a home.** The house, what runs to it, and who runs it, with phone numbers. One line under them says
   when we last checked the numbers.
9. **Footer.** Who makes the site, how to report a mistake, how the view was drawn, and every page.

**Each town has a front page** with its own address, such as `/danville/`, so a shared link always shows the same town.
The site's own address opens the town that the reader picked, or Danville. Only this page has the town's name in the
top bar. Every other page says in its own words which towns it covers.

On phones, **Search or ask** and **Menu** stay at the bottom. They step aside while you read down and return
when you scroll up.

### Topic page (a guide)

![The kitchen permit guide on a phone, cut into four columns, with its parts numbered](look-and-feel/topic.webp)

It answers the seven questions in [the use cases](../use-cases.md#what-every-guide-answers), in this order:

1. **Back link and the poster** of the subject.
2. **Can I, and do I need a permit?** The big sentence, with the price, the time, and anything different
   this week.
3. **Is this for my address?** A question until they answer it, then one quiet line. "Yes, in town" leads to
   what comes next. Someone in another town sees who to ask there instead.
4. **Sources** for the whole page.
5. **What are you changing?** For guides that depend on the project. Ticks change the drawing, the sentence
   and the steps. A guide without choices skips parts 5 to 7.
6. **How much, how long, how many offices.** While you tick, a bar at the bottom of the screen repeats
   these.
7. **How the waits add up.** Solid is the least an office says, dashed is the most.
8. **The steps, in order.** Number, title, who does it, the two or three facts you need, what to do, the
   button, the source. Tapping the number marks the step as done and folds it to its title, so a long guide
   gets shorter as you go. "Do this first" is on the first one only. A dotted line leads out of a step that
   may not apply.
9. **What to ask on the phone,** in a speech bubble, in words you can read aloud, with a button to copy
   them.
10. **Not sure,** dashed, exactly where the doubt is.
11. **Source and check date** under every step.

![The end of a guide on a phone, in three columns: prices, special cases, and who else to ask](look-and-feel/after-steps.webp)

After the steps, a guide gets short. People have what they came for, so each thing takes [one
row](#rows-with-a-short-answer):

12. **How much,** line by line, when the big sentence can't hold it all. The amounts are large and stand in one
    column. What everyone pays comes first and adds up to "In all", for an example that the page names. What only
    some pay comes after it. A price that needs explaining opens.
13. **More, if you need it.** One row for each case that only some people have: "A heater without a tank", "If
    it takes a long time".
14. **Not inside the town?** Who to ask instead. On a page's first versions, "This page is new" comes last.

**What stays open, and what goes in a row?** Everything most people need stays open: the steps, the prices, and
before them any choice that decides the steps, like "Which kind is yours?" What only some people need goes in a
row. So does a long list to come back to, like the ten things inspectors find wrong most often. If you aren't
sure who needs it, leave it open.

**When a case changes a step, the step says so.** If a case changes what people hand in, sign, pay or wait for, that
step asks about it and links to its row: "Is the new heater one without a tank? Then you also hand in a plan."
Otherwise people learn it after they have done the step.

### Look-up page

![Do I need a permit, on a phone, cut into four columns, with its parts numbered](look-and-feel/lookup.webp)

For one question with many cases: do I need a permit for this, can I throw that away. People arrive with one
thing in mind and want its line, not the page.

1. **Back link and the poster** of the question.
2. **The answer for most cases,** and what it costs to get it wrong. Then anything different this week.
3. **The town question,** as in a guide. "Yes, in town" leads to the links below it.
4. **Links to the groups,** when there are more than eight rows. Then the sources.
5. **The rows,** in groups, each under its poster. A row says the thing in the reader's words and [the short
   answer](#rows-with-a-short-answer). It opens for the rest, or leads to a guide if the thing has one. The
   question stands over the answers in a word, "Permit?", for people who jumped here and never saw the title.
6. **Something else.** What to do when your thing isn't on the list, and who to ask.
7. **What comes next,** in a shaded box: how to get the permit.
8. **Not inside the town?** and "This page is new", as in a guide.

**Group by what people know, never by the answer.** They know the fence is in the yard. They don't know yet if
it needs a permit, so "These need one" and "These depend" would make them read every list. What most people come
for goes first, both the groups and the rows in them. Things that have a guide of their own can go last, because
people also find them from the front page and the search. No two names on a page use the same word for different
things: "Inside the house", and "Yes, in town".

### Rows with a short answer

The same row serves a look-up, the prices and the special cases of a guide.

| Part | How to write it |
|---|---|
| The name | The thing, in the reader's words, in six words or fewer. A second, smaller line only when they need it to know "is this me?" It is a heading, so people who listen can jump from row to row: `h3` under a section's title, `h4` inside a step or another row |
| The short answer | Four words or fewer, and true on its own: "Yes", "Yes, $331". When several prices fit, give the lowest: "Yes, from $122". A price is large, without a box |
| **When it depends** | Say on what, if people can tell for their own project: "Usually not if small", "If big or protected". Never only "It depends" |
| **Ask first** | When we don't know, or two official pages disagree, even if most cases are clear. Always these two words, in a dashed frame. Nothing else beside a row is dashed |
| **Your turn** | Orange, when the reader has to act before anything else happens. Everything else is plain: "The town's turn", "You can start" |
| Inside | What is sure, then the doubt, then the number of the office to ask, right below it. The source comes last. Start with the rule, not with the name again. A second button is quiet |

An arrow that points down opens the row in place. One that points right leads to another page. A row with no
more to say has neither, and can't be pressed. Several can be open at once, so people can compare. Each has its
own address, such as `#fence`, and a small script opens the row that an address points to. Without scripts, the
address still leads to the row and its short answer. On paper, every row is open.

### List page

![Who to call on a phone, cut into three columns, with its parts numbered](look-and-feel/list.webp)

1. **What the list is,** in one line, with shorter hills so that the list starts sooner.
2. **The emergency number,** on this list only.
3. **Search,** with three examples from the list.
4. **Links to the groups,** when there are more than eight rows.
5. **Rows.** The poster, what you need in your own words, then the office, linked to the page the number
   came from. The number is the biggest thing in the row. On a wide screen the rows stand in two columns.
6. **Closed until…** when an office is shut for longer than a night. Always with the date: "Closed until
   Tuesday" could be this week's or next week's. A page that can't work out the day for each reader writes both
   ends, "Closed December 25 to January 3", which stays true on an old copy.
7. **What we're not sure of,** with the dashed icon.
8. **One receipt for the list,** and a way to tell us what's missing.

**Which list?** Offices with a number use `calls`. Names that open something use `list`. Things with a short
answer or a price use `list answers`. Questions use `jobs`. The [finished
list](../../packages/design/examples/list.html) shows the first two.

### One place (a school, a library, an office)

![One school's page on a phone, cut into three columns, with its parts numbered](look-and-feel/one.webp)

1. **Back link, poster, and the name of the place,** small. The big sentence is for what people came to do.
2. **The big sentence.** The one thing most people come for. While the place is shut for more than a day,
   when it opens again comes first: "No school until Tuesday, January 5."
3. **One large button for what works right now,** and a second way beside it. A voicemail box works at any
   hour. An office's phone gives way to email while the office is closed. The line next to them says which:
   "It's voicemail, so any hour works", or "Open until 5".
4. **Sources** for the whole page. On a school's page, the row that [keeps the
   school](#a-school-that-a-family-keeps) comes right under them.
5. **Have this ready.** What they'll ask you for, in a shaded box. Then the office: number, hours, address.
6. **Times.** For a school, when each grade gets out (`bells`). For a library or an office, the week
   (`hours`), then its next closings (`dates`).
7. **Where do I look for…** What else people ask this place about, and who has it. Its own site is always
   one of them. On a page's first versions, "This page is new" comes last.

**Several numbers for one job?** Some high schools have an attendance line for each part of the alphabet.
The large button then says "Find your line" and leads to the shaded box, which lists them: "A to F", "G to
L", one number each. Never print the names of the people who answer.

### A school that a family keeps

![A school's page with the row open, the same row after the tap, and the front page with the school in one line](look-and-feel/keep.webp)

Families come back to the same one or two schools. They can keep them on their own device, and then the number to call is
one tap from the front page. Nobody signs up, and we never ask on a first visit or remember a school by ourselves: many
people look one up only once, and other people may use the same phone.

**On the school's page,** a row under the sources (`keep`), closed until people tap it:

- It says what will happen before anyone does it: where the school goes, who can see it, and for how long. The button says
  "your front page", never "this site's front page": people read that as "everyone will see where my kid goes".
- Some browsers forget. Safari does after [a week without a tap, a click or
  typing](https://webkit.org/tracking-prevention/) on the site, and scrolling doesn't count. Other browsers on an iPhone or
  iPad [do the same, unless people turn it off](https://developer.apple.com/videos/play/wwdc2020/10188/). Sick days come
  months apart, so there the row begins with what stays:

  | Where | What the open row says |
  |---|---|
  | Any browser on an iPhone or iPad | **For an icon that stays,** find Share in your browser, then tap Add to Home Screen. It opens this page. **Or on this site:** *the button.* Your school shows at the top, but only to people who use this browser on this device. The browser may forget it after a week without a tap on this site. |
  | Safari on a Mac | **For a shortcut that stays,** bookmark this page. **Or on this site:** *the button and the same words, with* "a click" |
  | Any other browser | *The button.* Your school shows at the top of this site, but only to people who use this browser on this device. |

  Some words near the button have to say "this site". Without them, and next to "Home Screen", people take "your front page"
  for their phone's first screen.

- When it opens, the page moves up just enough to show all of it above the bar at the bottom. In large text it may not fit:
  then its title stops at the top.
- Afterwards the star is full, "Or on this site:" says "On this site:", and "See your front page" takes the place of the
  button. "Remove" comes last, after the words. A second tap within half a second does nothing, so a double tap can't undo
  the choice. If the browser won't keep the school after all, the words under the button say "This browser didn't let us
  keep it."
- After a tap the focus goes to the row's title, which now says "On your front page". That confirms it aloud, too.
- On a page opened from an icon on the Home Screen there is no row. It's one tap away already, and what an icon keeps is
  separate from what the browser keeps.

**On the front page and the school calendar,** one line right under the big sentence (`kept`), with the schools in the order
they were kept. It begins with "Kid sick?" whenever a kid could miss school: on a school day until 3 p.m., and all day when
there's school the next day. Otherwise it begins with "Your school" or "Your schools". On the calendar, "Another school" at
the end takes the place of the box "Find your school", and the grades start with that school's.

**For whoever builds it:** keep only the school's id, and skip an id you don't know. The line is there from the first moment,
also after going back. Without scripts, or when a browser won't keep anything, neither part shows. What a button says aloud
starts with the words on it.

### What this device remembers

![The page with a town, a garbage day and two schools, and the same page after one is forgotten](look-and-feel/device.webp)

1. **The way back and the poster.**
2. **What it remembers,** as one sentence: "This device remembers your town, your garbage day and 2 schools. We never see
   what you pick." It changes with every tap below, down to "This device remembers nothing you picked in this browser".
3. **One row for each thing,** with "Forget" at its end, then "Forget all of it". A row stays where it is after a tap and
   says "Forgotten", so a second tap can't forget the next one, and the focus goes to that word. After "Forget all of it"
   every row says so, and "All forgotten" stands in the button's place. The rows are gone the next time the page opens, also
   after going back.
4. **Good to know:** who can see it, how long it lasts, what Forget leaves behind, and who sees that you were here. These are
   facts, with their source.

One file in the site knows everything it keeps, so that this page can't miss a thing.

### Pages made from the same parts

| Page | What changes |
|---|---|
| **A calendar** (the school year) | The sentence answers for the day you pick. Arrows, a date box and the year below all change it. The day in the answer is orange. The key calls it that, because the page opens on today, before anyone picks. Today has a ring. Finals have a bar under the number, on a short day too |
| **An answer** (`/ask/…`) | The question is small, the answer is the big sentence. Below: one paragraph, what we're not sure of, one button, "Where this comes from", then other questions |
| **About** | Who makes it, where answers come from, what it isn't, and a link to what this device remembers |

### On a wide screen

![A guide and a list on a wide screen, side by side](look-and-feel/wide.webp)

*A guide while someone reads step 2, and a list of names.*

The words stay the same. Two columns save scrolling, and the hills reach from edge to edge.

| Page | What the columns hold |
|---|---|
| Front page | The five posters in one row. In the two weeks, the words beside the bar. The phone numbers in two columns |
| Guide | Left: the title, how the waits add up, and a list of the steps that stays in view. Right: the steps. After them, each title on the left and its rows on the right |
| Look-up page | Whole groups, in two columns. The first ones on the left, "Something else" and what comes next on the right |
| List of offices | Two columns, read across, so the most needed stay on top |
| List of names | Down the first column from A, then down the second |
| One place | Left: what to have ready. Right: times and dates |
| A calendar | The year, and beside it the next days off, which stay in view |
| An answer | The answer, and beside it where it comes from |

A page with nothing for the second column doesn't get one. Its text stays on the left, no wider than
`--measure`.

### When a page is found or shared

- **Title:** what the page is about, then the site's name, in 60 characters. "Replace a water heater in
  Danville · Danville Hub".
- **Description:** the answer itself, in one or two sentences. Many people will read only this. "Yes, a new
  water heater needs a permit in Danville. It costs $122, plus small fees."
- **Picture:** the view, with no words on it (`art/share.png`), until there is a name.
- **Browser tab:** the small mountain (`art/favicon.svg`).
- **Home Screen:** the same mountain, larger (`art/touch-icon.png`), on every page, so nobody takes it for an app of the
  school or the town. Under it a short name: "Danville Hub" on the front page, and the school's own on its page. A phone cuts
  a name after about 12 letters, so "Elementary" becomes "Elem.", and "Middle" or "High" goes where the rest still says which
  school: "Alamo Elem.", "Stone Valley". Don't add a web app manifest with a start page: the icon would open that page, and
  not the one people put there.

## Blocks

Class names are in [`design.css`](../../packages/design/design.css). The
[README](../../packages/design/README.md) says where to see each one.

| Block | Class | Use it for | Needs |
|---|---|---|---|
| Sky and hills | `scene home`, `scene low`, `scene low short` | The top of every page. Tall on the front page, low elsewhere, short above a list | The town |
| Big sentence | `say` | The answer. One line, one sentence. The first line is the page's only `h1` | Facts with dates |
| Sources | `sources` | Under the big sentence, folded | Source name, address, day checked |
| Receipt | `receipt` | Under a step, a row of facts or an answer | The same |
| Not sure | `unknown`, `fact unsure`, `maybe` | A gap, or two sources that disagree | What we don't know, and who would |
| Posters | `posters` | Up to five ways into the site | A tile, the words people use for the job |
| Two weeks | `weeks` | What is different, day by day | Closings and moved days |
| Next dates | `dates` | Up to three days worth knowing: days off, or an office's closings | A date, what happens, the weekday |
| Steps | `route`, `outline` | Anything done in order. `outline` is the short list beside them on a wide screen | For each: title, who, facts, what to do, source |
| Facts | `facts`, `fact`, `fact yours` | Hours, limits and formats, two or three to a step. `yours` is orange: "Your turn" | Short facts |
| Rows with a short answer | `list answers`, `row`, `need`, `sum`, `total`, `more` | Look-ups, prices, and what only some people need | A name, an answer of four words or fewer, what to say inside, and its source |
| Groups of rows | `areas`, `area`, `titled`, `asks` | More than eight rows, each group under its poster. `asks` is the question over the answers | Two to four groups that follow what people already know |
| What to ask | `speech` | Questions to read aloud on the phone | Questions |
| Who to call | `calls` | Offices and numbers | Need, office, number, source, closings, doubts |
| Names or questions | `list`, `jobs` | Schools, places, pages; questions people ask. A row can end in a button (`act`) instead of leading somewhere | A name that says it all, and where it leads |
| Kept school | `keep`, `kept` | [The row on its page, and the line on the front page](#a-school-that-a-family-keeps) | The school's name |
| Box to type in | `field`, `field as` | The search, or a list that gets shorter while people type. `field as` is a link that looks like one and leads to such a page. On a phone the hills step aside by themselves, because the keyboard hides half the screen. When a script scrolls the box into view, as the list of schools does on a tap, it stops 8 pixels under the edge | What to type, or an example |
| Times | `bells`, `hours` | When each grade gets out, when an office is open | Times, and which days they cover |
| Call to action | `big`, `btn`, `btn quiet` | `big` once at the top of a page. One `btn` in each step; the second choice is `quiet`. The number beside a doubt turns quiet by itself when the step has a button of its own, and so does every button after the first in "Not inside the town?" | A verb, with its icon when it calls (`icon-phone`), texts (`icon-text`) or writes (`icon-mail`) |
| Open now | `state`, `state shut` | Whether an office is open. A green dot, or an empty ring | Its hours |
| Project | `print`, `ticks`, `verdict`, `lanes` | Choices that change the answer, on blueprint | The rules behind the choices |
| Days | `d off`, `d half`, `d test` | A calendar. Always with its key | Dates |
| Notice | `notice` | A question we need answered before the page is right for you | — |
| Sheet | `sheet`, `places` | Search, menu, towns and reports, over the page | — |
| Help | `sos`, `sos loud`, `hit urgent`, `hit care` | 911 and 988: under the search box, in a box of their own when we aren't sure, and on the cards for danger | Nothing else on the card |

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

### Open, closed, and days we don't know

Every office has a list of its closings, and the list says **the last day it covers**. A town that has only
published December tells us nothing about a holiday in January.

| The day | What the big line says |
|---|---|
| On the list | Closed, and until when |
| Covered, and not on the list | Open, and until what time |
| After the last day, an ordinary weekday | "Should be open", never "is open" |
| After the last day, a public holiday | "We don't know. Today is Presidents' Day.", and the number to call |

In the two weeks, a day we don't know is dashed. Hours can also change by the month: the town's permit
counter closes early on the second Thursday. Whoever keeps a list adds the next year before it runs out.

**Garbage follows the same rule,** with a list for each company, because they differ: Thanksgiving moves the
trucks in San Ramon, and Danville's company doesn't say. On a holiday its page doesn't mention, and for the
rest of that week, the line says "should": "Garbage day should be today, even on Presidents' Day." The two
weeks say why. Once the list has ended, a week with a public holiday says "We don't know about garbage this
week, because of Christmas Day."

[`today.test.ts`](../../packages/design/test/today.test.ts) holds the exact lines for the days that are easy
to get wrong.

### The same words everywhere

| Where | Words |
|---|---|
| Under the name | Unofficial, by neighbors. *On a phone:* Unofficial |
| Sources | 4 official sources, checked Dec 23 |
| Receipt | Danville Permit Center. Checked Dec 23. *Under a list of offices:* We read each number on an official page. The oldest check was on December 23, 2026. |
| First versions of a page | This page is new. Something wrong or missing? Tell us. |
| Who makes it | Made by neighbors, not by the town |
| About the AI | AI reads the official pages and puts them in plain words. It can be wrong, so every answer links to its page. Open it before you count on it. |
| Search box | Search or ask. *Until it answers questions (Hub 0.3):* Search. *Inside it:* Try "trash" or "Monte Vista" |
| Town | Where's home? *Then a list, with a note under each:* Inside the town limits · The whole city · Run by the county. *Below it:* Some homes with a Danville address are on county land. See who serves those |
| Closed office | Closed until Monday, January 4. *The day before it opens:* Closed until tomorrow |
| A day from another year | Checked Dec 23, 2026 |
| Beside a row | Yes · No · Yes, $331 · Usually not if small. *When we don't know:* Ask first |
| The town question | Is your home inside Danville's town limits? *Then:* Yes, in town · No, or not sure |
| Offices, on a phone button | Permit desk · Planning · Development Services · Inspections |
| Under the search box, always | Emergency: 911 · In crisis: 988. *Above a guess, in a box:* In danger? Call 911 · In crisis? Call or text 988 |
| Report | Report a mistake. *Then:* What's wrong here? · Tell us in your own words · Your email, if you'd like an answer · Please leave out names and anything private. · Send |
| Keep a school | Your school? Keep it one tap away. *On a second one:* Your school too? Keep it one tap away. *The button:* Put it on your front page. *The words around it:* [by browser](#a-school-that-a-family-keeps) |
| A kept school | On your front page · See your front page · Remove. *On the front page:* Kid sick? · Your school · Your schools. *On the calendar, at the end:* Another school |
| Forget | Forget · Forgotten · Forget all of it · All forgotten |

Buttons start with a verb and say what happens: "Open the town's checklist", not "More". Phone buttons say
whose number it is, then the number: "Planning (925) 314-3310". Two offices' numbers can differ by one
digit. Write 7:30, 5, noon, and "p.m." only when it could be misread. Write $797, 2 to 5 weeks, TK–8. In
running text, no abbreviations people wouldn't say aloud. "Your kid", not "your student". No exclamation
marks.

## Empty, loading, old and broken

| When | What people see |
|---|---|
| Nothing is different today | "School today, as usual. The next day off is Monday, February 15." On a weekend, "An ordinary Sunday." Then the basics |
| Nothing matches the search | 911 and 988 first. Then "We don't have that yet. We won't guess. Tell us what you were looking for, and we'll try to add it.", and who to call |
| Something close matches | 911 and 988 first. Then "We don't have exactly that. This is the closest:" |
| A year we haven't read ("christmas 2027") | "We don't know about Saturday, December 25, 2027. We haven't read that school calendar yet." |
| A letter is off | "Did you mean garbage?" and its results |
| A page isn't written for this town | Who to ask there, their number and hours, and "Read the Danville guide anyway" |
| A fact hasn't been checked in 90 days | On every page with facts, the front page too, a dashed box under the answer: "We last checked this on October 2, so it may have changed. Open the official page before you count on it." A day from another year is written with its year. When only one row or step has an old fact, the box goes in that row or step |
| A source couldn't be read | The last good answer, its real check date, and the same dashed box |
| A list of closings has run out | [What we know, and no more](#open-closed-and-days-we-dont-know) |
| A date is past | The line or question goes away by itself. Every dated fact has an end |
| The page is loading | Words first. The hills draw themselves when they arrive, and their space is already there |
| Search is loading | The box can be typed in at once. After half a second: "Looking…" |
| The question box can't answer (Hub 0.3) | "We couldn't get an answer just now. These pages may help:" and the search results |
| A report is sent | "Thank you. A neighbor reads every one." |
| A report can't be sent | "That didn't go through. Your words are still here. Try again in a minute." |
| No scripts | Every page still reads right for the whole day. Search and Menu are plain links: to the search page, which then lists every guide and number, and to the footer. The sheet with the towns opens without a script too |
| Wrong address | "That page isn't here." Then the search and the front page |

**What day is it?** The site is built every night, so each page already holds the day's lines when it
arrives. A small script then adds the hour ("open until 5") and what the device remembers, and works the day
out again when an old tab comes back to the front. The date is always on the page, so an old copy shows its
age. Each town has its own pages (`/danville/…`, `/san-ramon/…`), so nothing changes in front of the reader.

## Search

One box for a word, a date, a place or a whole question. The rules, in order:

1. **Danger first.** Gas, smoke, fallen power lines, carbon monoxide, poison, someone hurt: what to do now,
   and the number, before any result. The longer danger words count with a wrong letter too. Someone who may
   hurt themselves, or is being hurt, sees who to call and nothing else. The buttons to call come right after the first
   sentences, above a phone's keyboard. This check runs on the reader's own device, before their words go anywhere or
   any AI is asked.
2. **No list of words catches everything.** So 911 and 988 stay under the box whatever people type, and when
   we aren't sure what someone means, they come first, in a box of their own.
3. **A false alarm costs little, a missed one a lot.** When in doubt, the card shows. What people asked for
   still shows below it when it fits: "fire department phone number" gets both. Everyday names ("fire
   station", "emergency vet") are on a list of their own and raise no alarm.
4. **An answer only when every word that matters fits.** Otherwise "the closest", or an honest no.
5. **A date gets the school answer,** then everything else different that day.
6. **A place name switches the town** for that search, and offers to switch the site.
7. **Enter opens a page only when one result is clearly right.** Otherwise it puts the keyboard away and
   shows the list.
8. **Everyday words count:** trash, basura, "christmas tree", "my kid is sick", "3/18".
9. **Never say no to someone who is still typing.** "jan" is on the way to "jan 15". A danger shows at once, and an
   answer as soon as it fits. "We don't have that yet" and "the closest" wait until nobody has typed for half a second.

[`phrases.json`](../../packages/design/test/phrases.json) has 557 phrases from testing, with what each must
show first, and the site's search has to pass it. Every line on the lists of dangers and everyday names has
a phrase that fails without it. Every phrase that fails a real person gets added.

**Danger words are in English, with the most common ones in Spanish.** In any other language, 911 and 988
still come first, because the search isn't sure. More languages come later, with someone who speaks them.

**With Pagefind.** The [architecture](architecture.md) picks Pagefind, which finds words in pages. It can't
tell a danger, a date or a town, or say when it isn't sure. So these rules go first, over the answers and
offices we list by hand. Pagefind gets what is left, and what it finds is offered as "the closest", never as
the answer.

## Type, color and light

**Type.** [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk) speaks: headlines, names,
large numbers. [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next)
carries the rest; the Braille Institute had it drawn so that letters are hard to mix up. Both are free to
use and come from our own site, so no reader is reported to a font company.

A page asks for both files early. Until they arrive, letters from the reader's own device stand in. On iPhones, Macs and
Windows that is Arial, made as wide and as high as ours, so nearly every line breaks where it will break in the end, and
hardly anything jumps while someone is reading. Android has no Arial: its letters stand in as they are, and a line can
still move.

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
| Bar under the number | Finals | the color of the text | the same |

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
- **Focus** is a 3-pixel ring that shows on every background. The bar at the bottom never covers it, and
  comes back up when Tab reaches it.
- **Sheets** are real dialogs. The cursor starts in the box, Escape and Back close them, and focus returns
  to where it was.
- **The school year is one stop** for Tab. Arrows move by day and week and skip weekends. Each day says
  itself in full: "Friday, January 15: school".
- **Changing answers** (the day picked, the ticks, the results) are announced politely, without moving the
  reader.
- **Numbers are read with their office:** "Water, 1-866-403-2683".
- **Drawings and bars are hidden** from screen readers, because the words beside them say the same. The
  kitchen plan has a description that follows the ticks.
- **Rows that open** are the browser's own `details`. Enter and Space open them, a screen reader reads the name,
  the short answer and "collapsed", and in most browsers a search in the page finds what is inside.
- **At 200% text or 320 pixels,** everything wraps into one column and nothing scrolls sideways. In very large text a
  step's number and a row's short answer go over or under the words, so the words get the whole line, and from 360
  pixels a phone number stays in one piece.
- **High contrast:** blue becomes solid, short days are filled below their number, the day in the answer takes
  the device's own highlight color. Buttons, sheets and shaded boxes get borders.
- **On paper** it's always light, even from a dark phone. The sky and the other big fills go, and the small marks
  keep their colors. Rows with a short answer are open. What only works on a screen stays off: menus, arrows, "Open",
  anything that floats, the frame around a number, buttons that only lead to another page or change this one, folded
  months and the next school year. A line or a part of a page that is nothing but links gets `no-print`.
- **Paper can't be tapped.** An office without a number prints its web address in place of "Look it up". The folded list
  of sources prints as one line with its date, but only on a page that names no source anywhere else.
- **Paper is short.** Offices, the list of schools, the shaded boxes and the times when school lets out stand in two
  columns. Nothing keeps the height of a fingertip, lines stand closer together, and the end of the page is a few small
  lines. The front page takes two sheets, December to June fit on the calendar's first, and a school's page fits on one,
  once what only leads elsewhere has `no-print`. The longest of the 36 just fits. In a browser where it doesn't, its times
  move to a second sheet together.
- **Its letters are not small.** Many people print because a screen is hard to read. The words, numbers and times they
  need have 12 points or more. Small print has 10½: labels, names of offices, closings, doubts, web addresses, sources
  and notes. Only the letters over the days (almost 10) and the end of the page (9) are smaller.
- **Printed larger, it still reads.** People who can't read small print at 125% or more, or have large text set. Then
  everything stands in one column. A day stays on one line with its month. A phone number or an email address never
  breaks: nobody can tap paper, so they copy it by hand.
- **What belongs together stays on one sheet, as long as it fits on one:** a month, an office, a shaded box, the times
  when school lets out with their notes, a short answer with its number to call and its source, prices with their total,
  a line with the start of the list it leads into, and a step's number with its first words. A step, a long list, and
  what comes after a total run on to the next sheet. So can an answer with four pieces or more (a piece is a paragraph, a
  point in a list, the number or the source), with at least two of them on each sheet. Even then, no sheet starts with a
  number to call, none ends with a doubt, and no source is cut in two. The end of the page never stands alone: it takes
  the group before it along to a new sheet.

![Three printed sheets side by side: the start of the front page, the start of the offices to call in two columns, and a school's whole page](look-and-feel/paper.webp)

*From the left: the first of two sheets for the front page, the first of two for who to call, and a school's page, which fits on one.*

## A page is done when

- [ ] A person who has never seen it finds the answer on the first screen of a phone.
- [ ] Reading only the bold words tells the same story.
- [ ] Every fact has its receipt. Every doubt has its dashed box, with the office to ask and its number.
- [ ] Nothing that most people need is inside a row that opens, and no step leaves out a case that changes it.
- [ ] It names the towns it covers, and tells the others who to ask.
- [ ] It says when it's new, and lets people report a mistake.
- [ ] Its title and description make sense to someone who sees only those.
- [ ] It reads right with scripts off.
- [ ] `npm run check` passes, and someone has looked at it on a phone and a wide screen, in light and dark,
      with 200% text, by keyboard only and on paper, once at 125%.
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
  things. A gap with nobody to ask is a dead end, so each one names an office and its number.
- **D5. Search would rather say no.** A wrong answer about a permit costs more than an extra phone call.
- **D6. No design library.** Plain styles and a few small scripts are lighter, last longer and are easier to
  hand to a town.
- **D7. Two other looks were drawn and set aside:** *road signs*, quick to read but easy to mistake for an
  official agency, and *plain words on white*, calm and cheap to build but it could be any town's site. The
  owner chose this one on December 23, 2026.

![Three phone screens side by side: the sky over Mount Diablo, road signs, and plain words on white](look-and-feel/three-looks.webp)

- **D8. A long page gets rows, not more pages.** Splitting a guide would hide the special cases behind links and
  make people guess which page is theirs. In rows, the short answers are all in one place.
- **D9. A look-up is never sorted by its answer.** That order suits people who know the rules already. Someone with
  a fence would have to read every list.

## Risks and open questions

- **Risk:** a wrong "today" is worse than none. The lines come only from dated facts, and the tests walk
  through the days that are easy to get wrong.
- **Risk:** a page that looks finished gets trusted too much. "Unofficial", sources, dashed boxes and an
  easy way to report a mistake all push the other way.
- **Risk:** the colors change through the day, so people may not know the site again. Type, posters and
  layout never change. We ask about it when neighbors try it.
- **Risk:** some sources are closed to automated readers, like the town's list of areas outside its limits.
  A person enters those, and checks them again every 90 days.
- **Risk:** the preview links two state laws on private sites, and says so, because we couldn't open the
  state's own copies from here. The Town team replaces those links before its guide goes live.
- **Question, for the owner:** the public name ([#8](https://github.com/rommelnc/danville-hub/issues/8)).
- **Question, for the owner:** who the About page names, and where a report goes from someone without a
  GitHub account. The sheet is designed; it needs an address. Until then it opens the repository's form, and
  says that it needs an account.
- **Question, for the content editor:** is the AI note clear, and is "by neighbors" the right way to say who
  we are?
- **Question, for research:** do people understand blue, half blue and dashed without the key? Someone new asked if
  blue means open.

## Plan

| Phase | Builds | Done when |
|---|---|---|
| 1. Shared look | Tokens, styles, fonts, drawings, five finished pages, preview, tests: this change | Someone new has reviewed it, and the owner has picked the look |
| 2. Shared blocks | The blocks above as Astro components in `packages/design`, with their states; the search rules in TypeScript | A page made only of blocks passes `npm run check`; search passes `phrases.json` |
| 3. Front door | The front page for each town, who to call, search, About, wrong address (Hub 0.2) | It works on a real phone, and the owner gives the go |
| 4. First pages | The kitchen guide (Town); the school year and a page for each school (Schools) | Every fact comes from that site's own files, with its source |
| 5. Try it | Five neighbors, five tasks, on their own phones | Four of five get each answer in ten seconds. What confuses them becomes an issue |
| Later | Add to my calendar, a printed version, other languages, events | Each has its own issue |
