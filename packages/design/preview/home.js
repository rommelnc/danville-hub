// The front page: what is different now, what you came to do, the next two weeks, and who serves your home.
import { CALLS, CLOSED, DATES, GARBAGE, OFF, SHORT, TREES, YEAR } from "./data.js";
import { isCounty, ours, state, town } from "./state.js";
import * as T from "./today.js";
import { and, capital, icon, receipt, scene, sources, tile } from "./parts.js";
import { callRow } from "./who.js";

const NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const JOBS = [["#school", "See if there’s school", "pack"], ["#alamo-elementary", "My kid is sick", "thermo", "Sample: Alamo Elementary"], ["#kitchen", "Remodel a kitchen", "kitchen"], ["#who", "Find who to call", "phone"], ["#ask", "Ask something else", "ask"]];

/** The big sentence. Each line starts with the tile of the service it is about, and leads to the page that says more. */
export const sentence = (lines) => lines.map((l, i) => {
  const words = l.to ? `<a class="line" href="${l.to}"${l.to === "#two-weeks" ? ` data-jump="${l.to}"` : ""}>${tile(l.tile)}<span>${l.html}\u00a0${icon("go")}</span></a>` : l.html;
  return i ? `<p>${words}</p>` : `<h1>${words}</h1>`;
}).join("");

export function pageHome() {
  const lines = T.todaysLines(state), weeks = twoWeeks(), calls = ours(CALLS).filter((c) => c.front);
  const offices = new Set(calls.filter((c) => !c.instead).map((c) => c.who.split(",")[0])).size;
  const serves = isCounty() ? `${town().name === "Near Danville" ? "These neighborhoods have" : `${town().name} has`} no town hall, so permits come from the county.`
    : `The ${town().kind} handles permits, police and parks. Almost everything else is someone else.`;
  return { title: "Danville Hub", body: scene("home", "#today", `
      <p class="when">${T.long(state.day)}</p>
      <div class="say">${sentence(lines)}</div>
      <div class="under">${sources([...lines.map((l) => l.src).filter(Boolean), ...weeks.from])}${state.picked ? "" : `<p>This is for ${town().name}. <button class="textlink" data-open="places">Live somewhere else?</button></p>`}</div>`) + `
    <section class="ground"><div class="wrap">
      <h2>What do you need to do?</h2>
      <ul class="posters">${JOBS.map(([href, name, pic, note]) => `<li><a href="${href}">${tile(pic)}<span><b>${name}</b>${note ? `<small>${note}</small>` : ""}</span>${icon("go")}</a></li>`).join("")}</ul>
    </div></section>
    <section class="band" id="two-weeks"><div class="wrap">
      <h2>The next two weeks</h2>
      <div id="weeks">${weeks.html}</div>
      <h3 class="then">After that</h3>
      <ul class="dates">${later(T.add(state.day, 13)).map((e) => `<li><p class="day"><small>${T.say(e.from, { month: "short" })}</small>${+e.from.slice(8)}</p><div><h3>${e.what}</h3><p class="soft small">${e.to && e.to !== e.from ? `Through ${T.long(e.to)}` : T.say(e.from, { weekday: "long" })}${e.more ? `. ${e.more}` : ""}</p></div></li>`).join("")}</ul>
    </div></section>
    <section class="serves">
      <div class="wrap"><h2>${capital(NUMBERS[offices] ?? `${offices}`)} offices serve one home ${town().at}</h2><p class="lead">${serves}</p></div>
      <div class="street" aria-hidden="true" data-drawing="art/home.svg"></div>
      <div class="ground"><div class="wrap">
        <ul class="calls">${calls.map(callRow).join("")}<li class="more"><a class="btn on-ground" href="#who">See everyone you can call</a></li></ul>
      </div></div>
    </section>` };
}

