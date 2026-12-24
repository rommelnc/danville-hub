// Finds a day, a week or a break in what someone typed: "jan 15", "4/5", "monday the 4th", "next week", "spring break".
// It never bends an impossible date into a real one.
import { YEAR as SCHOOL } from "./data.js";
import { add, say, weekday } from "./today.js";

const YEAR_ONE = SCHOOL.first;

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)", DAY = "(\\d{1,2})(?:st|nd|rd|th)?", YEAR = "(?:,? (20\\d\\d))?";
const WEEKDAY = "(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)s?";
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
  [/\b(winter|christmas|holiday) (break|vacation|recess)\b/, () => ({ off: "Winter break" })], [/\bthanksgiving (break|vacation|week)\b/, () => ({ off: "Thanksgiving break" })], [/\bspring break\b/, () => ({ off: "Spring break" })], [/\bsummer( break| vacation)?\b(?! (camp|class|school))/, () => ({ off: "Summer" })],
  [/\bchristmas eve\b/, () => ({ day: "2026-12-24" })], [/\bnew years? eve\b/, () => ({ day: "2026-12-31" })],
  [/\b(christmas|xmas|navidad)(?: day)?\b(?! (tree|lights))/, () => ({ day: "2026-12-25" })], [/\bnew years?(?: day)?\b/, () => ({ day: "2027-01-01" })],
  [/\bthanksgiving(?: day)?\b/, () => ({ day: "2026-11-26" })], [/\bmlk(?: day)?\b|\bmartin luther king(?: jr)?(?: day)?\b/, () => ({ day: "2027-01-18" })],
  [/\bpresidents?(?: day)?\b|\bski week\b/, () => ({ day: "2027-02-15" })], [/\bmemorial day\b/, () => ({ day: "2027-05-31" })], [/\bhalloween\b/, () => ({ day: "2026-10-31" })],
  [/\bgood friday\b/, () => ({ day: "2027-03-26" })], [/\beaster\b/, () => ({ day: "2027-03-28" })], [/\bjuneteenth\b/, () => ({ day: "2027-06-19" })], [/\b(4th|fourth) of july\b|\bindependence day\b/, () => ({ day: "2027-07-04" })],
  [/\blabor day\b/, () => ({ day: "2026-09-07" })], [/\bveterans?(?: day)?\b/, () => ({ day: "2026-11-11" })],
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
