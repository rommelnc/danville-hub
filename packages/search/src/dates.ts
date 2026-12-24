/** Finds a day, a week or a break in what someone typed. It never bends an impossible date into a real one. */
export interface TypedDate {
  /** A whole day, as YYYY-MM-DD. */
  day?: string;
  /** A week, by its Monday. */
  week?: string;
  /** A break by its name, and the year when it was typed. */
  off?: Break;
  year?: string;
  /** Why it isn't a date: "There’s no February 30." */
  wrong?: string;
  /** The words that were not the date. */
  rest: string;
}
export type Break = 'Winter break' | 'Thanksgiving break' | 'Spring break' | 'Summer';
type Found = Omit<TypedDate, 'rest'>;
type Make = (match: RegExpExecArray, today: string, schoolStarts: string) => Found | undefined;

const at = (day: string) => new Date(`${day}T12:00:00Z`);
const iso = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day, 12)).toISOString().slice(0, 10);
export function addDays(day: string, days: number): string {
  const date = at(day);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
/** 0 is Sunday. */
const weekday = (day: string) => at(day).getUTCDay();

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY = String.raw`(\d{1,2})(?:st|nd|rd|th)?`;
const YEAR = String.raw`(?:,? (20\d\d))?`;
const WEEKDAY = '(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)s?';

/** Without a year, a day belongs to this school year, August to July. The days before the first day of school mean next August. */
function real(day: number, month: number, year: string | undefined, today: string, schoolStarts: string): Found {
  const thisYear = Number(today.slice(0, 4)) - (today.slice(5) < '08' ? 1 : 0);
  const inFall = month >= 9 || (month === 8 && day >= Number(schoolStarts.slice(8)));
  const y = year ? Number(year.padStart(4, '20')) : thisYear + (inFall ? 0 : 1);
  if (day < 1 || day > new Date(Date.UTC(y, month, 0)).getUTCDate()) {
    const name = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(at(iso(y, month, 1)));
    return { wrong: `There’s no ${name} ${day}${month === 2 && day === 29 ? ` in ${y}` : ''}.` };
  }
  return { day: iso(y, month, day) };
}

/** A holiday or a break by its name, with the year when it's typed: "christmas 2027", "spring break in 2027". */
function named(name: string, make: (year: string | undefined, today: string, schoolStarts: string) => Found): [RegExp, Make] {
  return [new RegExp(String.raw`\b(?:${name})\b(?: (?:in |of )?(20\d\d))?`), (match, today, schoolStarts) => make(match[1], today, schoolStarts)];
}
const pause = (off: Break) => (year: string | undefined): Found => ({ off, year });
const fixed = (month: number, day: number) => (year: string | undefined, today: string, schoolStarts: string) =>
  real(day, month, year, today, schoolStarts);
/** A holiday that moves: worked out once we know the year of its month. */
const moving = (month: number, find: (year: number) => string) => (year: string | undefined, today: string, schoolStarts: string): Found => ({
  day: find(Number(real(1, month, year, today, schoolStarts).day!.slice(0, 4))),
});
/** The third Monday in January: nth(1, 1, 3). */
const nth = (month: number, day: number, which: number) =>
  moving(month, (year) => addDays(iso(year, month, 1), ((day - weekday(iso(year, month, 1)) + 7) % 7) + 7 * (which - 1)));
const lastMondayOfMay = moving(5, (year) => addDays(iso(year, 5, 31), -((weekday(iso(year, 5, 31)) + 6) % 7)));

/** Easter Sunday, by the usual rule for the Gregorian calendar. */
export function easter(year: number): string {
  const century = Math.floor(year / 100);
  const golden = year % 19;
  const moon = (19 * golden + century - Math.floor(century / 4) - Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3) + 15) % 30;
  const sunday = (32 + 2 * (century % 4) + 2 * Math.floor((year % 100) / 4) - moon - (year % 4)) % 7;
  const late = Math.floor((golden + 11 * moon + 22 * sunday) / 451);
  const sum = moon + sunday - 7 * late + 114;
  return iso(year, Math.floor(sum / 31), (sum % 31) + 1);
}

const monthNumber = (name: string) => MONTHS.indexOf(name.slice(0, 3)) + 1;
const slashed: Make = (match, today, schoolStarts) => {
  const [month, day] = [Number(match[1]), Number(match[2])];
  return month >= 1 && month <= 12 && day <= 31 ? real(day, month, match[3], today, schoolStarts) : undefined;
};

