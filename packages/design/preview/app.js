// The clickable preview of the design. It shows how the parts fit together; the live sites are built in Astro.
// This file: addresses, going back, light and dark, the sheets, and what happens when you tap something.
import { TOWNS } from "./data.js";
import { forget, real, remember, state, town } from "./state.js";
import * as T from "./today.js";
import { $, $$, NAV, draw, esc, foot, icon, out } from "./parts.js";
import { pageHome, sentence, twoWeeks } from "./home.js";
import { drawKitchen, pageKitchen } from "./kitchen.js";
import { askDay, pageOneSchool, pageSchool } from "./school.js";
import { pageWho } from "./who.js";
import { pageAsk, search, searchSheet } from "./search.js";
import { drawKept, pageAbout } from "./about.js";

const root = document.documentElement, dock = $(".dock"), live = $("#live");
const calm = matchMedia("(prefers-reduced-motion: reduce)"), darkDevice = matchMedia("(prefers-color-scheme: dark)");

// ---------- Light, dark and the season ----------
let host = root.dataset.theme ?? "";   // a page that embeds the preview may choose light or dark for us
function light() {
  const theme = state.theme || host, dark = theme ? theme === "dark" : darkDevice.matches;
  if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
  root.dataset.season = T.seasonOf(state.day);
  root.dataset.sky = T.skyOf(state.day, state.hour, dark);
}
darkDevice.addEventListener("change", light);
new MutationObserver(() => { const now = root.dataset.theme ?? ""; if (now !== (state.theme || host)) { host = now; light(); } }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

// ---------- Pages ----------
const PAGES = { today: pageHome, kitchen: pageKitchen, school: pageSchool, "alamo-elementary": pageOneSchool, who: pageWho, ask: pageAsk, about: pageAbout };
function where() {
  const hash = location.hash.slice(1), name = Object.keys(PAGES).find((p) => hash === p || hash.startsWith(p + "-")) ?? "today";
  return { name, rest: hash.slice(name.length + 1) };
}
let shown = "";   // the page and town on screen, so the hills only rise when they change

/** to: how far down to be. focus: move the reader to the headline. glide: let the old page flow into the new one. */
function render({ to = 0, focus = false, glide = false } = {}) {
  const { name, rest } = where(), now = `${name} ${state.town}`, still = shown === now;
  const paint = () => {
    light();
    const page = PAGES[name](rest);
    document.title = page.title === "Danville Hub" ? page.title : `${page.title} · Danville Hub`;
    $("#page").innerHTML = page.body;
    $("#foot").innerHTML = foot();
    $(".hills").classList.toggle("still", still || glide);
    for (const el of $$("[data-drawing]")) draw(el, el.dataset.drawing);
    page.after?.();
    follow(page.live);
    clearSky();
    scrollTo({ top: to, behavior: "instant" });
    if (focus) headline();
  };
  shown = now;
  if (glide && document.startViewTransition && !calm.matches) return document.startViewTransition(paint).updateCallbackDone;
  paint();
  return Promise.resolve();
}
/** The sun or the moon never sits behind words, and is never cut by the edge of the screen. When it would be, it steps out of the picture. */
function clearSky() {
  const top = $(".scene.home"), words = [];
  if (!top) return;
  for (const text = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), r = document.createRange(); text.nextNode();) { r.selectNodeContents(text.currentNode); words.push(...r.getClientRects()); }
  words.push(...$$(".chip, .icon, .tile", top).map((el) => el.getBoundingClientRect()));
  for (const orb of $$(".orb")) {
    orb.removeAttribute("hidden");
    const o = orb.getBoundingClientRect(), near = 14;
    orb.toggleAttribute("hidden", o.left < 0 || o.right > root.clientWidth || words.some((w) => w.left < o.right + near && w.right > o.left - near && w.top < o.bottom + near && w.bottom > o.top - near));
  }
}
addEventListener("resize", clearSky);
document.fonts.ready.then(clearSky);
function headline() { const h = $("#page h1"); h.tabIndex = -1; h.focus({ preventScroll: true }); }

