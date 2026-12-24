import { expect, test } from 'vitest';
import { loadSchools } from '../src/index.ts';
import { pickSchools } from '../src/pick.ts';

const { schools } = loadSchools();
const pick = (typed: string) => pickSchools(typed, schools).map(({ name }) => name);

test('nothing typed shows every school', () => {
  expect(pick('')).toHaveLength(36);
  expect(pick('  ')).toHaveLength(36);
});

test('finds every school by its whole name, and while it is being typed', () => {
  for (const { name } of schools)
    for (let letters = 1; letters <= name.length; letters++) expect(pick(name.slice(0, letters)), `"${name.slice(0, letters)}"`).toContain(name);
  for (const { name } of schools) expect(pick(`${name} School`)).toEqual([name]);
});

test('finds a school by any word, a town, the kind of school, or how people write it', () => {
  expect(pick('wood')).toEqual(['Charlotte Wood Middle']);
  expect(pick('green brook')).toEqual(['Greenbrook Elementary']);
  expect(pick('cal high')).toEqual(['California High']);
  expect(pick('alamo')).toEqual(schools.filter(({ town, name }) => town === 'Alamo' || name.startsWith('Alamo')).map(({ name }) => name));
  expect(pick('san ramon').length).toBeGreaterThan(10); // the town, not only the high school named after it
  expect(pick('danville middle')).toEqual(schools.filter(({ town, level }) => town === 'Danville' && level === 'middle').map(({ name }) => name));
  expect(pick('SRVHS')).toEqual(['San Ramon Valley High']);
  expect(pick('cwms')).toEqual(['Charlotte Wood Middle']);
});

test('reads a town with its state, and short words for the kind of school', () => {
  expect(pick('san ramon ca')).toEqual(pick('san ramon'));
  expect(pick('Danville, CA')).toEqual(pick('danville'));
  expect(pick('hs')).toEqual(pick('high'));
  expect(pick('danville ms')).toEqual(pick('danville middle'));
  expect(pick('junior high')).toEqual(pick('middle'));
  expect(pick('monte vista hs')).toEqual(['Monte Vista High']);
  expect(pick('srv high')).toEqual(['San Ramon Valley High']);
  expect(pick('dv high')).toEqual(['Dougherty Valley High']);
});

test('forgives one wrong letter, only when nothing fits', () => {
  expect(pick('windermere')).toEqual(['Windemere Ranch Middle']);
  expect(pick('montivideo')).toEqual(['Montevideo Elementary']);
  expect(pick('montair')).toEqual(['Montair Elementary']);
});

test('says nothing fits rather than guess', () => {
  expect(pick('lincoln')).toEqual([]);
  expect(pick('zzz')).toEqual([]);
});