/** The first rule that finds something wins. */
const RULES: readonly [RegExp, Make][] = [
  [new RegExp(String.raw`\b${MONTH}\.? ${DAY}${YEAR}\b`), (m, today, starts) => real(Number(m[2]), monthNumber(m[1]!), m[3], today, starts)],
  [new RegExp(String.raw`\b${DAY} (?:of )?${MONTH}\b${YEAR}`), (m, today, starts) => real(Number(m[1]), monthNumber(m[2]!), m[3], today, starts)],
  [/(?<![\d/-])(\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?(?![\d/-])/, slashed],
  [/^ (\d{1,2})-(\d{1,2}) $/, slashed],
  [
    /\b(20\d\d)-(\d\d)-(\d\d)\b/,
    (m, today, starts) => (Number(m[2]) >= 1 && Number(m[2]) <= 12 ? real(Number(m[3]), Number(m[2]), m[1], today, starts) : undefined),
  ],
  [/\bday after tomorrow\b/, (_, today) => ({ day: addDays(today, 2) })],
  [/\btomorrow\b|(?<!\b(?:la|esta) )\bma[ñn]ana\b/, (_, today) => ({ day: addDays(today, 1) })],
  [/\byesterday\b/, (_, today) => ({ day: addDays(today, -1) })],
  [/\bto(?:day|night)\b|\bhoy\b|\besta ma[ñn]ana\b|\bright now\b/, (_, today) => ({ day: today })],
  [/\b(this|next) week\b/, (m, today) => ({ week: addDays(today, -((weekday(today) + 6) % 7) + (m[1] === 'next' ? 7 : 0)) })],
  named('(?:winter|christmas|holiday) (?:break|vacation|recess)', pause('Winter break')),
  named('thanksgiving (?:break|vacation|week)', pause('Thanksgiving break')),
  named('spring break', pause('Spring break')),
  named('summer(?: break| vacation)?(?! (?:camp|class|school))', pause('Summer')),
  named('christmas eve', fixed(12, 24)),
  named('new years? eve', fixed(12, 31)),
  named('(?:christmas|xmas|navidad)(?: day)?(?! (?:tree|lights))', fixed(12, 25)),
  named('new years?(?: day)?', fixed(1, 1)),
  named('halloween', fixed(10, 31)),
  named('juneteenth', fixed(6, 19)),
  named('(?:4th|fourth) of july|independence day', fixed(7, 4)),
  named('veterans?(?: day)?', fixed(11, 11)),
  named('thanksgiving(?: day)?', nth(11, 4, 4)),
  named('mlk(?: day)?|martin luther king(?: jr)?(?: day)?', nth(1, 1, 3)),
  named('presidents?(?: day)?|ski week', nth(2, 1, 3)),
  named('memorial day', lastMondayOfMay),
  named('labor day', nth(9, 1, 1)),
  named('good friday', moving(4, (year) => addDays(easter(year), -2))),
  named('easter', moving(4, easter)),
  [new RegExp(String.raw`\b${WEEKDAY},? (?:the )?${DAY}\b`), (m, today) => dated(m[1]!, Number(m[2]), today)],
  [new RegExp(String.raw`\b(last |this |next )?${WEEKDAY}\b`), (m, today) => ({ day: near(m[2]!, m[1] === 'last ' ? -1 : 1, today) })],
];

const isNamed = (day: string, name: string) => WEEKDAYS[weekday(day)] === name.slice(0, 3);
function near(name: string, step: number, today: string): string {
  let day = addDays(today, step);
  while (!isNamed(day, name)) day = addDays(day, step);
  return day;
}
/** "Monday the 4th": the next Monday that is a 4th. */
function dated(name: string, date: number, today: string): Found | undefined {
  for (let day = today, i = 0; i < 400; day = addDays(day, 1), i++) {
    if (Number(day.slice(8)) === date && isNamed(day, name)) return { day };
  }
  return undefined;
}

/** `schoolStarts`: the first day of this school year, which decides the year of a date typed without one. */
export function typedDate(text: string, today: string, schoolStarts: string): TypedDate | undefined {
  const words = ` ${text.toLowerCase().normalize('NFC').replace(/[¿¡’'?!]/g, '').replace(/\s+/g, ' ')} `;
  for (const [pattern, make] of RULES) {
    const match = pattern.exec(words);
    const found = match && make(match, today, schoolStarts);
    if (found) return { ...found, rest: words.replace(pattern, ' ').replace(new RegExp(String.raw`\b${WEEKDAY}\b`), ' ').trim() };
  }
  return undefined;
}
