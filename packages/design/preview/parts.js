// Small parts every page uses: icons, tiles, phone numbers, "who says so", the scene at the top and the footer.
import { CHECKED, SOURCES } from "./data.js";
import { state, town } from "./state.js";
import { moment, short } from "./today.js";
import { sunAndMoon } from "./sky.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const and = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
export const capital = (s) => s[0].toUpperCase() + s.slice(1);

const paths = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', down: '<path d="m6 9 6 6 6-6"/>', go: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H4m6 6-6-6 6-6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  source: '<path d="M6 3h9l4 4v14H6z"/><path d="m9 13.5 2.2 2.2 4.3-4.7"/>', ask: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.6 3"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.9c-.7.3-1 .8-1 1.5"/><path d="M12 16.6v.1"/>',
  out: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>', phone: '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>', copy: '<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>',
  mail: '<path d="M3 6h18v12H3z"/><path d="m3.5 6.5 8.5 7 8.5-7"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
/** One of the tiny posters in art/tiles.svg. Always beside words, never instead of them. */
export const tile = (name) => `<svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="#tile-${name}"/></svg>`;

// ---------- Links, numbers and sources ----------
export const out = (key, words, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${SOURCES[key][1]}" target="_blank" rel="noopener">${words}</a>`;
export const dial = (tel) => "tel:+1" + tel.replace(/\D/g, "").slice(-10);
/** who: read out with the number, so a list of numbers makes sense by ear. */
export const phone = (tel, who = "") => `<a class="num" href="${dial(tel)}"${who ? ` aria-label="${who}, ${tel}"` : ""}>${tel}</a>`;
const named = (key) => out(key, SOURCES[key][0]);
/** "Danville Permit Center, checked Dec 23": every fact on the site ends in one of these. */
export const receipt = (keys) => `<p class="receipt">${icon("source")}<span>${[].concat(keys).map(named).join(", ")}. Checked ${short(CHECKED)}</span></p>`;
/** The same, folded away under the answer at the top of a page. */
export function sources(keys) {
  const all = [...new Set(keys)];
  return `<details class="sources"><summary>${icon("source")}<span>${all.length} official ${all.length === 1 ? "source" : "sources"}, checked ${short(CHECKED)}</span><span class="turn">${icon("down")}</span></summary>
    <ul>${all.map((k) => `<li>${named(k)}</li>`).join("")}</ul></details>`;
}
/** Dashed always means "we don't know this for sure". */
export const unknown = (html) => `<div class="unknown">${icon("ask")}<p>${html}</p></div>`;

// ---------- The scene every page starts with ----------
const drawings = {};
/** Puts a drawing in the page: at once if we have it, otherwise when it arrives. The words never wait for it. */
export function draw(el, name) {
  if (typeof drawings[name] === "string") { el.innerHTML = drawings[name]; return; }
  (drawings[name] ??= fetch(name).then((r) => r.text()).then((svg) => (drawings[name] = svg))).then((svg) => { if (el.isConnected) el.innerHTML = svg; });
}

const mark = `<svg class="mark" viewBox="0 0 38 38" aria-hidden="true"><rect width="38" height="38" fill="var(--sky)"/><path fill="var(--land-11)" d="M0 26l9-6 4 1 9-10 4 3 5 7 7 5v12H0z"/><path fill="var(--land-13)" d="M22 11l4 3 5 7-6 2-4-5z"/><path fill="var(--land-31)" d="M0 29l10-4 12 5 16-4v12H0z"/></svg>`;
/** The places to go, in the order people need them. The front page shows them as posters. */
export const NAV = [["#school", "School"], ["#kitchen", "Home projects"], ["#who", "Who to call"], ["#ask", "Ask"]];
const top = (current) => `<div class="wrap top">
  <a class="brand" href="#today">${mark}<span><b>Danville Hub</b><small>Unofficial<span class="by">, by neighbors</span></small></span></a>
  <nav aria-label="Main">${NAV.slice(0, 3).map(([href, name]) => `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>
  <button class="chip search" data-open="search">${icon("search")}Search or ask</button>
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
  const lit = `<path d="M0-10A10 10 0 0 1 0 10A${r} 10 0 0 ${bulge} 0-10z"${moon.growing ? "" : ' transform="scale(-1 1)"'}/>`;
  return draw("sun", sun, '<circle r="10"/>') + (moon.lit > 0.03 ? draw("moon", moon, lit) : "");
}
/** kind: "home" is tall with the summit named; "low" is for every other page, with the poster of its topic. */
export const scene = (kind, current, inner, poster) => `<header class="scene ${kind}">${top(current)}
  <div class="wrap hello">${poster ? tile(poster).replace("tile", "tile poster") : ""}${inner}</div>
  <div class="view" style="--px:${town().px};--py:${town().py}">${kind === "home" ? `<div class="orbs" aria-hidden="true">${orbs()}</div>` : ""}<div class="hills" aria-hidden="true" data-drawing="skylines/${town().drawing}.svg"></div>${kind === "home" ? `<span class="peak">Mount Diablo</span>` : ""}</div>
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
