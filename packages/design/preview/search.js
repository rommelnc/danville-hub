// Search and ask, in one box. It answers a date, a place, a thing ("trash"), a worry ("gas smell") or a whole question.
// The rules: danger first; an answer only when every word fits; "the closest" when some do; and an honest no.
import { CALLS, DATES, PLACES, QUESTIONS, SAMPLE, SCHOOLS, TOWNS } from "./data.js";
import { ours, state, town } from "./state.js";
import * as T from "./today.js";
import { AI, crumb, dial, esc, icon, out, receipt, scene, tile, unknown } from "./parts.js";
import { UNSURE, alertFor } from "./alerts.js";
import { typedDate } from "./dates.js";
import { find, meaning, split } from "./words.js";
import { answerFor, answerForBreak, answerForWeek } from "./school.js";
import { callRow } from "./who.js";

export const GUIDES = [
  { href: "#school", name: "See if there’s school", more: "Every day off this year", tile: "pack", names: "calendar", also: "holiday holidays break vacation minimum short closed open class classes day days off schedule finals exams escuela" },
  { href: "#kitchen", name: "Remodel a kitchen", more: "Permit, price, steps", tile: "kitchen", also: "kitchen remodel remodeling renovate renovation replace move add install permit permits building contractor island sink stove dishwasher cabinet cabinets counter construction hoa steps cocina permiso" },
  { href: "#alamo-elementary", name: "My kid is sick", more: "Alamo Elementary, our sample school", tile: "thermo", also: "sick absent absence attendance report excuse ill fever flu doctor appointment call enfermo enferma" },
  { href: "#who", name: "Find who to call", more: "Every office and number", tile: "phone", names: "phone numbers contacts", also: "office offices list telefono" },
];
const SITE = [
  { href: "#about", name: "About this site", more: "Who makes it, and what it knows about you", also: "privacy private data cookies tracking runs made makes owner official unofficial volunteer trust real ai site website hub" },
  { report: true, name: "Report a mistake", more: "Tell us in your own words", names: "feedback", also: "wrong error mistake incorrect outdated broken phone number contact fix correction suggest suggestion site website" },
];

// ---------- Answers that depend on the day ----------
const LIVE = {
  library: (now, q) => [T.libraryNow(now), q.more + T.closings("library", now, now.town === "san-ramon" ? "They’re also closed" : "It’s also closed")],
  town: (now, q) => [...T.townNow(now), q.more + T.closings("town", now, "Both are closed")],
  back: T.schoolBack, off: T.nextOff, half: T.nextShort,
};
/** The short answer and the rest, worked out now when it has to be. */
function told(q, place = state.town) {
  if (!q.live) return [q.a ?? q.unknown, q.more];
  const [first, more] = LIVE[q.live]({ ...state, town: place }, q);
  return [first, more ?? q.more];
}

// ---------- Drawing the results ----------
const row = (href, name, more, pic) => `<li><a class="row" href="${href}">${pic ? tile(pic) : ""}<span class="need">${name}</span><span class="to">${more}</span><span class="act">${icon("go")}</span></a></li>`;
const list = (title, rows) => `<h2>${title}</h2><ul class="list">${rows.join("")}</ul>`;
const guide = (g) => row(g.href, g.name, g.more, g.tile);
const siteRow = (g) => (g.report ? `<li><button class="row" data-open="report"><span class="need">${g.name}</span><span class="to">${g.more}</span><span class="act">${icon("go")}</span></button></li>` : guide(g));
const when = (e) => (e.to && e.to !== e.from ? `${T.short(e.from)} to ${T.short(e.to)}` : T.long(e.from));
const plain = (title, items, says) => `<h2>${title}</h2><ul class="list plain">${items.map((e) => `<li><div class="row"><span class="need">${e.what}</span>${says(e) ? `<span class="to">${says(e)}</span>` : ""}</div></li>`).join("")}</ul>`;
/** Dates that repeat ("Friday’s garbage…" twice) become one line. */
const merged = (items) => [...new Set(items.map((e) => e.what))].map((what) => ({ what, on: items.filter((e) => e.what === what).map(when).join(", and ") }));
const card = ([first, ...more], link = "") => `<div class="hit"><strong>${first}</strong><p>${more.filter(Boolean).join(" ")}</p>${link}</div>`;
const alsoThen = (title, items) => plain(title, items, (e) => e.more ?? (e.to && e.to !== e.from ? when(e) : ""));

