// What is different today: the rules behind the big sentence, the sky and "is there school".
// Days are "YYYY-MM-DD" strings in Pacific time, so comparing two days is comparing two strings.
import { OFF, SHORT, FINALS, YEAR, LIBRARY_CLOSED, LIBRARY_EARLY, LIBRARIES, MOVED } from "./data.js";

const at = (day) => new Date(day + "T12:00:00Z");
export const add = (day, n) => { const d = at(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekday = (day) => at(day).getUTCDay();
export const daysTo = (a, b) => Math.round((at(b) - at(a)) / 864e5);
export const say = (day, options) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(at(day));
// The no-break space keeps "January 5" on one line.
const glue = (text) => text.replace(/ (\d+)$/, "\u00a0$1");
export const long = (day) => glue(say(day, { weekday: "long", month: "long", day: "numeric" }));
export const plain = (day) => glue(say(day, { month: "long", day: "numeric" }));
export const short = (day) => glue(say(day, { month: "short", day: "numeric" }));
/** With the year, for a day far from this school year. */
export const dated = (day) => (day < YEAR.known || day > "2027-12-31" ? say(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : long(day));
const inside = (list, day) => list.find(([from, to]) => from <= day && day <= to);

export function pacificNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: +parts.hour + parts.minute / 60 };
}

/** "today", "tomorrow", "Friday" this week, or "Monday, January 4" further out. */
export function when(day, today) {
  const n = daysTo(today, day);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  return n > 1 && n < 7 ? say(day, { weekday: "long" }) : long(day);
}

/** state: on | short | off | weekend | summer | unknown (we have not read that school year yet) */
export function schoolOn(day, level = "tk8") {
  if (day === YEAR.next) return { state: "short", from: day, to: day, why: "First day of school" };
  if (day > YEAR.next || day < YEAR.known) return { state: "unknown" };
  if (day < YEAR.first || day > YEAR.last) return { state: "summer", back: day < YEAR.first ? YEAR.first : YEAR.next };
  if ([0, 6].includes(weekday(day))) return { state: "weekend" };
  const off = inside(OFF, day);
  if (off) return { state: "off", from: off[0], to: off[1], why: off[2] };
  const half = inside(SHORT.filter((s) => s[3] === "all" || s[3] === level), day);
  if (half) return { state: "short", from: half[0], to: half[1], why: half[2] };
  return { state: "on", finals: level === "high" && !!inside(FINALS, day) };
}
export const isSchool = (day, level) => ["on", "short"].includes(schoolOn(day, level).state);

export function nextSchoolDay(day) {
  if (day >= YEAR.last) return YEAR.next;
  let d = add(day, 1);
  while (!isSchool(d)) d = add(d, 1);
  return d;
}
/** "winter break", "a teacher work day", "Presidents’ Day": the reason, ready to follow "for" or "it’s". */
export const reason = (why) => (/^(Teacher|School)/.test(why) ? "a " : "") + why.replace(/^(Winter|Spring|Teacher|School)\b/, (w) => w.toLowerCase());

const span = (from, to) => (from === to ? long(from) : `${plain(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? +to.slice(8) : plain(to)}`);

/** "When does school start again?" depends on the day you ask. Returns the short answer and the rest. */
export function schoolBack({ day }) {
  const s = schoolOn(day), back = nextSchoolDay(day);
  if (s.state === "unknown") return ["We haven’t read the next school calendar yet.", ""];
  if (s.state === "summer" || day === YEAR.last) return [`${long(day < YEAR.first ? YEAR.first : YEAR.next)}.`, "It’s a short day."];
  const away = OFF.filter(([from, to]) => to >= day && from < back);
  if (s.state !== "on" && s.state !== "short" && away.length) return [`${long(back)}.`, away.map(([from, to, why]) => (from === to ? `${long(from)} is ${reason(why)}.` : `${why} goes through ${long(to)}.`)).join(" ")];
  const next = OFF.find(([from, to]) => from > day && from !== to);
  if (!next) return ["School is on now.", `It goes until ${long(YEAR.last)}, and starts again ${long(YEAR.next)}.`];
  return [s.state === "weekend" ? `${long(back)}.` : "School is on now.", `The next break is ${reason(next[2])}, ${span(next[0], next[1])}. Students are back ${long(nextSchoolDay(next[1]))}.`];
}
/** "When is the next day off school?" A break you are already in doesn't count. */
export function nextOff({ day }) {
  if (day > YEAR.last || day < YEAR.first) return [day >= YEAR.next || day < YEAR.known ? "We haven’t read the next school calendar yet." : "It’s summer now.", day < YEAR.next ? `School starts ${long(day < YEAR.first ? YEAR.first : YEAR.next)}.` : ""];
  const back = nextSchoolDay(day), inBreak = !isSchool(day) && OFF.some(([from, to]) => to >= day && from < back);
  const next = OFF.find(([from]) => from > (inBreak ? back : day));
  if (!next) return ["There are none left this year.", `The last day of school is ${long(YEAR.last)}.`];
  const [from, to, why] = next;
  return [`${from === to ? long(from) : `${long(from)}`}.`, `${from === to ? `It’s ${reason(why)}.` : `${why} is ${span(from, to)}.`} Students are back ${long(nextSchoolDay(to))}.${inBreak ? " We didn’t count the break you’re in now." : ""}`];
}

/** The next pickup for someone with this garbage day (1 Monday to 5 Friday), on or after a day. */
export function pickup(day, bin) {
  for (let i = -1; ; i++) {
    const usual = add(day, i), moved = MOVED.includes(usual);
    if (weekday(usual) === bin && (moved ? add(usual, 1) : usual) >= day) return { day: moved ? add(usual, 1) : usual, moved };
  }
}

// ---------- The big sentence ----------
// One short line for each service. A line is news when that service is not running as usual.
// The bold words must be true when they are all you read, so "until", "back" and "closed" are always bold:
// "No school … January 5" would say the opposite of "No school until January 5".
const b = (text) => `<b>${text}</b>`;
const and = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

function schoolLine(day, hour) {
  const asked = hour >= 15 ? add(day, 1) : day;   // once school is out for the day, people are asking about tomorrow
  const s = schoolOn(asked), line = (html, news = true) => ({ html, news, src: "calendar", tile: "pack", to: "#school" });
  if (s.state === "unknown") return line("We haven’t read the next school calendar yet.");
  if (s.state === "summer") {
    const n = daysTo(day, s.back);
    return line(n === 1 ? `${b("School starts tomorrow")}.` : `${b("School starts")} in ${n} days, on ${b(long(s.back))}.`);
  }
  if ([YEAR.first, YEAR.last, YEAR.next].includes(asked)) return line(`${b(`School ${asked === YEAR.last ? "ends" : "starts"} ${when(asked, day)}`)}, with a short day.`);
  if (s.state === "short") return line(asked === s.to ? `A ${b(`short school day ${when(asked, day)}`)} for TK–8.` : `${b("Short school days")} for TK–8 ${b(`through ${when(s.to, day)}`)}.`);
  if (s.state === "on") {
    let before = add(asked, -1);
    while (schoolOn(before).state === "weekend") before = add(before, -1);
    if (schoolOn(before).state === "off") return line(`${b(`School is back ${when(asked, day)}`)}.`);
    const off = OFF.find(([from]) => from > asked), usual = `${b(`School ${when(asked, day)}`)}, as usual.`;
    if (!off) return line(`${usual} The ${b(`last day is ${long(YEAR.last)}`)}.`, false);
    if (daysTo(day, off[0]) > 6) return line(`${usual} The ${b(`next day off is ${long(off[0])}`)}.`, false);
    const back = nextSchoolDay(off[0]), many = OFF.some(([from]) => from > off[0] && from < back) || off[0] !== off[1];
    return line(many ? `${b(`No school from ${when(off[0], day)} until ${long(back)}`)}.` : `${b(`No school ${when(off[0], day)}`)}, for ${reason(off[2])}.`);
  }
  const back = nextSchoolDay(asked);
  if (!OFF.some(([from, to]) => to >= asked && from < back)) return line(`${b(`School is back ${when(back, day)}`)}.`, false);
  if (daysTo(day, back) === 1) return line(`${b("No school today")}. Students are ${b("back tomorrow")}.`);
  return line(`${b(`No school until ${long(back)}`)}.`);
}

function officesLine(day, hour, town) {
  if (town !== "danville" || day < "2026-12-20" || day > "2027-01-04") return null;
  const line = (html) => ({ html, news: true, src: "holidays", tile: "tower", to: "#ask-town-offices" }), back = long("2027-01-04");
  if (day < "2026-12-24") return line(`${b(`Town offices close ${when("2026-12-25", day)} until ${back}`)}.`);
  if (day === "2026-12-24" && hour < 17) return line(`${b("Town offices are open today")}, then ${b(`closed until ${back}`)}.`);
  return line(day < "2027-01-04" ? `${b(`Town offices are closed until ${when("2027-01-04", day)}`)}.` : `${b("Town offices are open again")}.`);
}

const clock = (h) => `${h > 12 ? h - 12 : h}`;
/** The library for this town, and the hours it really keeps on a day: [10, 20], or 0 when it's closed. */
function library(town) {
  const lib = LIBRARIES[town] ?? LIBRARIES.danville;
  const hours = (d) => { const usual = lib.hours[weekday(d)]; return !usual || inside(LIBRARY_CLOSED, d) ? 0 : [usual[0], LIBRARY_EARLY[d] ?? usual[1]]; };
  const nextOpen = (d) => { while (!hours(d)) d = add(d, 1); return d; };
  return { lib, hours, nextOpen };
}
/** "Closed today. It opens Saturday at 10." */
export function libraryNow({ day, hour, town }) {
  const { hours, nextOpen } = library(town), now = hours(day), later = now && hour < now[0];
  if (now && hour >= now[0] && hour < now[1]) return `Open now, until ${clock(now[1])}.`;
  const next = nextOpen(later ? day : add(day, 1));
  return later ? `It opens today at ${clock(now[0])}.` : `Closed ${now ? "for the day" : "today"}. It opens ${when(next, day)} at ${clock(hours(next)[0])}.`;
}
/** Danville’s main office keeps short Fridays. */
const townHours = (d) => (weekday(d) % 6 === 0 || inside([["2026-12-25", "2027-01-03"]], d) ? 0 : [8.5, weekday(d) === 5 ? 13 : 17]);
const townOpens = (d) => { while (!townHours(d)) d = add(d, 1); return d; };
/** "Are town offices open today?" */
export function townNow({ day, hour }) {
  const now = townHours(day), next = townOpens(add(day, 1));
  if (now && hour < now[0]) return ["They open today at 8:30."];
  if (now && hour < now[1]) return [`Yes, until ${clock(now[1])}.${daysTo(day, next) > 3 ? ` Then they’re closed until ${long(next)}.` : ""}`];
  return [`No. They open ${when(next, day)} at 8:30.`];
}
/** "Is town hall open on January 6?" We know the holiday closing, but not yet the town’s other 2027 holidays. */
export function townOn(day, counter = false) {
  const now = townHours(day), name = counter ? "The permit counter is" : "Town offices are";
  if (!now) return [`${name} <b>closed</b> on ${b(long(day))}.`, `${counter ? "It opens" : "They open"} again ${long(townOpens(day))} at ${counter ? "7:30" : "8:30"}.`];
  return [`${name} open <b>${counter ? (now[1] === 13 ? "7:30 to 1" : "7:30 to noon and 1 to 4") : `8:30 to ${clock(now[1])}`}</b> on ${b(long(day))}.`, inside(OFF, day) || day.slice(0, 4) !== "2026" ? "We haven’t found their 2027 holidays yet, so call before you go on a holiday." : ""];
}
/** "When is the next short day?" for the grades that have one. */
export function nextShort({ day }) {
  const next = SHORT.find(([from]) => from > day) ?? (day < YEAR.next ? [YEAR.next, YEAR.next, "First day of school", "all"] : null);
  if (!next) return ["We haven’t read the next school calendar yet.", ""];
  const [from, to, why, who] = next;
  return [`${from === to ? long(from) : span(from, to)}${who === "all" ? "" : ", for TK to 8th grade"}.`, `${why}. The district calls these “minimum days.” Schools add more of their own, so check your school’s page.`];
}
/** "Open 10 to 8 on Friday, January 8." for any day. */
export function libraryOn(day, town) {
  const { lib, hours, nextOpen } = library(town), now = hours(day);
  return now ? [`${b(lib.name)} is open <b>${clock(now[0])} to ${clock(now[1])}</b> on ${b(long(day))}.`, LIBRARY_EARLY[day] ? "It closes early that day." : ""] : [`${b(lib.name)} is <b>closed</b> on ${b(long(day))}.`, `It opens again ${long(nextOpen(day))} at ${clock(hours(nextOpen(day))[0])}.`];
}
function libraryLine(day, hour, town) {
  const { lib, hours, nextOpen } = library(town);
  const closed = Array.from({ length: 6 }, (_, i) => add(day, i)).filter((d) => lib.hours[weekday(d)] && !hours(d));   // Sundays are never news
  const to = "#ask-library-hours", days = closed.map((d) => when(d, day)), early = LIBRARY_EARLY[day];
  if (early && hour < early) return { html: `${b(`Libraries close at ${clock(early)} today`)}${closed.length ? `, and ${b(`don’t open ${and(days)}`)}` : ""}.`, news: true, src: "library", tile: "book", to };
  if (closed.length) return { html: `${b("Libraries are closed")} ${and(days.map(b))}.`, news: true, src: "library", tile: "book", to };
  const now = hours(day), line = (says) => ({ html: `${b(`${lib.name} ${says}`)}.`, news: false, src: lib.src, tile: "book", to });
  if (now && hour < now[0]) return line(`opens at ${clock(now[0])}`);
  if (now && hour < now[1]) return line(`is open until ${clock(now[1])}`);
  const next = nextOpen(add(day, 1));
  return line(`opens ${when(next, day)} at ${clock(hours(next)[0])}`);
}

function garbageLines(day, hour, town, bin) {
  const src = town === "san-ramon" ? "aci" : "republic", line = (html, news = true, tile = "bin") => ({ html, news, src, tile, to: tile === "tree" ? "#ask-holiday-tree" : news ? "#ask-holiday-garbage" : "#two-weeks" }), lines = [];
  const trees = day >= "2027-01-02" && day <= "2027-01-08";
  if (bin) {
    const next = pickup(day, bin), n = daysTo(day, next.day), tree = trees && day <= add("2027-01-04", bin - 1);
    if (n === 1 && hour >= 15) return [{ ...line(`${b(`Garbage${tree ? " and the holiday tree go" : " goes"} out tonight`)}.`), first: true }];
    if (n === 0 && hour < 12) return [line(`${b("Garbage day is today")}${next.moved ? ", a day late" : tree ? ", and the holiday tree can go too" : ""}.`)];
    if (next.moved && n && n < 6) return [line(`${b("Your garbage")} is picked up ${b(when(next.day, day))}, not Friday.`)];
    if (tree) return [line(`${b("Your holiday tree")} goes out ${b(when(next.day, day))}, with the garbage.`, true, "tree")];
    return [line(`Your ${b(`next garbage day is ${when(next.day, day)}`)}.`, false)];
  }
  const moved = MOVED.map((d) => add(d, 1)).find((d) => daysTo(day, d) >= 0 && daysTo(day, d) < 6);
  if (moved) lines.push(line(`${b("Friday’s garbage")} is picked up ${b(when(moved, day))}.`));
  if (trees) lines.push(line(`${b("Holiday trees")} go out on ${b("your garbage day")} ${day < "2027-01-04" ? "next" : "this"} week.`, true, "tree"));
  return lines;
}

/** The front page sentence, line by line: what is different now, filled up with the useful basics when little is. */
export function todaysLines({ day, hour, town, bin }) {
  const lines = [schoolLine(day, hour), officesLine(day, hour, town), libraryLine(day, hour, town), ...garbageLines(day, hour, town, bin)].filter(Boolean);
  const news = lines.filter((l) => l.news).sort((x, y) => !!y.first - !!x.first);   // what you do tonight comes first
  const basics = lines.filter((l) => !l.news);
  if (news.length) return news.length > 1 ? news : [...news, ...basics];
  return isSchool(hour >= 15 ? add(day, 1) : day) ? basics : [{ html: `An ${b(`ordinary ${say(day, { weekday: "long" })}`)}.` }, ...basics];
}

/** The hills are green after the rains, gold in summer. */
export const seasonOf = (day) => { const m = +day.slice(5, 7); return m === 12 || m < 5 ? "green" : m === 5 ? "turning" : m === 11 ? "rain" : "gold"; };

const summerTime = (day) => {
  const y = day.slice(0, 4), sunday = (month, nth) => { let d = `${y}-${month}-01`; while (weekday(d) !== 0) d = add(d, 1); return add(d, 7 * (nth - 1)); };
  return day >= sunday("03", 2) && day < sunday("11", 1);
};
/** The real moment for a Pacific day and hour. */
export const moment = (day, hour) => +new Date(`${day}T00:00:00-0${summerTime(day) ? 7 : 8}:00`) + hour * 36e5;

/** Sunrise and sunset for the valley, to within a few minutes. */
export function sun(day) {
  const n = daysTo(day.slice(0, 4) + "-01-01", day);
  const tilt = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI / 365) * (n + 10));
  const half = (Math.acos(-Math.tan(37.8 * Math.PI / 180) * Math.tan(tilt)) / Math.PI) * 12;
  const noon = 12.13 + (summerTime(day) ? 1 : 0);
  return { rise: noon - half, set: noon + half };
}
export function skyOf(day, hour, dark) {
  const { rise, set } = sun(day);
  const evening = hour > set - 1.5 && hour < set + 0.75;
  if (dark) return evening ? "dusk" : "night";
  return hour < rise + 2 && hour > rise - 1 ? "morning" : hour >= rise + 2 && hour <= set - 1.5 ? "day" : "evening";
}
