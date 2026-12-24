// Is there school? One answer for one day, over the whole year; and one school's sick-day page.
import { OFF, SOURCES, TEL, YEAR } from "./data.js";
import { state } from "./state.js";
import * as T from "./today.js";
import { $, $$, TAB, and, crumb, dial, icon, out, phone, receipt, scene, sources, unknown } from "./parts.js";

const LOWER = "TK to 8th grade";
/** The answer for any day, one sentence to a line. level: "tk8", "high", or "both" when we don't know who is asking. */
export function answerFor(d, level = state.level) {
  const s = T.schoolOn(d, level === "high" ? "high" : "tk8"), name = T.dated(d), past = d < state.day;
  if (s.state === "unknown") return [`<b>We don’t know about ${name}</b>.`, d < state.day ? "We only keep this school year." : "We haven’t read that school calendar yet."];
  if (s.state === "summer") return [`${past ? "There was <b>no school</b>" : "<b>No school</b>"} on <b>${name}</b>.`, past ? "It was summer." : d < YEAR.first ? `<b>School starts ${T.long(YEAR.first)}</b>.` : `It’s summer. <b>School starts again ${T.long(YEAR.next)}</b>.`];
  const back = T.nextSchoolDay(d), returns = past ? "" : T.daysTo(d, back) === 1 ? "Students are <b>back the next day</b>." : `Students are <b>back ${T.long(back)}</b>.`;
  if (s.state === "weekend") return [`<b>${name} ${past ? "was" : "is"} a weekend</b>.`, past ? "" : `<b>School is next on ${T.long(back)}</b>.`];
  if (s.state === "off") return [`${past ? "There was <b>no school</b>" : "<b>No school</b>"} on <b>${name}</b>.`, `${past ? "It was" : "It’s"} ${T.reason(s.why)}.`, returns];
  if (s.state === "short") {
    const some = T.schoolOn(d, "high").state !== "short";   // a short day for the younger grades only
    return [`A <b>short day</b> on <b>${name}</b>${some ? `, for <b>${LOWER}</b>` : ""}.`, `${s.why}${s.finals ? ", and finals" : ""}.${some ? " High schools have a regular day." : ""} Your school’s own page has the time it lets out.`];
  }
  const finals = T.schoolOn(d, "high").finals, others = level === "high" && T.schoolOn(d, "tk8").state === "short";
  return [`${past ? "There was" : "Yes, there’s"} <b>school</b> on <b>${name}</b>.`, past ? "" : finals && level !== "tk8" ? "High schools have finals, so their hours can be different." : others ? `It’s a short day for ${LOWER} only.` : "Your school can still have a short day of its own."];
}
/** The answer for Monday to Friday of one week: "is there school next week?" */
export function answerForWeek(monday) {
  const days = [0, 1, 2, 3, 4].map((i) => T.add(monday, i)), of = (state) => days.filter((d) => T.schoolOn(d).state === state), week = `the week of ${T.plain(monday)}`;
  if (of("unknown").length) return [`<b>We don’t know about ${week}</b>.`, "We haven’t read that school calendar yet."];
  const off = [...of("off"), ...of("summer")], half = of("short"), names = (list) => and(list.map((d) => T.say(d, { weekday: "long" })));
  if (off.length === 5) return [`<b>No school ${week}</b>.`, `Students are <b>back ${T.long(T.nextSchoolDay(days[4]))}</b>.`];
  const why = [...new Set(off.map((d) => T.schoolOn(d).why).filter(Boolean))].map(T.reason);
  return [off.length ? `School ${week}, <b>except ${names(off)}</b>.` : `<b>School every day</b> ${week}.`, [why.length && `It’s ${and(why)}.`, half.length && `${names(half)} ${half.length > 1 ? "are short days" : "is a short day"}${T.schoolOn(half[0], "high").state === "short" ? "" : ` for ${LOWER}`}.`].filter(Boolean).join(" ")];
}
/** The answer for a whole break: "when is spring break?" A year we haven't read gets an honest no. */
export function answerForBreak(name, year = "") {
  const known = name === "Summer" ? YEAR.last : OFF.find((o) => o[2] === name)[0];
  if (year && year !== known.slice(0, 4)) return [`<b>We don’t know about ${name.toLowerCase().replace("thanksgiving", "Thanksgiving")} ${year}</b>.`, year < known ? "We only keep this school year." : "We haven’t read that school calendar yet."];
  if (name === "Summer") return [`Summer starts after <b>${T.long(YEAR.last)}</b>, the last day of school.`, `<b>School starts again ${T.long(YEAR.next)}</b>.`];
  const [from, to] = OFF.find((o) => o[2] === name), was = to < state.day;
  return [`${name} ${was ? "was" : "is"} <b>${T.plain(from)}</b> to <b>${from.slice(0, 7) === to.slice(0, 7) ? +to.slice(8) : T.plain(to)}</b>.`, `Students ${was ? "came" : "are"} <b>back ${T.long(T.nextSchoolDay(to))}</b>.`];
}
const answer = (d) => { const [first, ...rest] = answerFor(d); return `<h1>${first}</h1> ${rest.filter(Boolean).map((x) => `<p>${x}</p>`).join(" ")}`; };

