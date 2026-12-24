// Small parts every page uses: icons, tiles, phone numbers, "who says so", the scene at the top and the footer.
import { CHECKED, SOURCES } from "./data.js";
import { state, town } from "./state.js";
import { daysTo, moment, plain, short } from "./today.js";
import { sunAndMoon } from "./sky.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const and = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
export const capital = (s) => s[0].toUpperCase() + s.slice(1);

/** A line drawing from art/icons.svg, in the color of the text beside it. */
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
/** One of the tiny posters in art/tiles.svg. Always beside words, never instead of them. */
export const tile = (name) => `<svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="#tile-${name}"/></svg>`;

// ---------- Links, numbers and sources ----------
/** Official pages open in the same tab, so Back leads home. Only a page that sits inside another one needs a new tab. */
export const TAB = globalThis.top === globalThis.self ? "" : ' target="_blank" rel="noopener"';
export const out = (key, words, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${SOURCES[key][1]}"${TAB}>${words}</a>`;
export const dial = (tel) => (tel.length === 3 ? `tel:${tel}` : "tel:+1" + tel.replace(/\D/g, "").slice(-10));   // 911 and 988 stay as they are
/** who: read out with the number, so a list of numbers makes sense by ear. */
export const phone = (tel, who = "") => `<a class="num" href="${dial(tel)}"${who ? ` aria-label="${who}, ${tel}"` : ""}>${tel}</a>`;
const named = (key) => out(key, SOURCES[key][0]);
/** The day we checked, with the year once it isn't this year: "Dec 23" would look new again every December. */
export const checked = (say = short) => say(CHECKED) + (CHECKED.slice(0, 4) === state.day.slice(0, 4) ? "" : `, ${CHECKED.slice(0, 4)}`);
/** "Danville Permit Center, checked Dec 23": every fact on the site ends in one of these. */
export const receipt = (keys) => `<p class="receipt">${icon("source")}<span>${[].concat(keys).map(named).join(", ")}. Checked ${checked()}</span></p>`;
/** The same, folded away under the answer at the top of a page. It holds every source the page names. */
export function sources(keys) {
  const all = [...new Set(keys)], official = all.some((k) => SOURCES[k][0].includes("private copy")) ? "" : "official ";
  return `<details class="sources"><summary>${icon("source")}<span>${all.length} ${official}${all.length === 1 ? "source" : "sources"}, checked ${checked()}</span><span class="turn">${icon("down")}</span></summary>
    <ul>${all.map((k) => `<li>${named(k)}</li>`).join("")}</ul></details>`;
}
/** Dashed always means "we don't know this for sure". */
export const unknown = (html) => `<div class="unknown">${icon("ask")}<p>${html}</p></div>`;
/** Under the answer of every page with facts, when nobody has checked them for more than 90 days. */
export const stale = () => (daysTo(CHECKED, state.day) > 90 ? unknown(`We last checked this on ${checked(plain)}, so it may have changed. Open the official page before you count on it.`) : "");

// ---------- The scene every page starts with ----------
const drawings = {};
/** Puts a drawing in the page: at once if we have it, otherwise when it arrives. The words never wait for it. */
export function draw(el, name) {
  if (typeof drawings[name] === "string") { el.innerHTML = drawings[name]; return; }
  (drawings[name] ??= fetch(name).then((r) => r.text()).then((svg) => (drawings[name] = svg))).then((svg) => { if (el.isConnected) el.innerHTML = svg; });
}

const mark = `<svg class="mark" viewBox="0 0 38 38" aria-hidden="true"><use href="#mark"/></svg>`;
/** The places to go, in the order people need them. The front page shows them as posters. */
export const NAV = [["#school", "School"], ["#kitchen", "Home projects"], ["#who", "Who to call"], ["#ask", "Ask"]];
const top = (current) => `<div class="wrap top">
  <a class="brand" href="#today">${mark}<span><b>Danville Hub</b><small>Unofficial<span class="by">, by neighbors</span></small></span></a>
  <nav aria-label="Main">${NAV.slice(0, 3).map(([href, name]) => `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>
  ${current === "#ask" ? "" : `<button class="chip search" data-open="search">${icon("search")}Search or ask</button>`}
  <button class="chip" data-open="places" aria-label="Your town: ${town().name}. Change it">${town().name}${icon("down")}</button>
</div>`;

// The sun and moon, only when they are really in this view. High ones show on wide screens, beside the words.
function orbs() {
  const [left, across, eye, up] = town().view, { sun, moon } = sunAndMoon(moment(state.day, state.hour));
  const draw = (name, { az, alt }, shape) => {
    const x = (az - left) / across, y = (420 - eye + alt * up) / 420;
    if (alt < -1 || x < 0.02 || x > 0.97 || y > 2.3 || (y > 1 && x < 0.8)) return "";
    return `<svg class="orb ${name}${y > 1 ? " high" : ""}" viewBox="-10 -10 20 20" style="--x:${x.toFixed(3)};--y:${y.toFixed(3)}">${shape}</svg>`;
  };
  const r = (Math.abs(1 - 2 * moon.lit) * 10).toFixed(2), bulge = moon.lit > 0.5 ? 1 : 0;
  const lit = `<path d="M0-10A10 10 0 0 1 0 10A${r} 10 0 0 ${bulge} 0-10z" transform="rotate(${(moon.turn - 90).toFixed()})"/>`;
  return draw("sun", sun, '<circle r="10"/>') + (moon.lit > 0.03 ? draw("moon", moon, lit) : "");
}
/** kind: "home" is tall with the summit named; "low" is for every other page, with the poster of its topic. */
export const scene = (kind, current, inner, poster) => `<header class="scene ${kind}">${top(current)}
  <div class="wrap hello">${poster ? tile(poster).replace("tile", "tile poster") : ""}${inner}${current === "#about" ? "" : stale()}</div>
  <div class="view" style="--px:${town().px};--py:${town().py}">${kind === "home" ? `<div aria-hidden="true">${orbs()}</div>` : ""}<div class="hills" aria-hidden="true" data-drawing="skylines/${town().drawing}.svg"></div>${kind === "home" ? `<span class="peak">Mount Diablo</span>` : ""}</div>
</header>`;
export const crumb = (href, name) => `<a class="crumb" href="${href}">${icon("back")}${name}</a>`;

/** Said the same way everywhere: who wrote this, and what to do about it. */
export const AI = "AI reads the official pages and puts them in plain words. It can be wrong, so every answer links to its page. Open it before you count on it.";
export const foot = () => `<footer class="foot"><div class="wrap cols">
  <div><h2>Made by neighbors, not by the town</h2>
    <p>Danville Hub is an unofficial volunteer site. ${AI}</p>
    <p><button class="btn quiet" data-open="report">Report a mistake</button></p></div>
  <div><h2>That’s your real view</h2>
    <p>The hills are Mount Diablo as you see it from ${town().name === "Near Danville" ? "Danville" : town().name}, worked out from public elevation maps and drawn about twice as tall, so they show on a phone. They turn green after the rains and gold in summer. The sky follows the sun, and when the moon is in view, it’s in the right place too.</p>
    <p class="small soft">Terrain: 3DEP data courtesy of the U.S. Geological Survey, by way of Terrain Tiles.</p></div>
  <nav aria-label="All pages"><ul>${[["#today", "Today"], ...NAV, ["#about", "About this site"]].map(([href, name]) => `<li><a href="${href}">${name}</a></li>`).join("")}</ul></nav>
</div></footer>`;