/** The longest place name in the words, unless it is part of another name: a road, a school, the mountain. */
function placeIn(text) {
  const t = ` ${split(text).join(" ")} `.replace(/ san ramon valley /g, " valley ").replace(/ (mt|mount) diablo /g, " mountain ").replace(/ (danville|diablo|alamo|san ramon|dougherty valley) (blvd|boulevard|road|rd|vista|elementary|middle|high) /g, " ");
  const name = Object.keys(PLACES).filter((p) => t.includes(` ${p} `)).sort((a, b) => b.length - a.length)[0];
  return name ? { name, key: PLACES[name], rest: t.replace(` ${name} `, " ").trim() } : null;
}
function placeCard({ name, key }) {
  const t = TOWNS[key], said = titled(name);
  const fact = key === "near-danville" ? `${said} has Danville addresses, but it’s outside the town limits. The county handles permits there.`
    : t.kind === "county" ? `${said} isn’t a town or city, so the county handles permits there.` : `${name === "dougherty valley" ? "Dougherty Valley is part of San Ramon. " : ""}The ${t.kind} handles permits, police and parks there.`;
  return `<div class="hit"><strong>${said}</strong><p>${fact}</p>${key === state.town ? "<p>That’s the town you’re seeing now.</p>" : `<p class="do"><button class="btn" data-town="${key}">Switch to ${said}</button></p>`}</div>`;
}
/** A school named in the words. Names that are also places or plain words need the kind of school beside them.
    The first word is enough when it is long and only one school has it: "tassajara". */
function schoolIn(text) {
  const words = split(text), t = ` ${words.join(" ")} `, starts = [];
  for (const [kind, names] of Object.entries(SCHOOLS)) for (const name of names) {
    const level = kind.split(" ")[0].toLowerCase(), shared = /^(Alamo|California|Venture|Dougherty Valley|San Ramon Valley|Country Club|Live Oak|Iron Horse|Green Valley)$/.test(name);
    if (t.includes(` ${name.toLowerCase()}${shared ? ` ${level}` : ""} `)) return `${name} ${kind}`;
    if (!shared && words.length === 1 && words[0].length > 7 && name.toLowerCase().startsWith(`${words[0]} `)) starts.push(`${name} ${kind}`);
  }
  return starts.length === 1 ? starts[0] : "";
}
const titled = (name) => name.replace(/\b[a-z]/g, (c) => c.toUpperCase());

