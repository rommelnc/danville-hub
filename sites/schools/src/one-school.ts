// What one school's page says, worked out from its facts. The page itself is hub/src/pages/school/[school].astro.
import type { Fact, Source } from '@danville-hub/content';
import type { School } from './schools.ts';

type Way = 'call' | 'email' | 'portal' | 'lines' | 'office';

/** One phone line. `letters` is there when a school splits them by last name: "A to E". */
export interface Line {
  phone: string;
  letters?: string;
}

const textOf = (fact: Fact | undefined) => (fact && 'text' in fact ? fact.text : undefined);
const phoneOf = (fact: Fact | undefined) => (fact?.kind === 'phone' ? fact.phone : undefined);

/** Notes that belong beside the button, and what it says there. */
const OPEN = { 'Open day and night.': 'The line is open day and night', "It's voicemail, so any hour works.": 'It’s voicemail, so any hour works' };

/** Hours as people say them: "Weekdays 7:30 to 4". A school is never open at 4 in the morning. */
export const brief = (hours: string) => hours.replace(/ [ap]\.m\./g, '').replace(/^Monday to Friday,/, 'Weekdays');

/** "your child's name and teacher, the date, and your name" as a list, each part with a capital. */
export const parts = (say: string) =>
  say.split(/, (?:and )?(?=(?:the|your|how|any|who) )/).map((part) => {
    const kid = part.replace("your child's", 'your kid’s').replaceAll("'", '’');
    return kid[0]!.toUpperCase() + kid.slice(1);
  });

export function oneSchool(school: School) {
  const { facts, gap, also } = school;
  const absence = (name: string) => facts.get(`absence-${name}`);
  const phone = phoneOf(absence('phone'));
  const email = absence('email');
  const portal = absence('online');
  const officePhone = phoneOf(facts.get('office-phone'))!;
  const officeHours = brief(textOf(facts.get('office-hours'))!);

  const lines: Line[] = [...facts].flatMap(([name, fact]) => {
    const [, from, to] = /^absence-phone-([a-z])-to-([a-z])$/.exec(name) ?? [];
    return from && to && fact.kind === 'phone' ? [{ phone: fact.phone, letters: `${from} to ${to}`.toUpperCase().replace(' TO ', ' to ') }] : [];
  });

  const prefers = (fact: Fact | undefined) => fact?.note?.startsWith('The school prefers');
  const way: Way =
    prefers(portal) ? 'portal' : prefers(email) ? 'email' : phone ? 'call' : lines.length > 0 ? 'lines' : email ? 'email' : portal ? 'portal' : 'office';
  const by = textOf(absence('by'));
  const what: Record<Way, string> = {
    call: by ? `Call <b>${by}</b>` : 'Call the <b>attendance line</b>',
    lines: by ? `Call your line <b>${by}</b>` : 'Call <b>your line</b>',
    email: by ? `Email the school <b>${by}</b>` : '<b>Email</b> the school',
    portal: 'Tell the school in the <b>parent portal</b>',
    office: 'Try the <b>office</b>',
  };
  const said = what[way] + (what[way].endsWith('.</b>') ? '' : '.');
  const alone = way === 'office' ? officePhone : way === 'call' && !gap ? phone : undefined;
  const note = absence('phone')?.note ?? '';
  const open = Object.entries(OPEN).find(([start]) => note.startsWith(start));
  const say = textOf(absence('say'));
  const ill = textOf(absence('ill'));

  return {
    way,
    /** The words after "Kid sick?", true on any day. */
    what: said,
    phone,
    /** What to say in search results. There's no room there to say why we doubt a number, so it leaves that one out. */
    summary: `Kid sick? ${said.replace(/<\/?b>/g, '')}${alone ? ` ${alone.replace(/^(\d{3})-/, '($1) ')}.` : ''}`,
    lines,
    email: email?.kind === 'email' ? email.email : undefined,
    portal: portal !== undefined,
    /** What to press after the first 1, by last name. */
    menu: [...(textOf(absence('menu')) ?? '').matchAll(/(\d) for (?:last names )?(\w+ to \w+)/g)].map(([, key, letters]) => ({ key: key!, letters: letters! })),
    /** Beside the button. */
    open: open?.[1],
    /** What to know about the line or the email address, in the school's order. */
    notes: [note.slice(open?.[0].length ?? 0).trim(), email?.note ?? ''].filter(Boolean),
    /** What to have ready. Empty when the school's pages don't say. */
    ready: say ? [...parts(say), ...(ill ? ['Their symptoms, briefly, if they’re ill'] : [])] : [],
    /** What happens if you leave something out, or wait. */
    rules: ['reason', 'clear'].flatMap((name) => textOf(absence(name)) ?? []),
    /** When another of the school's pages gives another time limit. */
    otherRule: textOf(absence('clear-too')),
    ill: !say && ill !== undefined,
    also,
    gap,
    office: {
      phone: officePhone,
      hours: officeHours,
      /** When another of the school's pages disagrees. */
      otherHours: [...facts].filter(([name]) => name.startsWith('office-hours-')).map(([, fact]) => brief(textOf(fact)!)),
      address: textOf(facts.get('office-address'))!,
    },
    bells: bells(facts),
  };
}

