// What is different today: the rules behind the big sentence, the sky and "is there school".
// Days are "YYYY-MM-DD" strings in Pacific time, so comparing two days is comparing two strings.
import { OFF, SHORT, FINALS, YEAR, CLOSED, GARBAGE, LIBRARIES, TREES } from "./data.js";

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
/** With the year, for a day outside this school year. */
export const dated = (day) => (day < YEAR.known || day > YEAR.next ? say(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : long(day));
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
  const finals = level === "high" && !!inside(FINALS, day);
  const half = inside(SHORT.filter((s) => s[3] === "all" || s[3] === level), day);
  if (half) return { state: "short", from: half[0], to: half[1], why: half[2], finals };
  return { state: "on", finals };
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

/** Who picks up the garbage. */
export const hauler = (town) => (town === "san-ramon" ? "aci" : "republic");
/** The next pickup for someone with this garbage day (1 Monday to 5 Friday), on or after a day. moved: a holiday makes it
    a day late. unsure: a holiday that day or earlier in the week, because one on Monday can move Friday's pickup, when the
    company's page doesn't say what happens then. same: it's on that very day. lost: the company's list has ended. */
export function pickup(day, bin, town = "danville") {
  const { moved, unsure, through } = GARBAGE[hauler(town)];
  for (let i = -1; ; i++) {
    const usual = add(day, i), late = moved.includes(usual), comes = late ? add(usual, 1) : usual, lost = usual > through;
    if (weekday(usual) !== bin || comes < day) continue;
    const doubt = Array.from({ length: bin }, (_, back) => add(usual, -back)).find((d) => (lost ? holiday(d) : unsure.includes(d)));
    return { day: comes, moved: late, unsure: doubt ? holiday(doubt) : "", same: doubt === usual, lost: lost && !!doubt };
  }
}

// ---------- What we know about a day ----------
const FIXED = { "01-01": "New Year’s Day", "03-31": "Cesar Chavez Day", "06-19": "Juneteenth", "07-04": "Independence Day", "11-11": "Veterans Day", "12-24": "Christmas Eve", "12-25": "Christmas Day", "12-31": "New Year’s Eve" };
// Month, weekday, which one in the month, name. Memorial Day is the last Monday, so it is the 4th or the 5th.
const FLOATING = [[1, 1, 3, "Martin Luther King Jr. Day"], [2, 1, 3, "Presidents’ Day"], [9, 1, 1, "Labor Day"], [10, 1, 2, "Indigenous Peoples’ Day"], [11, 4, 4, "Thanksgiving"]];
/** The public holiday on this day, if there is one, also when it moves to a Friday or a Monday.
    It never tells us that an office is closed. It tells us when not to guess. */
export function holiday(day) {
  const [, month, date] = day.split("-").map(Number), w = weekday(day), fixed = (d) => FIXED[d.slice(5)];
  if (fixed(day)) return fixed(day);
  if (w === 5 && fixed(add(day, 1))) return fixed(add(day, 1));
  if (w === 1 && fixed(add(day, -1))) return fixed(add(day, -1));
  if (month === 5 && w === 1 && date > 24) return "Memorial Day";
  if (month === 11 && w === 5 && date > 22 && date < 30) return "the day after Thanksgiving";
  return FLOATING.find(([m, d, nth]) => m === month && d === w && nth === Math.ceil(date / 7))?.[3] ?? "";
}
/** How sure we are about an office on a day. "closed": its own list says so. "known": its list covers the day, and says
    nothing. "usual": its list doesn't reach an ordinary day. "unsure": its list doesn't reach a public holiday. */
export function sure(office, day) {
  const { from, through, days } = CLOSED[office];
  return inside(days, day) ? "closed" : from <= day && day <= through ? "known" : holiday(day) ? "unsure" : "usual";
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
  const closing = town === "danville" && CLOSED.town.days.find(([from, to]) => add(from, -5) <= day && day <= add(to, 1));
  if (!closing) return null;
  const line = (html) => ({ html, news: true, src: "holidays", tile: "tower", to: "#ask-town-offices" }), [from, to] = closing, last = add(from, -1), opens = add(to, 1);
  if (day < last) return line(`${b(`Town offices close ${when(from, day)} until ${long(opens)}`)}.`);
  if (day === last && hour < townHours(day)[1]) return line(`${b("Town offices are open today")}, then ${b(`closed until ${long(opens)}`)}.`);
  return line(day < opens ? `${b(`Town offices are closed until ${when(opens, day)}`)}.` : `${b("Town offices are open again")}.`);
}

const clock = (h) => `${h > 12 ? h - 12 : h}`;
/** The library for this town, and the hours it really keeps on a day: [10, 20], or 0 when it's closed. */
export function library(town) {
  const lib = LIBRARIES[town] ?? LIBRARIES.danville;
  const hours = (d) => { const usual = lib.hours[weekday(d)]; return !usual || sure("library", d) === "closed" ? 0 : [usual[0], CLOSED.library.early[d] ?? usual[1]]; };
  const nextOpen = (d) => { while (!hours(d) || sure("library", d) === "unsure") d = add(d, 1); return d; };
  const may = (d, verb) => (sure("library", d) === "known" ? verb : { opens: "should open", "is open": "should be open" }[verb]);   // past the end of its list, only "should"
  return { lib, hours, nextOpen, may };
}
/** "Closed today. It opens Saturday at 10." */
export function libraryNow({ day, hour, town }) {
  const { hours, nextOpen, may } = library(town), now = hours(day), later = now && hour < now[0];
  if (now && sure("library", day) === "unsure") return `We don’t know. Today is ${holiday(day)}.`;
  if (now && hour >= now[0] && hour < now[1]) return `${sure("library", day) === "known" ? "Open now" : "It should be open"}, until ${clock(now[1])}.`;
  const next = nextOpen(later ? day : add(day, 1));
  return later ? `It ${may(day, "opens")} today at ${clock(now[0])}.` : `Closed ${now ? "for the day" : "today"}. It ${may(next, "opens")} ${when(next, day)} at ${clock(hours(next)[0])}.`;
}
/** The next closings on an office’s own list, in a sentence: "It’s also closed December 24 to 25 and January 1." */
export function closings(office, { day }, start = "It’s also closed") {
  const { days, early = {} } = CLOSED[office], soon = Object.entries(early).find(([d]) => d >= day && daysTo(day, d) < 14);
  const next = days.filter(([, to]) => to >= day).map(([from, to]) => [weekday(from) === 0 && to > from ? add(from, 1) : from, to]).slice(0, 2);   // closed every Sunday anyway
  const span = ([from, to]) => (from === to ? plain(from) : `${plain(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? +to.slice(8) : plain(to)}`);
  return (next.length ? ` ${start} ${and(next.map(span))}.` : "") + (soon ? ` On ${plain(soon[0])} it closes at ${clock(soon[1])}.` : "");
}
/** Danville’s main office keeps short Fridays. The permit counter opens earlier, and closes at 2 on the second Thursday of the month. */
function townHours(d, counter = false) {
  const w = weekday(d);
  if (w % 6 === 0 || sure("town", d) === "closed") return 0;
  if (!counter) return [8.5, w === 5 ? 13 : 17];
  return [7.5, w === 5 ? 13 : w === 4 && Math.ceil(+d.slice(8) / 7) === 2 ? 14 : 16];
}
/** The next day the offices open. A holiday we can’t vouch for is skipped. */
const townOpens = (d) => { while (!townHours(d) || sure("town", d) === "unsure") d = add(d, 1); return d; };
/** "Are town offices open today?" We say yes only on a day their own list covers. */
export function townNow({ day, hour }) {
  const known = sure("town", day) === "known", now = townHours(day), next = townOpens(add(day, 1));
  if (now && sure("town", day) === "unsure") return [`We don’t know. Today is ${holiday(day)}.`];
  if (now && hour < now[0]) return [known ? "They open today at 8:30." : "They should open today at 8:30."];
  if (now && hour < now[1]) return [`${known ? "Yes" : "They should be"}, until ${clock(now[1])}.${daysTo(day, next) > 3 && known ? ` Then they’re closed until ${long(next)}.` : ""}`];
  return [`No. They ${sure("town", next) === "known" ? "" : "should "}open ${when(next, day)} at 8:30.`];
}
/** "Is town hall open on January 6?" */
export function townOn(day, counter = false) {
  const now = townHours(day, counter), how = sure("town", day), name = counter ? "The permit counter" : "Town offices", they = counter ? "It" : "They", opens = townOpens(day);
  if (!now) return [`${b(`${name} ${counter ? "is" : "are"} closed on ${long(day)}`)}.`, `${they} ${sure("town", opens) === "known" ? `open${counter ? "s" : ""}` : "should open"} again ${long(opens)} at ${counter ? "7:30" : "8:30"}.`];
  if (how === "unsure") return [`${b(`We don’t know about ${long(day)}`)}.`, `It’s ${holiday(day)}, and we haven’t found the town’s list of 2027 holidays yet. Call before you go.`];
  const hours = counter ? { 13: "7:30 to 1", 14: "7:30 to noon and 1 to 2", 16: "7:30 to noon and 1 to 4" }[now[1]] : `8:30 to ${clock(now[1])}`;
  return [`${b(`${name} ${how === "known" ? (counter ? "is" : "are") : "should be"} open ${hours} on ${long(day)}`)}.`, how === "known" ? "" : "Those are the usual hours. We haven’t found the town’s list of 2027 holidays yet."];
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
  const { lib, hours, nextOpen } = library(town), now = hours(day), how = sure("library", day);
  if (!now) return [`${b(`${lib.name} is closed on ${dated(day)}`)}.`, `It opens again ${long(nextOpen(day))} at ${clock(hours(nextOpen(day))[0])}.`];
  if (how === "unsure") return [`${b(`We don’t know about ${dated(day)}`)}.`, `It’s ${holiday(day)}, and the library’s list doesn’t reach that far. Call before you go.`];
  return [`${b(`${lib.name} ${how === "known" ? "is" : "should be"} open ${clock(now[0])} to ${clock(now[1])} on ${dated(day)}`)}.`, CLOSED.library.early[day] ? "It closes early that day." : ""];
}
function libraryLine(day, hour, town) {
  const { lib, hours, nextOpen, may } = library(town);
  const closed = Array.from({ length: 6 }, (_, i) => add(day, i)).filter((d) => lib.hours[weekday(d)] && !hours(d));   // Sundays are never news
  const to = "#ask-library-hours", days = closed.map((d) => when(d, day)), early = CLOSED.library.early[day];
  if (early && hour < early) return { html: `${b(`Libraries close at ${clock(early)} today`)}${closed.length ? `, and ${b(`don’t open ${and(days)}`)}` : ""}.`, news: true, src: "library", tile: "book", to };
  if (closed.length) return { html: `${b("Libraries are closed")} ${and(days.map(b))}.`, news: true, src: "library", tile: "book", to };
  const now = hours(day), line = (says) => ({ html: `${b(`${lib.name} ${says}`)}.`, news: false, src: lib.src, tile: "book", to });
  if (now && sure("library", day) === "unsure") return { ...line(""), html: `${b(`We don’t know if ${lib.name} is open`)} today.` };
  if (now && hour < now[0]) return line(`${may(day, "opens")} at ${clock(now[0])}`);
  if (now && hour < now[1]) return line(`${may(day, "is open")} until ${clock(now[1])}`);
  const next = nextOpen(add(day, 1));
  return line(`${may(next, "opens")} ${when(next, day)} at ${clock(hours(next)[0])}`);
}

function garbageLines(day, hour, town, bin) {
  const src = hauler(town), line = (html, news = true, tile = "bin") => ({ html, news, src, tile, to: tile === "tree" ? "#ask-holiday-tree" : news ? "#ask-holiday-garbage" : "#two-weeks" }), lines = [];
  const [first, last] = TREES, trees = day >= add(first, -2) && day <= last;
  if (bin) {
    const today = pickup(day, bin, town).day === day, next = pickup(today && hour >= 12 ? add(day, 1) : day, bin, town), n = daysTo(day, next.day), even = `even ${next.same ? "on" : "in the week of"} ${next.unsure}`, tree = trees && next.day >= first && next.day <= last;   // the pickup before that week doesn’t take trees
    if (next.lost) return [line(`${b(`We don’t know ${n === 1 && hour >= 15 ? "if garbage goes out tonight" : `about garbage ${weekday(day) && weekday(day) + n < 6 ? "this" : "next"} week`}`)}, because of ${next.unsure}.`)];
    if (n === 1 && hour >= 15) return [{ ...line(next.unsure ? `${b("Garbage should go out tonight")}, ${next.same ? `even with ${next.unsure} tomorrow` : even}.` : `${b(`Garbage${tree ? " and the holiday tree go" : " goes"} out tonight`)}.`), first: true }];
    if (n === 0) return [line(next.unsure ? `${b("Garbage day should be today")}, ${even}.` : `${b("Garbage day is today")}${next.moved ? ", a day late" : tree ? ", and the holiday tree can go too" : ""}.`)];
    if (next.moved && n < 6) return [line(`${b("Your garbage")} is picked up ${b(when(next.day, day))}, not ${add(next.day, -1) === day ? "today" : say(add(next.day, -1), { weekday: "long" })}.`)];
    if (tree) return [line(`${b("Your holiday tree")} goes out ${b(when(next.day, day))}, with the garbage.`, true, "tree")];
    return [line(next.unsure ? `Your ${b(`next garbage day should be ${when(next.day, day)}`)}, ${even}.` : `Your ${b(`next garbage day is ${when(next.day, day)}`)}.`, false)];
  }
  const moved = GARBAGE[src].moved.filter((d) => daysTo(day, add(d, 1)) >= 0 && daysTo(day, add(d, 1)) < 6), names = and(moved.map((d) => `${say(d, { weekday: "long" })}’s`));
  if (moved.length) lines.push(line(`${b(`${names} garbage`)} ${moved.length > 1 ? `comes ${b("a day late")}` : `is picked up ${b(when(add(moved[0], 1), day))}`}.`));
  if (trees) lines.push(line(`${b("Holiday trees")} go out on ${b("your garbage day")} ${day < first ? "next" : "this"} week.`, true, "tree"));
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