// ---------- Going places and coming back ----------
// Every page and every answer has its own address, Back returns to the same spot, and Back closes a sheet.
let sheet = null, skip = false;
const note = (more) => history.replaceState({ ...history.state, ...more }, "");
function go(hash, { replace = false } = {}) {
  if (!replace) note({ y: scrollY });
  history[replace ? "replaceState" : "pushState"]({}, "", hash);
  render({ focus: true, glide: true });
}
function open(name, text) {
  const box = $(`#${name}`);
  box.innerHTML = { search: () => searchSheet(text), places: placesSheet, report: () => reportSheet(text), menu: menuSheet }[name]();
  if (sheet) { const old = sheet; sheet = null; old.close(); } else { note({ y: scrollY }); history.pushState({ sheet: name }, ""); }
  sheet = box;
  box.showModal();
  $("input, textarea", box)?.focus();
}
let moved = false;   // the town changed inside the search, so the page underneath is out of date
function leave(hash) { const box = sheet; sheet = null; moved = false; box?.close(); go(hash, { replace: !!box }); }   // a link inside a sheet
const refresh = () => { if (moved) { moved = false; render({ to: scrollY }); } };
for (const box of $$("dialog")) box.addEventListener("close", () => { if (sheet !== box) return; sheet = null; skip = true; history.back(); refresh(); });
addEventListener("popstate", (e) => {
  if (skip) { skip = false; return; }
  if (sheet) { const box = sheet; sheet = null; box.close(); refresh(); return; }
  render({ to: e.state?.y ?? 0, focus: true, glide: true });
});
history.scrollRestoration = "manual";

// ---------- The answer that follows you ----------
// On long pages with choices, the result stays in reach at the bottom while the real one is off screen.
// It leaves when the footer arrives, because nothing can scroll out from under it there.
let watcher, bar = null;
function follow(options) {
  watcher?.disconnect(); bar = options; live.hidden = true; dock.classList.remove("away");
  if (!options) return;
  const seen = new Map(), zone = $(options.zone), of = $(options.of), end = $(".foot");
  if (!zone || !of) return;
  watcher = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target, e.isIntersecting));
    live.hidden = !(seen.get(zone) && !seen.get(of) && !seen.get(end));
    dock.classList.toggle("away", !live.hidden);
  }, { rootMargin: "0px 0px -72px 0px" });
  [zone, of, end].forEach((el) => watcher.observe(el));
  retell();
}
const retell = () => { if (bar) live.innerHTML = bar.html(); };

// On a phone the search bar steps aside while you read down, and comes back when you head up.
let lastY = 0;
addEventListener("scroll", () => { if (Math.abs(scrollY - lastY) > 6) { dock.classList.toggle("down", scrollY > lastY && scrollY > 160); lastY = scrollY; } }, { passive: true });

// ---------- Sheets ----------
const head = (title) => `<div class="bar"><h2>${title}</h2><button class="close" data-close aria-label="Close">${icon("x")}</button></div>`;
const placesSheet = () => `<div class="inner">${head("Where’s home?")}
  <ul>${Object.entries(TOWNS).map(([key, t]) => `<li><button data-town="${key}" aria-pressed="${key === state.town && state.picked}"><span>${t.name}<small>${t.note}</small></span>${icon("check")}</button></li>`).join("")}</ul>
  <p class="small soft">“Near Danville” is for homes with a Danville address outside the town limits. The county handles their permits. ${out("edges", "See the town’s list")}.</p></div>`;
const menuSheet = () => `<div class="inner">${head("Menu")}
  <ul>${[["#today", "Today"], ...NAV, ["#about", "About this site"]].map(([href, name]) => `<li><a href="${href}">${name}${icon("go")}</a></li>`).join("")}</ul>
  <p class="do"><button class="btn quiet" data-open="places">Your town: ${town().name}${icon("down")}</button><button class="btn quiet" data-open="report">Report a mistake</button></p></div>`;
/** It already knows which page you were on, and what you searched for when you got here from an empty search. */
const reportSheet = (searched) => `<div class="inner">${head(searched ? "What were you looking for?" : "What’s wrong here?")}<form id="report-form">
  <p class="small soft">We’ll add the page you’re on: ${where().name === "today" ? "the front page" : `“${document.title.replace(" · Danville Hub", "")}”`}, for ${town().name}.</p>
  <label for="what">Tell us in your own words</label><textarea id="what" rows="4" required>${searched ? `I searched for “${esc(searched)}” and wanted to know ` : ""}</textarea>
  <label for="mail">Your email, if you’d like an answer</label><input id="mail" type="email" autocomplete="email">
  <p class="small soft">Please leave out names and anything private.</p><button class="btn">Send</button></form></div>`;

