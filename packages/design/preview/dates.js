// Finds a day, a week or a break in what someone typed: "jan 15", "4/5", "monday the 4th", "next week", "spring break".
// It never bends an impossible date into a real one.
import { YEAR as SCHOOL } from "./data.js";
import { add, holiday, say, weekday } from "./today.js";

const YEAR_ONE = SCHOOL.first;

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)", DAY = "(\\d{1,2})(?:st|nd|rd|th)?", YEAR = "(?:,? (20\\d\\d))?";
const WEEKDAY = "(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)s?";
/** A holiday or a break by its name, with the year when it's typed: "christmas 2027". */
const named = (name, made) => [new RegExp(`\\b(?:${name})\\b(?: (20\\d\\d))?`), (m, today) => made(m[1], today)];
const fixed = (month, date) => (year, today) => real(date, month, year, today);
/** Always on a Monday or a Thursday, so the date moves: look for the day with that name. */
const floating = (month, name) => (year, today) => { let { day } = real(1, month, year, today); while (holiday(day) !== name) day = add(day, 1); return { day }; };
const RULES = [
  [new RegExp(`\\b${MONTH}\\.? ${DAY}${YEAR}\\b`), (m, today) => real(+m[2], MONTHS.indexOf(m[1].slice(0, 3)) + 1, m[3], today)],
  [new RegExp(`\\b${DAY} (?:of )?${MONTH}\\b${YEAR}`), (m, today) => real(+m[1], MONTHS.indexOf(m[2].slice(0, 3)) + 1, m[3], today)],
  [/(?<![\d/-])(\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?(?![\d/-])/, (m, today) => (+m[1] >= 1 && +m[1] <= 12 && +m[2] <= 31 ? real(+m[2], +m[1], m[3], today) : null)],
  [/^ (\d{1,2})-(\d{1,2}) $/, (m, today) => (+m[1] >= 1 && +m[1] <= 12 && +m[2] <= 31 ? real(+m[2], +m[1], undefined, today) : null)],
  [/\b(20\d\d)-(\d\d)-(\d\d)\b/, (m, today) => (+m[2] >= 1 && +m[2] <= 12 ? real(+m[3], +m[2], m[1], today) : null)],
  [/\bday after tomorrow\b/, (m, today) => ({ day: add(today, 2) })],
  [/\btomorrow\b/, (m, today) => ({ day: add(today, 1) })],
  [/\byesterday\b/, (m, today) => ({ day: add(today, -1) })],
  [/\bto(?:day|night)\b|\bright now\b/, (m, today) => ({ day: today })],
  [/\b(this|next) week\b/, (m, today) => ({ week: add(today, -((weekday(today) + 6) % 7) + (m[1] === "next" ? 7 : 0)) })],
  named("(?:winter|christmas|holiday) (?:break|vacation|recess)", (year) => ({ off: "Winter break", year })), named("thanksgiving (?:break|vacation|week)", (year) => ({ off: "Thanksgiving break", year })), named("spring break", (year) => ({ off: "Spring break", year })),
  named("summer(?: break| vacation)?(?! (?:camp|class|school))", (year) => ({ off: "Summer", year })),
  named("christmas eve", fixed(12, 24)), named("new years? eve", fixed(12, 31)), named("(?:christmas|xmas|navidad)(?: day)?(?! (?:tree|lights))", fixed(12, 25)), named("new years?(?: day)?", fixed(1, 1)), named("halloween", fixed(10, 31)),
  named("juneteenth", fixed(6, 19)), named("(?:4th|fourth) of july|independence day", fixed(7, 4)), named("veterans?(?: day)?", fixed(11, 11)),
  named("thanksgiving(?: day)?", floating(11, "Thanksgiving")), named("mlk(?: day)?|martin luther king(?: jr)?(?: day)?", floating(1, "Martin Luther King Jr. Day")), named("presidents?(?: day)?|ski week", floating(2, "Presidents’ Day")),
  named("memorial day", floating(5, "Memorial Day")), named("labor day", floating(9, "Labor Day")), named("good friday", (year = "2027") => (year === "2027" ? { day: "2027-03-26" } : { wrong: `We don’t have the date of Good Friday in ${year}.` })),
  named("easter", (year = "2027") => (year === "2027" ? { day: "2027-03-28" } : { wrong: `We don’t have the date of Easter in ${year}.` })),
  [new RegExp(`\\b${WEEKDAY},? (?:the )?${DAY}\\b`), (m, today) => dated(m[1].slice(0, 3), m[2].padStart(2, "0"), today)],
  [new RegExp(`\\b(last |this |next )?${WEEKDAY}\\b`), (m, today) => near(m[2].slice(0, 3), m[1] === "last " ? -1 : 1, today)],
];

/** Without a year, a day belongs to this school year, August to July. The days before the first day of school mean next August. */
function real(day, month, year, today) {
  const first = +today.slice(0, 4) - (today.slice(5) < "08" ? 1 : 0), y = year ? +year.padStart(4, "20") : first + (month >= 9 || (month === 8 && day >= +YEAR_ONE.slice(8)) ? 0 : 1);
  const days = new Date(Date.UTC(y, month, 0)).getUTCDate(), name = say(`2026-${String(month).padStart(2, "0")}-01`, { month: "long" });
  if (day < 1 || day > days) return { wrong: `There’s no ${name} ${day}${month === 2 && day === 29 ? ` in ${y}` : ""}.` };
  return { day: `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
}
function near(name, step, today) {
  let day = add(today, step);
  while (say(day, { weekday: "short" }).toLowerCase() !== name) day = add(day, step);
  return { day };
}

/** "Monday the 4th": the next Monday that is a 4th. */
function dated(name, date, today) {
  for (let day = today, i = 0; i < 400; day = add(day, 1), i++) if (day.endsWith("-" + date) && say(day, { weekday: "short" }).toLowerCase() === name) return { day };
  return null;
}

/** { day }, { week: its Monday }, { off: a break by name }, { wrong: "There’s no February 30." } or null, and rest: the words that were not the date. */
export function typedDate(text, today) {
  const t = ` ${text.toLowerCase().replace(/[’'?!]/g, "").replace(/\s+/g, " ")} `;
  for (const [pattern, made] of RULES) {
    const m = t.match(pattern), found = m && made(m, today);
    if (found) return { ...found, rest: t.replace(pattern, " ").replace(new RegExp(`\\b${WEEKDAY}\\b`), " ").trim() };
  }
  return null;
}
