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
    B --> Q
```

*Latest by* is a limit and an estimate, not a promise.

| Sub-project | Release | What people get | Waits for | Latest by |
|---|---|---|---|---|
| **Research** | [Map and ranking](#research) | Where to find what; the first two or three sites chosen | — | Mid-January 2027 |
| **Hub** | [0.1 Foundation](#hub) | An empty site that publishes itself | — | Mid-January 2027 |
| **Hub** | [0.2 Front door](#hub) | The map, searchable; who serves you, by where you live; the shared design | Map, 0.1 | Mid-February 2027 |
| **Town** | [1.0](#sites) | The Town of Danville's permits and home projects, modernized | Map | End of March 2027 |
| **Schools** | [1.0](#sites) | The district and its 36 school sites: calendar, where to find things, a page per school | Map | End of April 2027 |
| **Hub** | [0.3 Just ask](#hub) | Questions in your own words | Town | End of May 2027 |
| **San Ramon** | [1.0](#sites) | The city's permits and home projects, then who serves which area | Map; Town's page design | End of June 2027 |
| **Jobs** | [Follow my kid's school](#jobs) | School dates and what is going on, in one place | Schools | End of June 2027 |
| **Jobs** | [Build or renovate](#jobs) | Every approval: HOA, agencies, school fee, town | Town | Mid-August 2027 |
| **Hub** | [0.4 What's on](#hub) | Events, from downtown to Napa | Calendar permissions | End of October 2027 |

**Now:** Research and Hub 0.1. **Next:** Schools and Town start together, then San Ramon. The owner
confirmed all three on 2026-12-23. San Ramon starts by listing its content, and designs its pages after Danville's permit pages settle, so
two teams don't invent the same thing twice. The [site map](site-map.md) covers the whole San Ramon Valley and
gives the reasons for these three picks.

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
- **One active release per team.** The next starts when the active one ships and what it waits for is
  done.
- **Two site teams first, a third when reviews keep up.** More teams than the owner can follow is
  slower, not faster.
- If a release runs past its limit, we cut scope before moving the date.