// ---------- Taps, keys and choices ----------
function pickBin(day) {
  remember("bin", day);
  $("#weeks").innerHTML = twoWeeks().html;
  $(".home .say").innerHTML = sentence(T.todaysLines(state));
  $("#weeks [data-bin]")?.focus({ preventScroll: true });
}
const ACTIONS = {
  open: (el) => open(el.dataset.open, el.dataset.text),
  close: () => sheet?.close(),
  town: (el) => {
    remember("town", el.dataset.town); state.picked = true;
    if (sheet?.id === "search") { moved = true; look(); return $("#hits").focus({ preventScroll: true }); }
    const { name } = where();
    sheet ? leave(name === "ask" ? "#ask" : location.hash || "#today") : render({ focus: true });
  },
  forget: () => { forget(); render({ to: scrollY }); drawKept(); $("#kept").tabIndex = -1; $("#kept").focus({ preventScroll: true }); },
  step: (el) => { const id = el.dataset.step; state.done.has(id) ? state.done.delete(id) : state.done.add(id); remember("done", state.done); drawKitchen(); $(`[data-step="${id}"]`).focus({ preventScroll: true }); },
  move: (el) => pickDay(T.add(state.asked, +el.dataset.move)),
  day: (el) => pickDay(el.dataset.day),
  bin: (el) => pickBin(+el.dataset.bin),
  jump: (el) => { const target = $(el.dataset.jump); target.scrollIntoView({ behavior: calm.matches ? "instant" : "smooth", block: el.dataset.jump === "#answer" ? "center" : "start" }); target.tabIndex = -1; target.focus({ preventScroll: true }); },
  copy: async (el) => {
    const words = $("span", el), text = $$("li", $(el.dataset.copy)).map((li) => `- ${li.textContent}`).join("\n");
    try { await navigator.clipboard.writeText(text); words.textContent = "Copied"; } catch { words.textContent = "Couldn’t copy. Select the text instead"; }
    setTimeout(() => (words.textContent = "Copy the questions"), 2500);
  },
};
/** The preview bar: another hour of the day. Morning and evening follow the sun, so they move with the season. */
function pretend(value) {
  const [part, theme = ""] = value.split(","), { rise, set } = T.sun(state.day);
  state.hour = { morning: rise + 0.6, midday: 12.5, evening: set - 0.6, dusk: set + 0.3, night: set + 1.6 }[part] ?? real.hour;
  state.theme = theme;
}
function pickDay(day) { askDay(day); note({}); history.replaceState(history.state, "", `#school-${state.asked}`); retell(); }

document.addEventListener("click", (e) => {
  const el = e.target.closest(Object.keys(ACTIONS).map((a) => `[data-${a}]`).join());
  if (el) { e.preventDefault(); return ACTIONS[Object.keys(ACTIONS).find((a) => a in el.dataset)](el); }
  if (e.target.tagName === "DIALOG") return e.target.close();   // a tap outside the sheet
  const link = e.target.closest('a[href^="#"]');
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); sheet ? leave(link.hash) : go(link.hash); }
});
/** Search again for what is in the box. */
function look(typing = false) { const found = search($("#q").value, { typing }); $("#hits").innerHTML = found.html; return found; }
document.addEventListener("input", (e) => { if (e.target.id === "q") look(/\w$/.test(e.target.value)); });
document.addEventListener("keydown", (e) => {
  if (e.target.id !== "q") return;
  if (e.key === "Escape") { e.preventDefault(); sheet?.close(); }
  // Enter goes straight to an answer we are sure of. Otherwise it puts the keyboard away, so the results can be seen.
  if (e.key === "Enter" && e.target.value.trim()) { e.preventDefault(); const { go: to } = look(); to ? leave(to) : $("#hits").focus(); }
});
document.addEventListener("submit", (e) => { e.preventDefault(); if (e.target.id === "report-form") e.target.innerHTML = `<p class="sent" role="status"><b>Thank you.</b> This is only a preview, so nothing was sent. On the live site, a neighbor reads these.</p>`; });
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.closest(".ticks")) { t.checked ? state.changing.add(t.name) : state.changing.delete(t.name); remember("changing", state.changing); drawKitchen(); retell(); }
  if (t.name === "level") { remember("level", t.value); render({ to: scrollY }).then(() => $('[name="level"]:checked').focus({ preventScroll: true })); }
  if (t.id === "when" && t.value) pickDay(t.value);
  if (t.id === "pv-day") { state.day = t.value || real.day; state.asked = state.day; if (where().name === "school") history.replaceState(history.state, "", "#school"); }
  if (t.id === "pv-day" || t.id === "pv-hour") { pretend($("#pv-hour").value); render({ to: scrollY }); }
});
$("[data-skip]").addEventListener("click", headline);

for (const name of ["tiles", "icons"]) draw($(`#${name}`), `art/${name}.svg`);
render();