/** Three days worth knowing after the two-week strip ends. Things on the same day share one entry. */
function later(after) {
  const school = OFF.map(([from, to, why]) => ({ from, to, what: `No school: ${why}` }))
    .concat(SHORT.map(([from, to, why, who]) => ({ from, to, what: who === "all" ? why : "Short school days for TK–8", more: who === "all" ? "A short day" : "Parent conferences" })))
    .concat({ from: YEAR.next, what: "First day of school", more: "A short day" });
  const closed = CLOSED.library.days.map(([from, to]) => ({ from: T.weekday(from) === 0 ? T.add(from, 1) : from, to, what: "Libraries are closed" }));   // closed every Sunday anyway
  const days = new Map();
  for (const e of [...school, ...closed, ...ours(DATES).filter((x) => x.src !== "library")]) {
    if (e.from <= after) continue;
    const first = days.get(e.from);
    if (first) first.more = [first.more, e.what].filter(Boolean).join(". "); else days.set(e.from, { ...e });
  }
  return [...days.values()].sort((x, y) => x.from.localeCompare(y.from)).slice(0, 3);
}

/** Two weeks at a glance. Each row says it in words; the bar beside it shows the same thing.
    Blue is closed, half blue is a short day, orange is your day to put something out, dashed is unknown.
    from: where the rows come from. */