const bounds = (d) => (d < YEAR.first ? YEAR.first : d > YEAR.next ? YEAR.next : d);
const LEVELS = [["tk8", LOWER], ["high", "High school"]];
export function pageSchool(day) {
  if (/^\d{4}-\d\d-\d\d$/.test(day)) state.asked = bounds(day);
  const d = state.asked, over = state.day > YEAR.last;
  return { title: "Is there school?", body: scene("low", "#school", `
      ${crumb("#today", "Today")}
      <div class="say" id="answer" aria-live="polite">${answer(d)}</div>
      <div class="pick"><div class="date"><button class="round" data-move="-1" aria-label="The day before">${icon("back")}</button>
        <label class="sr" for="when">Pick a day</label><input type="date" id="when" value="${d}" min="${YEAR.first}" max="${YEAR.next}">
        <button class="round" data-move="1" aria-label="The day after">${icon("go")}</button></div>
        <div class="switch" role="radiogroup" aria-label="Show days for">${LEVELS.map(([k, name]) => `<label><input type="radio" name="level" value="${k}"${state.level === k ? " checked" : ""}><span>${name}</span></label>`).join("")}</div></div>
      ${sources(["calendar"])}`, "pack") + `
    <section class="band" id="whole-year"><div class="wrap withside">
      <div><h2>The school year for ${state.level === "high" ? "high school" : LOWER}</h2>
        <ul class="key"><li><span class="d off l r"></span>No school</li><li><span class="d half"></span>Short day</li>${state.level === "high" ? '<li><span class="d test"></span>Finals</li>' : ""}<li><span class="d now"></span>Today</li><li><span class="d you"></span>The day in the answer</li></ul>
        <p class="small soft">The district calls a short day a “minimum day.”</p>
        <div id="year">${yearGrid(d)}</div>
        <p class="do">${out("calendar", `Open the district’s own calendar (PDF)${icon("out")}`, "btn quiet")}</p></div>
      <aside><h2>${over ? "Every day off" : "Days off ahead"}</h2><ul class="offs">${OFF.filter(([, to]) => over || to >= state.day).map(([from, to, why]) => `<li><button data-day="${from}"><b>${why}</b><span class="num">${T.short(from)}${to !== from ? ` to ${from.slice(5, 7) === to.slice(5, 7) ? +to.slice(8) : T.short(to)}` : ""}</span></button></li>`).join("")}</ul>
        ${unknown("Schools can add short days of their own. The district says to check your school’s page.")}</aside>
    </div></section>`, after: wireYear,
    live: { zone: "#whole-year", of: "#answer", html: () => { const [first, more] = answerFor(state.asked); return `<button data-jump="#answer"><span>${first}</span> <span>${more.split(/(?<=\.) /)[0]}</span></button>`; } } };
}
/** Change the day without redrawing the page, so nothing jumps and screen readers hear the new answer. */
export function askDay(d) {
  state.asked = bounds(d);
  $("#answer").innerHTML = answer(state.asked);
  $("#when").value = state.asked;
  const year = $("#year");
  $$('[aria-pressed="true"]', year).forEach((x) => x.setAttribute("aria-pressed", "false"));
  const cell = $(`[data-day="${state.asked}"]`, year);
  if (cell) { cell.setAttribute("aria-pressed", "true"); roam(year, cell); const fold = cell.closest("details"); if (fold) fold.open = true; }
}