const KINDS = { regular: 'Most days', wednesday: 'Wednesdays', minimum: 'Short days' } as const;
const GRADES = [
  ['TK', /tk/],
  ['Kinder', /kindergarten/],
  ['1st', /grades?-1/],
  ['2nd to 5th', /to-5/],
] as const;

export interface BellTable {
  title: string;
  /** Each grade, with its time, and a second one when the class is split. */
  cells: { grade: string; times: string[] }[];
}

/** "8 to 11:30 a.m. for early birds, or 9 a.m. to 12:30 p.m." starts at 8 or 9, and ends at 11:30 or 12:30. */
export function startsAndEnds(text: string): { starts: string[]; ends: string[] } {
  const time = String.raw`(noon|\d{1,2}(?::\d\d)?)`;
  const all = [...text.matchAll(new RegExp(String.raw`${time}(?: [ap]\.m\.)? to ${time}`, 'g'))];
  return { starts: all.map(([, start]) => start!), ends: all.map(([, , end]) => end!) };
}

/** Bell times, by grade in an elementary school and in one line for each kind of day elsewhere. */
function bells(facts: School['facts']) {
  const times = [...facts].flatMap(([name, fact]) => {
    const [, kind, group = ''] = /^bell-(regular|wednesday|minimum)-?(.*)$/.exec(name) ?? [];
    return kind ? [{ kind: kind as keyof typeof KINDS, group, text: textOf(fact)! }] : [];
  });
  const table = (title: string, kind: keyof typeof KINDS, which: 'starts' | 'ends'): BellTable => ({
    title,
    cells: GRADES.map(([grade, pattern]) => ({
      grade,
      times: [...new Set(times.filter((time) => time.kind === kind && pattern.test(time.group)).flatMap(({ text }) => startsAndEnds(text)[which]))],
    })),
  });
  const byGrade = times.some(({ group }) => group);
  const notes = [...facts].filter(([name]) => name.startsWith('bell-')).flatMap(([, { note }]) => note?.match(/[^.]+\./g) ?? []);
  const unique = [...new Set(notes.map((note) => note.trim()))];
  const complete = times.some(({ kind }) => kind === 'regular');
  return {
    tables: byGrade ? [...(['regular', 'wednesday', 'minimum'] as const).map((kind) => table(KINDS[kind], kind, 'ends')), table('School starts, most days', 'regular', 'starts')] : [],
    rows: byGrade ? [] : times.map(({ kind, text }) => ({ days: KINDS[kind], text: brief(text) })),
    /** "8:15, or 9:30 on Wednesday", when that is all the school's page says. */
    starts: facts.has('bell-starts') ? brief(textOf(facts.get('bell-starts'))!) : undefined,
    /** Whether we know when school lets out on an ordinary day. */
    complete,
    /** Whether we know it for short days too. */
    short: times.some(({ kind }) => kind === 'minimum'),
    notes: unique.filter((note) => note.startsWith('In ')),
    /** Why the times could be wrong. */
    doubts: unique.filter((note) => !note.startsWith('In ')),
  };
}

/** The pages behind the facts whose names begin with one of these, each once. */
export function sourcesOf({ facts }: School, sources: ReadonlyMap<string, Source>, ...beginnings: string[]) {
  const ids = new Set([...facts].filter(([name]) => beginnings.some((start) => name.startsWith(start))).map(([, { source }]) => source));
  return [...ids].map((id) => sources.get(id)!);
}

/** The day we last read the page we read longest ago. */
export const checkedOn = ({ facts }: School) => [...facts.values()].map(({ checked }) => checked).sort()[0]!;
