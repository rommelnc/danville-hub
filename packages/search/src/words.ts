/**
 * Matches what someone typed to what we have. A match is sure only when every word that matters is in the title or in
 * the everyday words picked by hand for that item. Anything less is "the closest", never the answer.
 */
export interface Item {
  title: string;
  /** What people call the thing itself. Worth as much as its title. */
  names?: string;
  /** Everyday words that only point to it, some in Spanish. */
  also?: string;
  /** Words that fit it, but say too little to bring it up by themselves: "student" for bullying. */
  helps?: string;
  /** Whose it is: "Republic Services". */
  who?: string;
  /** Wins a tie. */
  front?: boolean;
}

export interface Match<T> {
  /** The best first. */
  items: T[];
  /** How well each one fits. */
  totals: number[];
  /** Every word was found. */
  sure: boolean;
  /** Most were. */
  near: boolean;
  /** What we took the words to be, when a letter was off. */
  fixed: string;
  /** How many words had a meaning. */
  words: number;
}

/** Words that say nothing about the subject. */
const SMALL = new Set(
  (
    'a about after all an and any anything are ask at be been by can come comes coming could did do does for ' +
    'from get gets getting give go goes going had has have having hello help here hi how i if in info ' +
    'information into is it its just kid kids child children know like look looking me my near need needs new ' +
    'not now of old on or our please put question rid should so some someone somewhere son daughter tell thank ' +
    'thanks that the their them there these they thing things this those to today tomorrow tonight up us want ' +
    'was we were what whats when where wheres which who whom whos why will with would yes yesterday you your ' +
    // Spanish
    'cuando de del donde el en es hay hoy la las los manana mi para pasa por que se tiro un una'
  ).split(' '),
);
/** Words that only help to choose between two good matches. */
const SOFT = new Set('again back call contact day days find first last late missing next no number numbers off out over phone still telephone yet'.split(' '));
/** Words so general that they can't make a match on their own: "post office" is not the town office. */
const GENERAL = new Set(
  (
    'address building card center city community county district early high home hour hours house license line ' +
    'morning night number numbers office offices open people phone public report saturday school service ' +
    'services station street sunday time town valley weekend weekends'
  )
    .split(' ')
    .map(stem),
);

export function split(text: string): string[] {
  const plain = text.toLowerCase().replace(/pg ?(&|and) ?e\b/g, 'pge').normalize('NFD').replace(/[\u0300-\u036f’']/g, '');
  return plain.split(/[^a-z0-9&]+/).filter(Boolean);
}

/** The words that carry the meaning, and the ones that only help: "the next day off school" is school, helped by next, day and off. */
export function meaning(text: string): { words: string[]; soft: string[] } {
  const all = split(text).filter((word) => !SMALL.has(word) && (word.length > 1 || /\d/.test(word)));
  const hard = all.filter((word) => !SOFT.has(word));
  return hard.length > 0 ? { words: hard, soft: all.filter((word) => SOFT.has(word)) } : { words: all, soft: [] };
}

/** One form for a word's family: fence and fences, close and closed, swim and swimming. */
export function stem(word: string): string {
  if (word.length < 4 || word === 'parking') return word; // parking a car is not a park
  return word
    .replace(/ies$|(?<=s|x|z|ch|sh)es$|(?<=[^s])s$/, (end) => (end === 'ies' ? 'y' : ''))
    .replace(/(?<=\w{3})(ing|ed)$/, '')
    .replace(/(?<=\w{2})e$/, '')
    .replace(/([^aeiou])\1$/, '$1');
}

/** One letter away from a word of ours, but another word: not "backing" up, "bleach" or "poison". */
const REAL = new Set('barking beach blending breeding cooking policy prison'.split(' '));

/** One letter missing, added, wrong or swapped: "garbge", "libary". Only for longer words, where it can't become another by accident. */
export function typo(a: string, b: string): boolean {
  if (REAL.has(a) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let same = 0;
  while (same < a.length && a[same] === b[same]) same++;
  const x = a.slice(same);
  const y = b.slice(same);
  const swapped = x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || swapped;
}

interface Words {
  title: Set<string>;
  also: Set<string>;
  helps: Set<string>;
  all: string[];
}
const known = new WeakMap<Item, Words>();
/** An item's words, worked out once. */
function wordsOf(item: Item): Words {
  let words = known.get(item);
  if (!words) {
    const title = split(`${item.title} ${item.names ?? ''}`);
    const also = split(`${item.also ?? ''} ${item.who ?? ''}`);
    const helps = split(item.helps ?? '');
    words = { title: new Set(title.map(stem)), also: new Set(also.map(stem)), helps: new Set(helps.map(stem)), all: [...title, ...also] };
    known.set(item, words);
  }
  return words;
}

/** How much a word in `helps` counts: less than any other. */
const HELPS = 0.5;

/** `typing`: the last word may be unfinished, so "gar" finds garbage. */
export function find<T extends Item>(items: readonly T[], text: string, typing = false): Match<T> {
  const { words: typed, soft } = meaning(text);
  let words = typed;
  let fixed = '';
  if (words.length === 0) return { items: [], totals: [], sure: false, near: false, fixed, words: 0 };

  const has = (item: T, word: string, i: number): number => {
    const { title, also, helps, all } = wordsOf(item);
    const forms = [word, `${words[i - 1] ?? ' '}${word}`, `${word}${words[i + 1] ?? ' '}`].map(stem); // "street light" is "streetlight" too
    if (forms.some((form) => title.has(form))) return 3;
    if (forms.some((form) => also.has(form))) return 2;
    if (typing && i === words.length - 1 && word.length > 1 && all.some((other) => other.startsWith(word))) return 1;
    return helps.has(stem(word)) ? HELPS : 0;
  };
  const isStrange = (word: string, i: number) => !items.some((item) => has(item, word, i));
  if (words.some(isStrange)) {
    const every = [...new Set(items.flatMap((item) => wordsOf(item).all))];
    const better = words.map((word, i) => (isStrange(word, i) ? (every.find((other) => typo(word, other)) ?? word) : word));
    if (better.some((word, i) => word !== words[i])) {
      words = better;
      fixed = better.join(' ');
    }
  }

  const scored = items.map((item) => {
    const scores = words.map((word, i) => has(item, word, i));
    const { title, also } = wordsOf(item);
    // "This weekend" says nothing about building noise, though the item lists the word.
    const strong = words.some((word, i) => scores[i] && !GENERAL.has(stem(word)) && scores[i] !== HELPS);
    const helped = soft.filter((word) => title.has(stem(word)) || also.has(stem(word))).length;
    return {
      item,
      found: scores.filter(Boolean).length,
      strong,
      fits: strong || scores.includes(3),
      total: scores.reduce((sum, score) => sum + score, 0) + helped,
    };
  });
  const sure = scored.some(({ found, fits }) => found === words.length && fits);
  const enough = sure ? words.length : Math.ceil(words.length / 2);
  const kept = scored
    .filter(({ found, fits, strong }) => found >= enough && (sure ? fits : strong))
    .sort((x, y) => y.found - x.found || y.total - x.total || Number(y.item.front ?? false) - Number(x.item.front ?? false));
  const best = kept[0]?.found ?? 0;
  return {
    items: kept.map(({ item }) => item),
    totals: kept.map(({ total }) => total),
    sure,
    near: best > 1 && best >= 0.7 * words.length,
    fixed,
    words: words.length + soft.length,
  };
}