// ---------- The results ----------
/** html: what to show. go: where Enter leads, only when we are sure. typing: the last word may be unfinished. */
export function search(text, { typing = false } = {}) {
  if (!text.trim()) return { html: list("What do you need to do?", GUIDES.map(guide)) + list("People ask", ours(QUESTIONS).slice(0, 8).map(askRow)) };
  const alert = alertFor(text);
  if (alert.only) return { html: alert.html };

  const named = schoolIn(text);
  if (named === SAMPLE) return { html: alert.html + list("Schools", [row("#alamo-elementary", named, "Sick days, and when school lets out", "pack")]), go: alert.html ? "" : "#alamo-elementary" };
  if (named) return { html: alert.html + card([`We haven’t written ${named}’s page yet.`, "For now, the district can point you to the right desk there."]) + calledFor("", ours(CALLS).filter((c) => /^(Schools|Grades|Messages)/.test(c.need))) };

  const place = placeIn(text), here = place?.key ?? state.town, moved = place && place.key !== state.town;
  const asks = ours(QUESTIONS, here), calls = ours(CALLS, here).filter((c) => !alert.html || !(c.first || (c.tel && alert.html.includes(dial(c.tel))))), dates = ours(DATES, here), forPlace = moved ? titled(place.name) : "";
  const alone = place && !meaning(place.rest).words.length;
  const us = /^\s*(who are you\b|(are you|is this) (the|a|an|with|from|part|run|official|real|legit)\b(?!.*\b(open|road|street|permit)\b))/i.test(text);   // "are you the town of Danville?"
  if (us) return { html: alert.html + list("This site", SITE.map(siteRow)), go: alert.html ? "" : "#about" };
  let html = alert.html + (place && (moved || alone) ? placeCard(place) : ""), query = place ? place.rest : text;
  if (alone) return { html: html + calledFor(forPlace, calls.filter((c) => c.front && c.area !== "Safety").slice(0, 4)) };
  if (text.trim().length < 2 || !/[\p{L}\p{N}]/u.test(text)) return search("");

  // A date by itself, or with a school word, gets the school answer. Everything else different that day comes with it.
  const said = typedDate(query, state.day), grade = /\b(high school|highschool)\b/i.test(query) ? "high" : /\b(elementary|middle|kinder\w*|tk)\b/i.test(query) ? "tk8" : "both", school = /\b((high|middle|elementary) ?school|kindergarten|elementary|school|class|classes|students?|escuela|clases)\b/i, open = /\b(open|opens|closed?|off|out|holiday|no|short|minimum|half|when|start|starts|end|ends|over)\b/gi;
  if (said?.wrong) return { html: html + card([said.wrong, "Try another date."]) };
  const asked = said ?? (school.test(query) && /\b(open|closed|out)\b/i.test(query) && !/\b(year|summer|last|next)\b/i.test(query) && meaning(query.replace(school, "").replace(open, "")).words.length === 0 ? { day: T.add(state.day, state.hour >= 15 ? 1 : 0), rest: "" } : null);
  if (asked) {
    const left = meaning(asked.rest.replace(new RegExp(school, "gi"), " ").replace(open, " ")).words, onDay = asked.day ? dates.filter((e) => e.from <= asked.day && asked.day <= (e.to ?? e.from)) : [];
    if (!left.length) {
      if (asked.week) return { html: html + card(answerForWeek(asked.week)), go: "" };
      if (asked.off) return { html: html + card(answerForBreak(asked.off, asked.year), `<p><a href="#school">See the whole year</a></p>`), go: "#school" };
      const known = T.schoolOn(asked.day).state !== "unknown";
      return { html: html + card(answerFor(asked.day, grade), known ? `<p><a href="#school-${asked.day}">See the whole year</a></p>` : "") + (onDay.length && !school.test(asked.rest) ? alsoThen("Also that day", onDay) : ""), go: known && !html ? `#school-${asked.day}` : "" };
    }
    if (asked.day && here === "danville" && left.some((w) => /^(town|hall|offices?|permit)$/.test(w)) && left.every((w) => /^(town|city|hall|offices?|permit|counter|center|hours?|time)$/.test(w))) return { html: html + card(T.townOn(asked.day, /\b(permit|counter)\b/.test(asked.rest)), moved ? "" : `<p><a href="#ask-town-offices">See their hours</a></p>`) };
    if (asked.day && left.every((w) => /^(librar(y|ies)|biblioteca|hours?|time)$/.test(w))) return { html: html + card(T.libraryOn(asked.day, here), moved ? "" : `<p><a href="#ask-library-hours">See its hours</a></p>`) };
    const then = asked.day ? find(onDay, left.join(" ")) : { sure: false };
    if (then.sure) html += alsoThen(T.long(asked.day), then.items);
    if (!find([...asks, ...calls], query).sure) query = left.join(" ");   // "trash pickup christmas" fits an answer as it is
  }

  const groups = [
    [find(asks, query, { typing }), (items) => (moved ? plain("Answers", items.slice(0, 3).map((q) => ({ what: q.q, says: told(q, here)[0] })), (e) => e.says) : list("Answers", items.slice(0, 3).map(askRow)))],
    [find(moved ? [] : GUIDES, query, { typing }), (items) => list("Guides", items.map(guide))],
    [find(calls, query, { typing }), (items) => calledFor(forPlace, items.slice(0, 5))],
    [find(dates.filter((e) => (e.to ?? e.from) >= state.day), query, { typing }), (items) => plain("Dates", merged(items.slice(0, 3)), (e) => e.on)],
    [find(SITE, query, { typing }), (items) => list("This site", items.map(siteRow))],
  ].filter(([hit]) => hit.items.length).sort(([x], [y]) => y.totals[0] - x.totals[0]);
  const exact = groups.filter(([hit]) => hit.sure && !hit.fixed), spelled = groups.filter(([hit]) => hit.sure && hit.fixed), strong = exact.length ? exact : spelled;
  if (strong.length) {
    // Items that fit half as well as the best one only get in the way.
    const [[best]] = strong, top = best.totals[0], kept = strong.map(([hit, draw]) => [hit.items.filter((_, i) => hit.totals[i] > top / 2), draw]).filter(([items]) => items.length);
    const count = kept.reduce((n, [items]) => n + items.length, 0), ahead = best.words > 1 && (best.totals[1] ?? 0) < top && (strong[1]?.[0].totals[0] ?? 0) < top, first = best.items[0];
    const to = first.href ?? (first.q ? "#" + first.id : "");
    return { html: html + (exact.length ? "" : `<p class="close-by">Did you mean <b>${best.fixed}</b>?</p>`) + kept.map(([items, draw]) => draw(items)).join(""), go: exact.length && !html && !moved && (count === 1 || ahead) ? to : "" };
  }
  if (alert.html) return { html: html + groups.filter(([hit]) => hit.near).slice(0, 1).map(([hit, draw]) => draw(hit.items.slice(0, 2))).join("") };   // beside an alert, a wild guess is only in the way
  // From here on we may have missed what someone means, so help comes first
  if (groups.length) return { html: html + UNSURE + `<p class="close-by">We don’t have exactly that. This is the closest:</p>` + groups.slice(0, 2).map(([hit, draw]) => draw(hit.items.slice(0, 2))).join("") };
  if (html) return { html };
  const main = calls.filter((c) => /^(Anything else|Schools)/.test(c.need));
  return { html: UNSURE + `<div class="hit"><strong>We don’t have that yet.</strong><p>We won’t guess. <button class="textlink" data-open="report" data-text="${esc(text)}">Tell us what you were looking for</button>, and we’ll try to add it.</p></div>${main.length ? calledFor("", main, "You could also try") : ""}${list("Or look here", [row("#who", "Everyone you can call", town().name, "phone")])}` };
}
const askRow = (q) => row("#" + q.id, q.q, told(q)[0]);
const calledFor = (name, calls, title = `Who to call${name ? ` for ${name}` : ""}`) => `<h2>${title}</h2><ul class="calls">${calls.map(callRow).join("")}</ul>`;