function yearGrid(chosen) {
  const month = (first) => {
    const mine = (x) => x.slice(0, 7) === first.slice(0, 7);
    const cell = (x) => {
      if (!mine(x)) return "<td></td>";
      const s = T.schoolOn(x, state.level), w = T.weekday(x), off = s.state === "off", neighbor = (n) => T.schoolOn(T.add(x, n), state.level).state === "off";
      const cls = ["d", { off: "off", short: "half", summer: "out" }[s.state], s.finals && "test", x === state.day && "now", off && (w === 1 || !neighbor(-1) || x.endsWith("-01")) && "l", off && (w === 5 || !neighbor(1) || !mine(T.add(x, 1))) && "r"].filter(Boolean);
      const words = { on: "school", off: `no school, ${s.why}`, short: `short day, ${s.why}`, summer: "summer" }[s.state] + (s.finals ? ", finals" : "");
      return `<td><button class="${cls.join(" ")}" data-day="${x}" tabindex="-1" aria-pressed="${x === chosen}" aria-label="${T.long(x)}: ${words}${x === state.day ? ", today" : ""}"><span>${+x.slice(8)}</span></button></td>`;
    };
    let rows = "";
    for (let monday = T.add(first, -((T.weekday(first) + 6) % 7)); mine(monday) || monday < first; monday = T.add(monday, 7)) {
      const week = [0, 1, 2, 3, 4].map((i) => T.add(monday, i));
      if (week.some(mine) && week[4] >= YEAR.first && week[0] <= YEAR.last) rows += `<tr>${week.map(cell).join("")}</tr>`;
    }
    return `<div class="month"><h3>${T.say(first, { month: "long" })}${/-(08|01)-/.test(first) ? ` <span class="soft">${first.slice(0, 4)}</span>` : ""}</h3><table><thead><tr>${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((x) => `<th scope="col" abbr="${x}">${x[0]}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  const months = Array.from({ length: 11 }, (_, m) => `${m < 5 ? 2026 : 2027}-${String(((m + 7) % 12) + 1).padStart(2, "0")}-01`);
  const now = state.day.slice(0, 7), gone = state.day > YEAR.last ? [] : months.filter((m) => m.slice(0, 7) < now), ahead = months.filter((m) => !gone.includes(m));
  const name = (m) => T.say(m, { month: "long" });
  return (gone.length ? `<details class="gone"${chosen < now ? " open" : ""}><summary>${gone.length > 1 ? `${name(gone[0])} to ${name(gone.at(-1))}` : name(gone[0])}<span class="turn">${icon("down")}</span></summary><div class="year">${gone.map(month).join("")}</div></details>` : "") + `<div class="year">${ahead.map(month).join("")}</div>`;
}
// One stop for the Tab key; arrows move between days.
function roam(year, cell) { $$('[tabindex="0"]', year).forEach((x) => (x.tabIndex = -1)); cell.tabIndex = 0; }
function wireYear() {
  const year = $("#year");
  roam(year, $('[aria-pressed="true"]', year) ?? $("button", year));
  year.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (!step || !e.target.dataset.day) return;
    e.preventDefault();
    let d = T.add(e.target.dataset.day, step);
    while ([0, 6].includes(T.weekday(d))) d = T.add(d, Math.sign(step));
    const next = $(`[data-day="${d}"]`, year);
    if (next) { roam(year, next); next.focus(); }
  });
}

