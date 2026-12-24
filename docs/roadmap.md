# Roadmap

**Updated:** 2026-12-23

Danville Hub is a program of **sub-projects that run in parallel**. Each has its own team and its
own releases. Research finds what people need, site teams modernize one website each, the hub
brings them together, and the jobs team builds what no single site can offer.

```mermaid
flowchart LR
    R[Research<br/>map, rank, test with people] --> B[Schools]
    R --> A[Town of Danville]
    R --> C[City of San Ramon]
    A -->|page design| C
    H[Hub<br/>shared design, publishing] --> A
    H --> B
    H --> C
    A --> J[Jobs<br/>schools, renovating]
    B --> J
    A --> Q[Hub: ask a question]
```

**We plan in days.** *First version* is when people can use it. What it needs from the owner is listed with it.
What depends on people outside comes after, so it never holds back a first version.

| Sub-project | Release | What people get in the first version | Builds on | First version | From the owner by then | Then, with people outside |
|---|---|---|---|---|---|---|
| **Hub** | [0.1 Foundation](#hub) | An empty site that publishes itself | — | Dec 26, 2026 | — | — |
| **Research** | [Map and ranking](#research) | Where to find what. Draft written; gaps closed | — | Dec 28 | — | Residents try the map |
| **Hub** | [0.2 Front door](#hub) | The map, searchable; who serves you, by where you live; the shared design | 0.1 | Dec 30 | The design direction; the public name | — |
| **Town** | [1.0](#sites) | The Town of Danville's permits and home projects, modernized | The 0.2 design | First pages Dec 31, the rest Jan 5, 2027 | A go to publish | Residents time the ten tasks |
| **Schools** | [1.0](#sites) | The district's dates, where to find things, and a page per school that links to its bell schedule and minimum days | The 0.2 design | Calendar Jan 2, school pages Jan 7 | A go to publish | Parents check their own school; the district says how we may read its sites |
| **San Ramon** | [1.0](#sites) | The city's permits and home projects, then who serves which area | Town's page design | Jan 9 | A go to publish | Residents time the ten tasks |
| **Hub** | [0.3 Just ask](#hub) | Questions in your own words | Town's first pages | Jan 9 | The monthly spending limit | — |
| **Jobs** | [Follow my kid's school](#jobs) | The district's dates on your phone, and where each school posts its own | Schools' calendar | Jan 11 | A go to publish | Announcements, if the district allows it; parents try it for two weeks |
| **Jobs** | [Build or renovate](#jobs) | Every approval for a kitchen or bathroom: HOA, agencies, town | Town | Jan 13 | A go to publish | Two people who have renovated here check it |
| **Hub** | [0.4 What's on](#hub) | Events, from downtown to Napa | 0.2 | 5 days after the first permission | A go to ask for permission | The town and cities allow us to read their calendars |

**These dates are first guesses,** made before anything was built. We correct them once Hub 0.1 and the first
Town pages show our real speed. The Schools and San Ramon dates also assume that their sites' rules for automated
readers allow a slow read; checking that is each team's first task.

**First version is not "done".** Before one goes live, every rule on it must have its source and check date, a
fresh reviewer must have compared it with the original, and the owner gives the go. It lacks proof that people
find it easier, and the page says it is new. **Done** is when the "done when" below is met, people included.

**Now:** Hub 0.1, the shared design, and the lists of what is on the Schools and Town sites, all at once. The owner
confirmed the first three sites on 2026-12-23. San Ramon lists its content meanwhile and builds its pages once
Danville's settle, so two teams don't invent the same thing twice. The [site map](site-map.md) gives the reasons.

## Research

Finds out what people care about, so the other teams build the right thing.

- **Map and ranking:** every public service and website, what each holds and how to reach a person,
  then the [ranking](modernizing-a-site.md#how-we-choose-the-next-site) of what to modernize.
- **For each site:** its top 20 tasks, and the before and after timing with real people.
- **Always:** talk to residents, watch what people search for and don't find, refresh the ranking.

**Map done when** five residents each find the right official site for 8 of 10 needs in under 30
seconds, every link works, and the owner has picked the first sites.

## Hub

The front door, and everything the site teams share, so nobody builds it twice.

- **0.1 Foundation:** builds, checks accessibility and publishes on every merge. *Done when* a merged
  change is live without manual steps.
- **0.2 Front door:** the map, organized by need ("My water bill", "A permit") with search; **who serves
  you**; and the shared design: colors, type, page layouts, contact and step-by-step blocks. *Done when* a site team
  can make a finished page without new design work.
  - **Who serves you:** a Danville mailing address can be on county land, and San Ramon's water and sewer are
    split between agencies. First you pick your town or area and see who handles permits, water, sewer, garbage and
    the rest. Where one area has two possible agencies, it says so and links to both. Typing an exact address
    comes later, if public boundary data allows it. We would never store the address.
- **0.3 Just ask:** answers only from our modernized pages, shows its sources, and says "I don't know,
  call this number". *Done when* it passes 100 real questions with no wrong rule, date or fee, and has
  a monthly spending limit.
- **0.4 What's on:** town, library and city events on one page, plus a few picks for San Francisco,
  Napa and Sausalito. *Done when* it refreshes daily without help for two weeks and a hand check of 30
  events finds no mistakes.

## Sites

Each site team takes one website through [the method](modernizing-a-site.md). Taking stock, finding
the top tasks, the new structure and the rewriting need nothing from other teams, so two or three
sites can move at once. Only the last part, building the pages, uses the hub's shared design.

**Done when** people finish the same ten tasks at least twice as fast as on the original, every rule
links to its source, and an accessibility check passes.

After 1.0 the team keeps the site right for a month, then hands it to the source steward and takes
the next one on the list. We offer the result to the owner ([how](volunteering.md)).

## Jobs

Combines the sites around what people need to get done. The list is in the [use cases](use-cases.md).

- **[Follow my kid's school](use-cases.md#1-follow-my-kids-school):** pick your schools once, with no
  account. *Done when* a parent answers "is there school on Friday?" in ten seconds, and every date
  matches the district's PDF in an automated test.
- **[Build or renovate](use-cases.md#2-build-or-renovate):** the approvals your project needs, in
  order. A kitchen or bathroom first. *Done when* two people who have renovated here, one of them a
  contractor, find nothing missing or wrong.

## How we decide what is next

- The owner sets the order and picks the sites. Anyone can argue for a change in an issue.
- **One active release per team.** The next starts when the active one's first version is live and what it
  builds on is live. Checking with people goes on beside it.
- **Two site teams first, a third when reviews keep up.** More teams than the owner can follow is
  slower, not faster.
- If a first version runs late, we cut scope before moving the date. We never cut the check against the source.
- **People are asked early.** Requests to residents, the town and the district go out as soon as the owner approves
  them, so the waiting happens while we build.
