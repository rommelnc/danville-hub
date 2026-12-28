# The shared look

What every page of Danville Hub is made of. **Why** it looks this way, and what goes on each kind of page,
is in [Look and feel](../../docs/design/look-and-feel.md).

## See it

```sh
python3 -m http.server 8123 -d packages/design
```

| Open | To see |
|---|---|
| <http://localhost:8123> | The clickable preview. The gray bar changes the day and the light. It isn't part of the design |
| <http://localhost:8123/examples/front.html> | A finished front page |
| <http://localhost:8123/examples/topic.html> | A finished guide |
| <http://localhost:8123/examples/lookup.html> | A finished page to look things up in, with rows that open |
| <http://localhost:8123/examples/list.html> | A finished list |
| <http://localhost:8123/examples/place.html> | A finished page about one place |
| <http://localhost:8123/examples/device.html> | The finished page about what this device remembers |

## Make a page

1. **Copy the finished page closest to yours** from `examples/`. They are plain HTML and work with no
   scripts. The comments say what each part is, with the numbers used in [Look and
   feel](../../docs/design/look-and-feel.md), and what a script may add. Links to pages that aren't finished
   yet go to the preview.
2. **Put in your own facts,** from your site's checked files. The ones here are samples, read on December
   23, 2026.
3. **Need another block?** Find it below, open that page of the preview, and copy its markup from the
   browser. Every class is in `design.css`.
4. **Print it,** then once more at 125%, for people who can't read small print. Look at where each sheet ends. Menus and
   buttons that only lead to another page stay off the paper by themselves. Give the class `no-print` to any other line or
   part of the page that is nothing but links.
5. **Go through the list** at the end of Look and feel, then ask the designer for a review.

**Rows that open** work with no script. This one opens the row that an address such as `#fence` points to, also when
someone closes it and follows the same link again:

```js
const openRow = () => document.getElementById(location.hash.slice(1))?.querySelector(':scope > details')?.setAttribute('open', '');
addEventListener('hashchange', openRow);
addEventListener('click', (event) => { if (event.target.closest('a')?.hash === location.hash) openRow(); });
openRow();
```

**The sheet that picks a town** is on the front page: copy its markup from `hub/src/front/FrontPage.astro` and its
script from `live.ts`, beside it. Links to `#towns` open it. Back and its X close it, with or without scripts. Escape
and a tap beside it need the script.

| Block | Classes | See it in the preview |
|---|---|---|
| Ticks that change the answer, with a drawing and how the waits add up | `print`, `ticks`, `verdict`, `sums`, `lanes` | `#kitchen` |
| The bar that follows you while you tick or pick | `live` | `#kitchen`, `#school` |
| A calendar with its key | `pick`, `switch`, `key`, `year`, `d`, `offs` | `#school` |
| An answer, and other questions | `reply`, `withside`, `jobs` | `#ask-hoa` |
| Not written for this town | `elsewhere` | `#kitchen`, with San Ramon picked |
| Search and its help cards | `sheet`, `sos`, `loud`, `hit`, `urgent`, `care` | "Search or ask" |
| Town list, menu, report | `places` | The town's name, "Menu", "Report a mistake" |

## What is here

| File | Holds |
|---|---|
| `tokens.css` | Colors, sizes, fonts, the seasons and the light. Change a color here and nowhere else |
| `design.css` | The blocks. Needs `tokens.css` first |
| `examples/` | Six finished pages to copy from |
| `fonts/` | Two typefaces, cut down to the letters we use, with their licenses |
| `skylines/` | The view of Mount Diablo from each town. Colors come from the tokens |
| `art/` | `tiles.svg`: the small posters. `icons.svg`: line drawings and the mark. `home.svg`: the house on the front page. `favicon.svg`: the browser tab. `touch-icon.png`: the Home Screen, 180 by 180 pixels with square corners, drawn from `touch-icon.svg`. `share.png`: what a shared link shows |
| `astro/` | Parts for Astro pages: `Icon`, `Tile`, each town's view, and the season and sky for the hour |
| `tools/skyline.py` | Draws a town's view from public elevation maps |
| `preview/` | The clickable preview: plain scripts, no build. A reference, not the site's code |
| `test/` | What must stay true: words, search, contrast, links, phone numbers, sources, weight. `screen.test.ts` opens the finished pages in a browser: large text, high contrast, paper |

