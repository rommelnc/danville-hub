# Sources

**Checked:** 2026-12-23. Some pages were read from a saved copy a few weeks old, so each fact is
checked again before it is published.

## The rules

1. **Public pages only.** Nothing behind a login.
2. **Respect robots rules and terms.** If a site says no, we ask its owner or enter facts by hand.
3. **Facts and a link.** Title, date, place and a link. No copied articles, images or reviews.
4. **Be gentle.** Read each source at most once a day unless its owner allows more, with an honest
   user agent that links to this repository.
5. **Every entry keeps** its source, its link and when it was last read.
6. **Take it down when asked**, first and without argument.

## What we found

| Source | Holds | How we could read it | For | State |
|---|---|---| --- |---|
| [District instructional calendar](https://www.srvusd.net/District/Instructional-Calendar/index.html) | School year dates, 2026-27 to 2028-29 | PDFs, a few a year. Enter by hand, then test against the PDF. The site that holds them publishes no robots rules: its `robots.txt` is refused (read 2026-12-23) | Schools | Readable |
| [Town noise ordinance](https://www.danville.ca.gov/DocumentCenter/View/3946/Noise-Ordinance-PDF?bidId=) and [municipal code](https://codelibrary.amlegal.com/codes/danvilleca/latest/danville_ca/0-0-0-1377) | Noise hours, permits | By hand | Town | Readable. The code's site notes it may lag new laws |
| [Town Permit Center](https://danville.ca.gov/498/Commercial) and [questions](https://danville.ca.gov/m/faq?cat=32) | Permits, checklists, hours | By hand | Town, building | Readable |
| [Town website](https://www.danville.ca.gov/) | About 320 pages; permit forms and guides | Pages, one every 10 seconds. Its [robots.txt](https://www.danville.ca.gov/robots.txt) closes search and calendar feeds to every robot. For AI readers it names, it also closes the calendar, news, bids and questions. See [the list](../sites/town/README.md) | Town, building | Readable, except the closed areas |
| [City of San Ramon](https://www.sanramon.ca.gov/our_city/permit_center) | Permit desk, forms, fees | Pages. Its [robots.txt](https://www.sanramon.ca.gov/robots.txt/Default.aspx) closes search and some services (read 2026-12-24) | San Ramon, building | Readable, except the closed areas |
| [Central San](https://www.centralsan.org/) (sewer) | Stamp for plans, times | Its [robots.txt](https://www.centralsan.org/robots.txt) closes the whole site to the AI crawlers it names. Among them are ClaudeBot, Claude-Web, anthropic-ai, GPTBot, Google-Extended and CCBot (read 2026-12-24) | Building | **Needs the district's permission.** Link only |
| [Fire district](https://www.firedepartment.org/) | Plan reviews, times | It refuses automated readers, even for its robots rules (tried 2026-12-24) | Building | **Needs the district's permission.** Link only |
| [Contra Costa County](https://www.contracosta.ca.gov/) | Permits for homes on county land | Its security service blocks us (tried 2026-12-24) | Building | **Needs the county's permission.** Link only |
| HOA records: state filings, county recorder | Contacts, main rules | By hand; links | Building | To test |
| [District A-Z](https://www.srvusd.net/A-Z/) | 36 school sites, bell schedules, menus | Links, by hand | Schools | Readable |
| [District website](https://www.srvusd.net/) | About 300 pages; bell schedules for every school | Pages. It publishes no robots rules: [robots.txt](https://www.srvusd.net/robots.txt) is "not found" (read 2026-12-23). Read slowly, one page every 5 seconds. See [the list](../sites/schools/README.md) | Schools | Readable |
| School sites | Minimum days and school events. The district says some minimum days are only on school sites | Pages. None of the 36 publishes robots rules: each `robots.txt` is "not found" (read 2026-12-23). All have a calendar page with a Google Calendar in it; of the pages we read, three give minimum days in their text. [School by school](../sites/schools/README.md#school-by-school) | Schools | Pages readable. **Calendar events are closed to us:** Google's [robots.txt](https://calendar.google.com/robots.txt) allows only its front page (read 2026-12-23). A person can look, or the district can tell us |
| ParentSquare public widgets | District and school announcements | The one school widget we tried disallows automated reading | — | **Needs the district's permission.** Link only |
| [Town of Danville calendars](https://danville.ca.gov/iCalendar.aspx) | 9 calendars: community, recreation, arts, meetings, volunteer and more | Calendar feeds that residents may subscribe to, but the site's robots rules ask automated readers to stay out | Events | **Needs the town's permission.** In one test read, Main and Meetings had 41 upcoming entries each and Recreation 9; Community Events had none after 2019 |
| [City of Dublin calendars](https://dublin.ca.gov/iCalendar.aspx) | 17 calendars | Calendar feeds, same format as Danville's | Events | Check its robots rules first |
| [Danville Library events](https://ccclib.org/about-danville-library/) | Storytimes, classes | Event pages; no feed link seen | Events | To test, or ask the library |
| San Ramon, Pleasanton, Walnut Creek | City events | Not known yet | Events | To research |
| [National Weather Service](https://www.weather.gov/documentation/services-web-alerts) | Active alerts | Public interface; at most one request every 30 seconds | Later | Documented |
| [County warning system](https://cchealth.org/health-and-safety-information/hazmat-programs/community-warning-system) | Emergencies | Link to its sign-up | Later | Link only |
| OpenStreetMap | Restaurants, parks | Open data, with attribution | Later | To test coverage |
| [County food inspections](https://cchealth.org/health-and-safety-information/restaurant-inspections) | Inspection results | Search page; no download seen | Later | Link only |
| Google Places | Hours, ratings, reviews | [Terms](https://developers.google.com/maps/documentation/places/web-service/policies) forbid storing most content | — | Not used as a data source |

## Already out there

Local news sites, Patch, Eventbrite and general event sites cover parts of this. None that we saw
puts school dates, town information and events together. We link to them where they are the best
answer.
