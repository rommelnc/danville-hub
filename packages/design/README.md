# The shared look

What every page of Danville Hub is made of. **Why** it looks this way, and what goes on each kind of page,
is in [Look and feel](../../docs/design/look-and-feel.md).

## See it

```sh
python3 -m http.server 8123 -d packages/design
```

Open <http://localhost:8123>. The gray bar changes the day and the light. It isn't part of the design.

## What is here

| File | Holds |
|---|---|
| `tokens.css` | Colors, sizes, fonts, the seasons and the light. Change a color here and nowhere else |
| `design.css` | The blocks, one section each. Needs `tokens.css` first |
| `fonts/` | Two typefaces, cut down to the letters we use, with their licenses |
| `skylines/` | The view of Mount Diablo from each town. Colors come from the tokens |
| `art/` | The tiles, and the house on the front page |
| `tools/skyline.py` | Draws a town's view from public elevation maps |
| `preview/` | The clickable preview: plain scripts, no build. A reference, not the site's code |
| `test/` | What must stay true: words, search, contrast, sources, weight |

**The preview's facts are samples,** read on December 23, 2026. A site takes its facts from its own checked
files.

## Use it in a site

```astro
---
import '@danville-hub/design/tokens.css';
import '@danville-hub/design/design.css';
---
<html lang="en" data-season="green" data-sky="day">
```

`data-season` is `green`, `turning`, `gold` or `rain`. `data-sky` is `morning`, `day`, `evening`, and in the
dark `dusk` or `night`. `seasonOf` and `skyOf` in `preview/today.js` choose them. Leave out `data-theme`
unless the reader picked light or dark.

Put `art/tiles.svg` in the page once, hidden, and the town's skyline inside `.hills`. Both have to be part
of the page, not an `<img>`, or the colors can't reach them.

### The top of a page

```html
<header class="scene low">
  <!-- .wrap.top: the name, "Unofficial", main links, search, town -->
  <div class="wrap hello">
    <svg class="tile poster" viewBox="0 0 44 44" aria-hidden="true"><use href="#tile-kitchen"/></svg>
    <a class="crumb" href="/danville/">Today</a>
    <div class="say">
      <h1>Yes, <b>a kitchen remodel needs a permit</b> in Danville.</h1>
      <p>If nothing moves, it costs <b>$797</b>, plus small fees.</p>
    </div>
    <details class="sources">
      <summary><span>2 official sources, checked Dec 23</span></summary>
      <ul><li><a href="…">Danville Permit Center</a></li></ul>
    </details>
  </div>
  <div class="view" style="--px:.655;--py:.233"><div class="hills" aria-hidden="true"><!-- the skyline --></div></div>
</header>
```

`--px` and `--py` say where the summit is in that town's drawing. They are in `TOWNS`, in `preview/data.js`.

### A step

```html
<ol class="route">
  <li>
    <button class="stop" aria-pressed="false" aria-label="Step 1, Call the town: mark as done">1</button>
    <div>
      <p class="first">Do this first</p>
      <h3>Call the town before you pay for anything</h3>
      <p class="org">Town of Danville, Building</p>
      <div class="facts"><span class="fact">Fri 7:30 to 1</span></div>
      <p>One call can save you a round of drawings. Ask them:</p>
      <ul class="speech"><li>Nothing moves in my kitchen. Does that count as like-for-like?</li></ul>
      <p class="do"><a class="btn" href="tel:+19253143330">(925) 314-3330</a></p>
      <p class="receipt"><span><a href="…">Danville Permit Center</a>. Checked Dec 23</span></p>
    </div>
  </li>
</ol>
```

Add `maybe` to a step that may not apply, and `done` to one that is finished.

### An office

```html
<ul class="calls">
  <li>
    <svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="#tile-water"/></svg>
    <div class="who">
      <p class="org">Water</p>
      <p class="soft"><a href="…">EBMUD</a></p>
      <p class="state shut">Closed until Monday</p>
    </div>
    <p class="reach"><a class="num" href="tel:+18664032683" aria-label="Water, 1-866-403-2683">1-866-403-2683</a></p>
  </li>
</ul>
```

### Not sure

```html
<div class="unknown"><!-- icon --><p>The town's checklist says something else. Get their answer when you call.</p></div>
```

## Where the rules live

The site teams rebuild these in TypeScript. The tests come along.

| Rule | In the preview |
|---|---|
| What is different today, and how to say it | `today.js` |
| Matching words, typing mistakes, "the closest" | `words.js`, `search.js` |
| When to show 911, 988 or PG&E | `alerts.js` |
| Dates people type | `dates.js` |
| Where the sun and moon are | `sky.js` |
| Going back, sheets, the bar that follows you | `app.js` |
| Icons (24 by 24, lines 2 wide), links, phone numbers, receipts | `parts.js` |
| What a kitchen project needs | `kitchen.js`, `plan.js` |

## Change it

- **A color:** in `tokens.css`, for light and dark. The dark colors are there twice: for people who choose
  dark, and for devices set to dark. The tests check that both match and that every pair can be read.
- **A tile:** 44 by 44, flat shapes, colors already in `art/tiles.svg`. Ask the designer.
- **A town's view:** add it to `TOWNS` in `tools/skyline.py`, then `python3 tools/skyline.py <town>`. It
  prints where the summit is. `tall` is how much the heights are stretched, about 2. It needs numpy, scipy,
  pillow and `potrace`.
- **A phrase search got wrong:** add it to `test/phrases.json` with what people should see first, then fix
  the search.

## Licenses

The code is [MIT](../../LICENSE). The fonts are under the SIL Open Font License, included in `fonts/`. The
views are drawn from Terrain Tiles, which for this valley hold 3DEP data from the U.S. Geological Survey.
Using it means [giving credit](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), so the
footer does.