**The preview is frozen** at what the official pages said on December 23, 2026. Nobody updates it, and no
site reads from it. Once a page is live, look there for how it should be, not at the preview. When a site team
rebuilds one of its rules, that rule's tests move with it. The search rules are rebuilt in
[`packages/search`](../search/src/search.ts): they must pass this `test/phrases.json` too, and new phrases go in
their own list.

**The tests can't tell if a fact is right.** Every phone number is written once, in `preview/data.js`, and
the finished front page and school page have to say what the preview works out from it. So a slip in a copy
gets caught. A wrong fact in `data.js`, or in the steps of a guide, doesn't. That takes a person, or the
source steward, with the official page open.

## Use it in a site

In the hub, `hub/src/layouts/Page.astro` already does all of this: it sets the season and the sky, and brings the
top bar, view, footer and phone bar. Use `astro/Icon.astro` and `astro/Tile.astro` for drawings. For anything
else, this is how the files are brought in:

```astro
---
import '@danville-hub/design/tokens.css';
import '@danville-hub/design/design.css';
import tiles from '@danville-hub/design/art/tiles.svg?url&no-inline';
import icons from '@danville-hub/design/art/icons.svg?url&no-inline';
import view from '@danville-hub/design/skylines/danville.svg?url&no-inline';
---
<html lang="en" data-season="green">
…
<svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href={`${tiles}#tile-kitchen`} /></svg>
```

- **Keep `&no-inline`.** Without it the build turns small files into `data:` addresses, which browsers don't
  draw with `<use>`.
- **Never use `<img>` for a tile, an icon or a view.** The colors couldn't reach it. `favicon.svg`,
  `touch-icon.png` and `share.png` carry their own.
- **Tried in Chromium only.** Look at the drawings in Safari and Firefox before the front page goes live. If
  one doesn't show them, put the file's contents in the page, hidden, and point to `#tile-kitchen` alone.

**Season and light.** `data-season` is `green`, `turning`, `gold` or `rain`. `data-sky` is `morning`, `day`,
`evening`, and in the dark `dusk` or `night`. `seasonOf` and `skyOf` in `preview/today.js` choose them. The
build sets the season and a script sets the sky. Without `data-sky` it's day, or night on a device set to
dark. Set `data-theme` to `light` or `dark` only when the reader picked one.

**The view.** `--px` and `--py`, on `.view`, say where the summit is in that town's drawing. They are in
`TOWNS`, in `preview/data.js`. The `view` numbers beside them place the sun and the moon.

## Where the rules live

The site teams rebuild these in TypeScript. The tests come along.

| Rule | In the preview |
|---|---|
| What is different today, how to say it, and what to say when we don't know | `today.js` |
| Matching words, typing mistakes, "the closest" | `words.js`, `search.js` |
| When to show 911, 988, Poison Help, the abuse hotlines or PG&E | `alerts.js` |
| Dates people type | `dates.js` |
| Where the sun and the moon are | `sky.js` |
| Going back, sheets, the bar that follows you | `app.js` |
| Links, phone numbers, receipts, the 90-day box | `parts.js` |
| What a kitchen project needs | `kitchen.js`, `plan.js` |

## Change it

- **A color:** in `tokens.css`, for light and dark. The dark rules are there twice: for people who choose
  dark, and for devices set to dark. The tests check that both are the same and that every pair can be read.
- **A tile:** 44 by 44, flat shapes, colors already in `art/tiles.svg`. Ask the designer.
- **An icon:** 24 by 24, lines 2 wide, in `art/icons.svg`.
- **A town's view:** add it to `TOWNS` in `tools/skyline.py`, then `python3 tools/skyline.py <town>`. It
  prints the `px`, `py` and `view` numbers that go in `TOWNS`, in `preview/data.js`. `tall` is how much the
  heights are stretched, about 2. It needs numpy, scipy, pillow and `potrace`.
- **A phrase search got wrong:** add it to `test/phrases.json` with what people should see first, then fix
  the search.

## Licenses

The code is [MIT](../../LICENSE). The fonts are under the SIL Open Font License, included in `fonts/`. The
views are drawn from Terrain Tiles, which for this valley hold 3DEP data from the U.S. Geological Survey.
Using it means [giving credit](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), so the
footer does.
