// Real words people typed while we tested the design preview, and what each must bring up first.
// The day is Thursday, December 24, 2026, at noon, in Danville.
import { beforeEach, describe, expect, test } from 'vitest';
import { answerFor, answerForBreak, answerForWeek } from '../../design/preview/school.js';
import { state } from '../../design/preview/state.js';
import { libraryOn, townOn } from '../../design/preview/today.js';
import phrases from '../../design/test/phrases.json' with { type: 'json' };
import { dangerIn, dangerReader, dangers, everyday, search, showsAlone, type Asked, type Danger, type Event, type Options, type Results } from '../src/index.ts';
import ours from './phrases.json' with { type: 'json' };
import { sample, type Town } from './sample.ts';

const NOON: Options<Town> = { town: 'danville', today: '2026-12-24', hour: 12 };
const look = (text: string, options: Partial<Options<Town>> = {}) => search(text, sample, { ...NOON, ...options });

// The design's phrases give the words a reader sees first, so say here what a page would say.
// Its list is frozen, so these are its titles. Two cards have newer ones: hub/test/cards.test.ts.
const CARD: Record<Danger, string> = {
  crisis: 'You don’t have to handle this alone.',
  assault: 'Is someone hurting you, or a child?',
  trafficking: 'Is someone hurting you, or a child?',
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

  // The design's list is frozen with its preview. What fails a real person from now on goes in ours.
  test.each(ours.help)('"%s" brings up help for %s', (text = '', danger) => {
    const found = look(text);
    expect(found.danger).toBe(danger);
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
    const texts = [...phrases.help, ...ours.help].map(([text = '']) => text);
    expect(idle(texts, dangers[kind], (line) => dangerReader({ ...dangers, [kind]: dangers[kind].filter((other) => other !== line) }))).toEqual([]);
  });
  test('every everyday name is needed by a phrase', () => {
    expect(idle([...phrases.calm, ...ours.calm], everyday, (line) => dangerReader(dangers, everyday.filter((other) => other !== line)))).toEqual([]);
  });

  test.each([...phrases.calm, ...ours.calm])('"%s" is no reason for an alarm', (text) => {
    expect(dangerIn(text)).toBeUndefined();
  });

  test('beside a card, a wild guess stays away and Enter leads nowhere', () => {
    expect(look('fire on january 15').go).toBeUndefined();
    expect(look('alamo elementary').go).toBe('#alamo-elementary');
    expect(look('fire at alamo elementary')).not.toHaveProperty('go', '#alamo-elementary');
    expect(look('gas smell at the kitchen').go).toBeUndefined();
    for (const [text = ''] of phrases.help) expect(look(text).found, text).toBe('sure');
  });

  test('one wrong letter in a danger word still brings up help', () => {
    for (const text of ['suicde', 'overdoes', 'seisure', 'my baby is chokin', 'intrudr', 'earthqake', 'ambulence', 'carbon monoxid', 'im so depresed', 'depresion']) expect(dangerIn(text), text).toBeDefined();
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

  test('a break with a place or a year is still a break, and no burglary', () => {
    expect(look('spring break in alamo')).toMatchObject({ asked: { about: 'school-break', name: 'Spring break' }, place: { town: 'alamo' }, go: undefined });
    expect(look('spring break in alamo').danger).toBeUndefined();
    expect(look('when is spring break in 2027').asked).toEqual({ about: 'school-break', name: 'Spring break', year: '2027' });
    expect(look('spring break').go).toBe('#school');
  });

  test('Enter never goes past a card about another town', () => {
    for (const text of ['january 15 alamo', 'winter break in san ramon', 'garbage san ramon']) expect(look(text), text).toMatchObject({ place: { moved: true }, go: undefined });
  });

  test('Enter never skips something else found for that day', () => {
    const only = { answers: [{ title: 'Trees on January 5', href: '#trees' }], offices: [], hours: [] };
    const trees = (dates: Event[]) => search('trees january 5', { ...sample, inTown: () => ({ ...only, dates }) }, NOON);
    expect(trees([]).go).toBe('#trees');
    const both = trees([{ title: 'Trees go out', from: '2027-01-05' }]);
    expect(both.groups.map(({ kind }) => kind)).toEqual(['dates', 'answers']);
    expect(both.go).toBeUndefined();
  });

  test('another town’s results have no guides for this one', () => {
    expect(look('kitchen permit').groups.map(({ kind }) => kind)).toContain('guides');
    expect(look('kitchen permit alamo').groups.map(({ kind }) => kind)).not.toContain('guides');
  });

  test('dates that are over are not offered', () => {
    const closings = (today: string) => {
      state.day = today;
      return look('library closed', { today }).groups.flatMap((group) => (group.kind === 'dates' ? group.items.map(({ from }) => from) : []));
    };
    expect(closings('2026-12-24')[0]).toBe('2026-12-24');
    expect(closings('2026-12-26')[0]).toBe('2026-12-31');
  });
});