// ---------- One school ----------
// The sample is the first of the district's 36 schools in the alphabet. The plan is a page like this for each one.
const MAIL = "AlamoAttendance@srvusd.net";
// When each grade gets out. Two times: half the class starts early, and half late.
const GRADES = ["TK", "Kinder", "1st", "2nd to 5th"];
const BELLS = [["Most days", "11:30", "11:30 or 12:30", "1:50 or 2:30", "2:30"], ["Wednesdays", "11:30", "11:30", "12:50", "12:50"], ["Short days", "10:30 or noon", "10:30", "Noon", "Noon"]];
function bells() {
  const { state: s } = T.schoolOn(state.day), now = s === "short" ? "Short days" : s !== "on" ? "" : T.weekday(state.day) === 3 ? "Wednesdays" : "Most days";
  return `<div class="bells">${BELLS.map(([name, ...outs]) => `<section${name === now ? ' class="now"' : ""}><h3>${name}${name === now ? " <span>Today</span>" : ""}</h3>
    <dl>${outs.map((time, i) => `<div><dt>${GRADES[i]}</dt><dd>${time.replace(/ or (.*)/, "<small>or $1</small>")}</dd></div>`).join("")}</dl></section>`).join("")}</div>`;
}
export function pageOneSchool() {
  // During a break "no school" is the news, unless school is back tomorrow. A plain weekend is not a break.
  const now = T.schoolOn(state.day).state, back = T.nextSchoolDay(state.day);
  const away = T.daysTo(state.day, back) > 1 && (now === "off" || now === "summer" || (now === "weekend" && OFF.some(([from, to]) => to >= state.day && from < back)));
  const look = [["Grades and schedules", "Infinite Campus", "campus", "Sign in"], ["Messages from teachers", "ParentSquare", "square", "Sign in"], ["Lunch menus", "School district", "menus", "Open"], ["Everything else about the school", "Its own site", "alamosite", "Open"]];
  return { title: "Sick day at Alamo Elementary", body: scene("low", "#school", `
      ${crumb("#school", "School")}
      <p class="when">Alamo Elementary School</p>
      <div class="say">${away ? `<h1><b>No school until ${T.long(back)}</b>.</h1> <p><b>Kid sick</b> after that? Leave the school <b>a message</b>, and <b>say why</b>.</p>`
    : "<h1><b>Kid sick?</b> Leave the school <b>a message</b>.</h1> <p><b>Say why</b>, or the day counts as <b>unexcused</b>.</p>"}</div>
      <div class="ring"><a class="big" href="${dial(TEL.attendance)}" aria-label="Call the attendance line, ${TEL.attendance}">${icon("phone")}<span class="num">${TEL.attendance}</span></a>
        <a class="big second" href="mailto:${MAIL}">${icon("mail")}<span>Email instead</span></a>
        <p class="state">It’s voicemail, so any hour works</p></div>
      ${sources([...(away ? ["calendar"] : []), "alamo", "alamobells"])}`, "thermo") + `
    <section class="band"><div class="wrap split even">
      <div class="call"><h2>Have this ready</h2>
        <ul class="bullets"><li>Your kid’s name, and their teacher’s</li><li>The day they’re out, and why${away ? ". Without a reason it counts as unexcused" : ""}</li><li>Your name, how you’re related, and your phone number</li></ul>
        <p>Rather write? Email the same things to <a href="mailto:${MAIL}">${MAIL}</a>.</p>
        ${unknown("The school’s page doesn’t say by what time. If it’s late in the morning, call the office too.")}
        <dl class="hours"><dt>Office</dt><dd>${phone(TEL.alamo)}, weekdays 7:30 to 4${away ? `<span class="maybe small">${icon("ask")}The school’s page doesn’t say if anyone answers during the break.</span>` : ""}</dd><dt>Address</dt><dd>100 Wilson Road, Alamo 94507</dd></dl>${receipt("alamo")}</div>
      <div class="flow"><h2>When school lets out</h2>${bells()}
        <p class="small soft">Two times? In kindergarten and 1st grade, half the class starts early and half starts late, and the teacher says which half is yours. In TK, noon is for the afternoon class. The school calls a short day a “minimum day.”</p>${receipt("alamobells")}</div>
    </div></section>
    <section class="band"><div class="wrap split"><div><h2>Where do I look for…</h2>
        ${unknown("Another school? This preview has one sample page. The plan is a page like this for each of the district’s 36 schools.")}</div>
      <ul class="list">${look.map(([need, who, key, act]) => `<li><a class="row" href="${SOURCES[key][1]}"${TAB}><span class="need">${need}</span><span class="to">${who}</span><span class="act">${act}${icon("out")}</span></a></li>`).join("")}
        <li><a class="row" href="#school"><span class="need">Days off</span><span class="to">This site</span><span class="act">Open${icon("go")}</span></a></li></ul>
    </div></section>` };
}
