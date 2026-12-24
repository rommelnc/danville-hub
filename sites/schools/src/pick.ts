/** A school in the list, as people look for it. */
export interface Listed {
  /** The whole name: "Charlotte Wood Middle". */
  name: string;
  town: string;
}

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '');
const split = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean);
/** Words people add that tell no school from another. */
const SMALL = new Set(['school', 'schools', 'the', 'of', 'in', 'at', 'ca']);

/** Short or older words for a kind of school. */
const KIND: Record<string, string> = { hs: 'high', ms: 'middle', junior: 'middle', jr: 'middle' };

/** One letter missing, added, wrong or swapped with the next. */
function nearly(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const [x, y] = [a.slice(start), b.slice(start)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/**
 * The schools someone could mean by what they typed so far, in the list's order: part of a name ("char wood"), a town,
 * or the first letters ("cwms"). When nothing fits, the ones a letter away: "windermere".
 */
export function pickSchools<T extends Listed>(typed: string, schools: readonly T[]): T[] {
  const words = split(typed).filter((word, _, all) => !SMALL.has(word) || all.length === 1);
  if (words.length === 0) return [...schools];
  const joined = words.join('');
  if (words.length > 1 && /^(junior|jr)$/.test(words.at(-2)!) && words.at(-1) === 'high') words.pop(); // "junior high"
  const known = schools.map((school) => {
    const name = split(school.name);
    return { school, words: [...name, ...split(school.town), 'school'], run: name.join(''), letters: `${name.map((word) => word[0]).join('')}s` };
  });
  const whole = known.filter((its) => its.run === joined); // "San Ramon Valley High" is not another high school in San Ramon
  if (whole.length > 0) return whole.map(({ school }) => school);
  const sure = known.filter(
    (its) => words.every((word) => its.words.some((own) => own.startsWith(KIND[word] ?? word)) || (word.length > 1 && its.letters.startsWith(word))) || (joined.length > 2 && (its.run.startsWith(joined) || its.letters.startsWith(joined))),
  );
  const found = sure.length > 0 ? sure : known.filter((its) => words.every((word) => its.words.some((own) => own.startsWith(word) || nearly(word, own))));
  return found.map(({ school }) => school);
}
