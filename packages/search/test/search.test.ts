// Real words people typed while we tested the design preview, and what each must bring up first.
// The day is Thursday, December 24, 2026, at noon, in Danville.
import { beforeEach, describe, expect, test } from 'vitest';
import { answerFor, answerForBreak, answerForWeek } from '../../design/preview/school.js';
import { state } from '../../design/preview/state.js';
import { libraryOn, townOn } from '../../design/preview/today.js';
import phrases from '../../design/test/phrases.json' with { type: 'json' };
import { dangerIn, dangerReader, dangers, everyday, search, showsAlone, type Asked, type Danger, type Options, type Results } from '../src/index.ts';
import { sample, type Town } from './sample.ts';

const NOON: Options<Town> = { town: 'danville', today: '2026-12-24', hour: 12 };
const look = (text: string, options: Partial<Options<Town>> = {}) => search(text, sample, { ...NOON, ...options });

// The design's phrases give the words a reader sees first, so say here what a page would say.
const CARD: Record<Danger, string> = {
  crisis: 'You don’t have to handle this alone.',
  hurting: 'Is someone hurting you, or a child?',
  gas: 'Smell gas? Leave now.',
  co: 'Carbon monoxide? Get outside now.',
  line: 'Stay away from it, and call 911.',
  fire: 'Fire or smoke? Get out.',
  poison: 'Poison, or too much medicine?',
  danger: 'In danger? Call 911.',
};
function says(asked: Asked, town: Town): string {
  switch (asked.about) {
    case 'school':
      return answerFor(asked.day, asked.level)[0]!;
    case 'school-week':
      return answerForWeek(asked.monday)[0]!;
    case 'school-break':
      return answerForBreak(asked.name, asked.year)[0]!;
    case 'hours':
      return (asked.office === 'library' ? libraryOn(asked.day, town) : townOn(asked.day, asked.office === 'permits'))[0]!;
    case 'no-such-day':
      return asked.says;
  }
}
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const capitals = (name: string) => name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
/** What a reader sees first. */
function first({ danger, place, school, asked, groups, town, found }: Results<Town>): string | undefined {
  if (danger) return CARD[danger];
  if (school) return school.href ? `${school.name} ${school.kind}` : `We haven’t written ${school.name} ${school.kind}’s page yet.`;
  if (place) return capitals(place.name);
  if (asked) return plain(says(asked, town));
  return found === 'none' ? undefined : groups[0]?.items[0]?.title;
}

beforeEach(() => {
  Object.assign(state, { day: NOON.today, hour: NOON.hour, town: NOON.town });
});

describe('danger', () => {
  test.each(phrases.help)('help comes first for "%s"', (text = '', card) => {
    const found = look(text);
    expect(first(found)).toBe(card);
    expect(found.go).toBeUndefined();
  });

  test('someone in crisis or being hurt sees help and nothing else', () => {
    const alone = phrases.help.map(([text = '']) => look(text)).filter(({ danger }) => showsAlone(danger));
    expect(alone.length).toBeGreaterThan(50);
    for (const { groups, asked, place, school } of alone) expect([groups, asked, place, school]).toEqual([[], undefined, undefined, undefined]);
  });

  test('beside a card, what was asked for still shows, and no number twice', () => {
    expect(titles(look('fire department phone number'))).toContain('Fire district, when it’s not an emergency');
    for (const [text = ''] of phrases.help) {
      const { danger, groups } = look(text);
      const numbers = groups.flatMap((group) => (group.kind === 'offices' ? group.items.map(({ phone }) => phone) : []));
      expect(numbers.filter((number) => number && sample.onCard[danger!]?.includes(number)), text).toEqual([]);
    }
  });

  // Without the next two, someone could take a word like "suicide" off the list and no test would notice.
  const idle = (texts: string[], list: readonly string[], without: (line: string) => typeof dangerIn) =>
    list.filter((line) => {
      const read = without(line);
      return texts.every((text) => read(text) === dangerIn(text));
    });
  test.each(Object.keys(dangers) as Danger[])('every danger under "%s" is needed by a phrase', (kind) => {
    const texts = phrases.help.map(([text = '']) => text);
    expect(idle(texts, dangers[kind], (line) => dangerReader({ ...dangers, [kind]: dangers[kind].filter((other) => other !== line) }))).toEqual([]);
  });
  test('every everyday name is needed by a phrase', () => {
    expect(idle(phrases.calm, everyday, (line) => dangerReader(dangers, everyday.filter((other) => other !== line)))).toEqual([]);
  });

  test.each(phrases.calm)('"%s" is no reason for an alarm', (text) => {
    expect(dangerIn(text)).toBeUndefined();
  });

  test('one wrong letter in a danger word still brings up help', () => {
    for (const text of ['suicde', 'overdoes', 'seisure', 'my baby is chokin', 'intrudr', 'earthqake', 'ambulence', 'carbon monoxid']) expect(dangerIn(text), text).toBeDefined();
    for (const text of ['cooking class', 'dog breeding', 'blending in']) expect(dangerIn(text), text).toBeUndefined();
  });
});

const titles = ({ groups }: Results<Town>) => groups.flatMap(({ items }) => items.map(({ title }) => title));

describe('answers', () => {
  test.each(phrases.sure.map(([text = '', shows, go]) => [text, shows, go || undefined]))('"%s" shows "%s"', (text = '', shows, go) => {
    const found = look(text);
    expect(first(found)).toBe(shows);
    expect(found.go, 'where the Enter key leads').toBe(go);
    expect(found.found).toBe('sure');
    expect(found.danger).toBeUndefined();
  });

  test.each(phrases.spelling)('"%s" asks what was meant', (text = '', shows) => {
    const found = look(text);
    expect(first(found)).toBe(shows);
    expect(found.found).toBe('spelling');
    expect(found.fixed).toBeTruthy();
    expect(found.go).toBeUndefined();
  });

  test.each(phrases.closest)('"%s" is offered as the closest, never as the answer', (text = '', shows) => {
    const found = look(text);
    expect(first(found)).toBe(shows);
    expect(found.found).toBe('closest');
    expect(found.go).toBeUndefined();
  });

  test.each(phrases.none)('says it doesn’t have "%s"', (text) => {
    const { found, danger, place, asked } = look(text);
    expect([found, danger, place, asked]).toEqual(['none', undefined, undefined, undefined]);
  });

  test('nothing typed finds nothing', () => {
    for (const text of ['', '  ', 'a', '??']) expect(look(text)).toMatchObject({ found: 'empty', groups: [] });
  });

  test('the last word can be unfinished', () => {
    expect(titles(look('garb', { typing: true }))).toContain('What day is my garbage picked up?');
    expect(look('garb').found).not.toBe('sure');
  });

  test('another town answers when it is named', () => {
    const found = look('garbage san ramon');
    expect(found).toMatchObject({ town: 'san-ramon', place: { name: 'san ramon', moved: true }, go: undefined });
    const who = found.groups.flatMap((group) => (group.kind === 'offices' ? group.items.map((office) => office.who) : []));
    expect(who.join()).toContain('ACI');
    expect(who.join()).not.toContain('Republic');
  });

  test('"is school open" means tomorrow once today’s classes are over', () => {
    expect(look('is school open', { hour: 14 }).asked).toMatchObject({ day: '2026-12-24' });
    expect(look('is school open', { hour: 15 }).asked).toMatchObject({ day: '2026-12-25' });
  });
});