/** Always there, whatever is typed: no list of danger words is ever complete. */
const SOS = `<p class="sos"><a href="tel:911">Emergency: <b>911</b></a><a href="tel:988">In crisis: <b>988</b></a></p>`;
export const searchSheet = (text = "") => `<div class="inner"><div class="bar"><label class="field">${icon("search")}<span class="sr">Search or ask</span><input type="search" id="q" value="${esc(text)}" placeholder="Try “trash” or “jan 15”" autocomplete="off" enterkeyhint="search"></label><button class="close words" data-close>Close</button></div>${SOS}<div id="hits" aria-live="polite" tabindex="-1">${search(text).html}</div></div>`;

// ---------- Ask ----------
export function pageAsk(id) {
  const asks = ours(QUESTIONS), q = asks.find((x) => x.id === `ask-${id}`), [first, more] = q ? told(q) : [];
  return { title: q ? q.q : "Ask", body: scene("low", "#ask", `
      ${q ? crumb("#ask", "Ask") : crumb("#today", "Today")}
      ${q ? `<p class="when">${q.q}</p><div class="say"><h1><b>${first}</b></h1></div>` : `<div class="say"><h1><b>Ask it</b> the way you’d ask a neighbor.</h1> <p>You get a short answer and its source, or an honest <b>“we don’t know.”</b></p></div>`}
      <button class="field as" data-open="search">${icon("search")}<span>${q ? "Ask something else" : "Type your question"}</span></button>`, "ask") + `
    ${q ? `<section class="band"><div class="wrap withside"><div class="reply">
        ${more ? `<p class="lead">${more}</p>` : ""}${q.unsure ? unknown(q.unsure) : ""}
        ${q.go ? `<p><a class="btn" href="${q.go[0]}">${q.go[1]}${icon("go")}</a></p>` : ""}${q.open ? `<p>${out(q.open[0], q.open[1] + icon("out"), "btn")}</p>` : ""}</div>
      <aside class="behind"><h2>Where this comes from</h2>${receipt(q.src)}<p class="small soft">${AI}</p></aside></div></section>` : ""}
    <section class="band"><div class="wrap split"><div><h2>${q ? "Other questions" : "People ask"}</h2>${q ? "" : `<p class="soft tip">${AI} If the page doesn’t say, we tell you who would know.</p>`}</div><ul class="jobs small-jobs">${asks.filter((x) => x !== q).map((x) => `<li><a href="#${x.id}">${x.q}${icon("go")}</a></li>`).join("")}</ul></div></section>` };
}