export function twoWeeks() {
  const days = Array.from({ length: 14 }, (_, i) => T.add(state.day, i)), end = days[13];
  const within = (d, from, to = from) => d >= from && d <= to, weekend = (d) => [0, 6].includes(T.weekday(d));
  const soon = (list) => list.filter(([from, to]) => to >= state.day && from <= end).map(([from, to]) => [from < state.day ? state.day : from, to]);
  const spans = (list) => and(list.flatMap(([from, to]) => (from === to ? T.short(from) : T.daysTo(from, to) === 1 ? [T.short(from), T.short(to)] : `${T.short(from)} to ${from.slice(5, 7) === to.slice(5, 7) ? +to.slice(8) : T.short(to)}`)));
  const rows = [], from = [];
  const row = (name, words, kind, src) => { rows.push({ name, words, kind }); if (src) from.push(src); };

  // School. A weekend inside a break is part of the break.
  const off = (d) => ["off", "summer"].includes(T.schoolOn(d).state);
  const school = (d) => {
    const s = T.schoolOn(d).state;
    if (s === "weekend") return off(T.add(d, T.weekday(d) === 6 ? 2 : 1)) && off(T.add(d, T.weekday(d) === 6 ? -1 : -2)) ? "off" : "rest";
    return s === "short" ? "half" : s === "on" ? "" : "off";
  };
  const offs = soon(OFF), halves = soon(SHORT), out = !T.isSchool(state.day) && (offs[0]?.[0] <= T.add(state.day, 2) || state.day > YEAR.last || state.day < YEAR.first);
  const back = T.nextSchoolDay(state.day);
  row("School", state.day >= YEAR.next ? "We haven’t read the next calendar yet" : out ? `Off until ${T.long(back)}.${back === "2027-01-05" ? " Monday the 4th is a teacher work day" : ""}`
    : [offs.length && `Off ${spans(offs)}`, halves.length && `Short days ${spans(halves)}`].filter(Boolean).join(". ") || "On every weekday", (d) => (T.schoolOn(d).state === "unknown" ? "unknown" : school(d)), "calendar");

  // Town, city or county offices. A holiday we have no list for is dashed; the days around it are not.
  if (state.town === "danville") {
    const closed = soon(CLOSED.town.days), doubts = days.filter((d) => !weekend(d) && T.sure("town", d) === "unsure");
    row("Town offices", [closed.length && `Closed ${spans(closed)}`, doubts.length && `We don’t know about ${and(doubts.map(T.short))}, a holiday`].filter(Boolean).join(". ") || "Usual hours",
      (d) => (T.sure("town", d) === "closed" ? "off" : weekend(d) ? "rest" : doubts.includes(d) ? "unknown" : ""), closed.length ? "holidays" : "townhall");
  } else {
    const doubts = days.filter((d) => !weekend(d) && (T.holiday(d) || within(d, "2026-12-24", "2027-01-01")));
    if (doubts.length) row(isCounty() ? "County offices" : "City offices", "We haven’t found their holiday hours. Call before you go", (d) => (doubts.includes(d) ? "unknown" : weekend(d) ? "rest" : ""));
  }

  const { days: shutDays, early } = CLOSED.library, shut = soon(shutDays).filter(([a, z]) => a !== z || T.weekday(a) !== 0), half = days.find((d) => early[d]);
  row("Libraries", [shut.length && `Closed ${spans(shut)}`, half && `Close at ${early[half] - 12} on ${T.short(half)}`].filter(Boolean).join(". ") || "Usual hours",
    (d) => (T.sure("library", d) === "closed" ? "off" : early[d] ? "half" : T.weekday(d) === 0 ? "rest" : ""), "library");

  // Garbage: your own day once you tell us, otherwise a way to tell us
  const hauler = T.hauler(state.town), moved = GARBAGE[hauler].moved.filter((d) => days.includes(d)), treeWeek = TREES;
  if (state.bin) {
    const mine = []; for (let d = state.day; d <= end;) { const p = T.pickup(d, state.bin, state.town); if (p.day <= end) mine.push(p); d = T.add(p.day, 1); }
    const doubt = mine.find((p) => p.unsure), on = (d) => mine.find((p) => p.day === d);
    row("Garbage", `${capital(and(mine.map((p) => T.say(p.day, { weekday: "short", month: "short", day: "numeric" }))))}. ${doubt ? `${doubt.lost ? "We don’t know" : "Their page doesn’t say"} if ${doubt.unsure} changes it. ` : ""}<button class="textlink" data-bin="0">Change my day</button>`, (d) => (on(d) ? (on(d).unsure ? "unknown" : "yours") : "none"), hauler);
    const tree = T.add(treeWeek[0], state.bin - 1);   // yours can fall just after these two weeks, and then the bar points on
    if (tree >= state.day && state.day >= "2026-12-20") row("Holiday tree", `Out ${T.long(tree)}, with the garbage`, (d) => (d === tree ? "yours" : tree > end && d === end ? "later" : "none"), hauler);
  } else {
    const fridays = moved.every((d) => T.weekday(d) === 5);
    row("Garbage", `${!moved.length ? "No change that we know of" : fridays ? `Friday’s comes on Saturday${moved.length > 1 ? ", both weeks" : ""}` : `${and(moved.map((d) => `${T.say(d, { weekday: "long" })}’s`))} comes a day late`}. <span class="mine">Tell us your day and we’ll mark it: <span>${[1, 2, 3, 4, 5].map((n) => `<button data-bin="${n}">${"Mon Tue Wed Thu Fri".split(" ")[n - 1]}</button>`).join("")}</span></span>`,
      (d) => (moved.includes(T.add(d, -1)) ? "yours" : moved.includes(d) ? "off" : T.weekday(d) === 0 ? "rest" : ""), hauler);
    if (within(treeWeek[0], state.day, end) || within(state.day, ...treeWeek)) row("Holiday trees", `Out on your garbage day, ${T.short(treeWeek[0])} to 8`, (d) => (within(d, ...treeWeek) ? "yours" : "none"), hauler);
  }

  const bar = (kind) => {
    const parts = [];
    days.forEach((d, i) => { const k = kind(d), last = parts.at(-1); if (last?.k === k && !(k === "yours" && state.bin)) last.n++; else parts.push({ k, i, n: 1 }); });
    return parts.map((p) => `<i${p.k ? ` class="${p.k}"` : ""} style="grid-column:${p.i + 1}/span ${p.n}"></i>`).join("");
  };
  return { from, html: `<div class="weeks"><div class="days" aria-hidden="true">${days.map((d, i) => `<span class="${weekend(d) ? "rest" : ""}${i === 0 ? " is-today" : ""}"><small>${T.say(d, { weekday: "narrow" })}</small>${+d.slice(8)}</span>`).join("")}</div>
    <ul>${rows.map((r) => `<li><h3>${r.name}</h3><p>${r.words}</p><div class="bar" aria-hidden="true">${bar(r.kind)}</div></li>`).join("")}</ul></div>
    ${receipt([...new Set(from)])}` };
}
