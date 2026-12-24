// Matching what someone typed to what we have. A match is sure only when every word that matters is in the title
// or in the everyday words picked by hand for that item. Anything less is offered as "the closest", never as the answer.
// Words that say nothing about the subject; words that only help to choose between two good matches;
// and words so general that they can’t make a match on their own ("post office" is not the town office).
const SMALL = new Set("a about after all an and any anything are ask at be been by can come comes coming could did do does for from get gets getting give go goes going had has have having hello help here hi how i if in info information into is it its just kid kids child children know like look looking me my near need needs new not now of old on or our please put question rid should so some someone somewhere son daughter tell thank thanks that the their them there these they thing things this those to today tomorrow tonight up us want was we were what whats when where wheres which who whom whos why will with would yes yesterday you your".split(" "));
const SOFT = new Set("again back call contact day days first last late missing next no number numbers off out over phone still telephone yet".split(" "));
const GENERAL = new Set("address building card center city community county district early high home hour hours house license line morning night number numbers office offices open people phone public report saturday school service services station street sunday time town valley weekend weekends".split(" ").map((w) => stem(w)));

const clean = (text) => text.toLowerCase().replace(/pg ?(&|and) ?e\b/g, "pge").normalize("NFD").replace(/[\u0300-\u036f’']/g, "");
export const split = (text) => clean(text).split(/[^a-z0-9&]+/).filter(Boolean);
/** The words that carry the meaning, and the ones that only help: "the next day off school" is school, helped by next, day and off. */
export function meaning(text) {
  const all = split(text).filter((w) => !SMALL.has(w) && (w.length > 1 || /\d/.test(w))), hard = all.filter((w) => !SOFT.has(w));
  return hard.length ? { words: hard, soft: all.filter((w) => SOFT.has(w)) } : { words: all, soft: [] };
}

/** One form for a word's family: fence and fences, close and closed, swim and swimming. */
export function stem(word) {
  if (word.length < 4 || word === "parking") return word;   // parking a car is not a park
  return word.replace(/ies$|(?<=s|x|z|ch|sh)es$|(?<=[^s])s$/, (end) => (end === "ies" ? "y" : "")).replace(/(?<=\w{3})(ing|ed)$/, "").replace(/(?<=\w{2})e$/, "").replace(/([^aeiou])\1$/, "$1");
}
/** Words that are one letter away from one of ours, but mean something else. */
const REAL = new Set(["barking"]);   // not "backing" up
/** One letter missing, added, wrong or swapped: "garbge", "libary". Only for longer words, where it can't become another word by accident. */
export function typo(a, b) {
  if (REAL.has(a) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

// names: what people call the thing itself, worth as much as its title. also: words that only point to it.
const titleOf = (item) => `${item.need ?? item.q ?? item.what ?? item.name} ${item.names ?? ""}`;
const known = new Map();   // each item's words, worked out once
function wordsOf(item) {
  if (!known.has(item)) {
    const stems = (text) => new Set(split(text ?? "").map(stem));
    known.set(item, { title: stems(titleOf(item)), also: new Set([...stems(item.also), ...stems(item.who)]), all: split(`${titleOf(item)} ${item.also ?? ""} ${item.who ?? ""}`) });
  }
  return known.get(item);
}

/** The best matches first. typing: the last word may be unfinished, so "gar" finds garbage.
    sure: every word was found. near: most were. totals: how well each one fits. fixed: what we took the words to be, when a letter was off. */
export function find(items, text, { typing = false } = {}) {
  let { words, soft } = meaning(text), fixed = "";
  if (!words.length) return { items: [], sure: false, fixed };
  const has = (item, word, i) => {
    const { title, also, all } = wordsOf(item), forms = [word, words[i - 1] + word, word + words[i + 1]].map(stem);   // "street light" is "streetlight" too
    if (forms.some((w) => title.has(w))) return 3;
    if (forms.some((w) => also.has(w))) return 2;
    return typing && i === words.length - 1 && word.length > 1 && all.some((t) => t.startsWith(word)) ? 1 : 0;
  };
  const stranger = (w, i) => !items.some((item) => has(item, w, i));
  if (words.some(stranger)) {
    const every = [...new Set(items.flatMap((item) => wordsOf(item).all))];
    const better = words.map((w, i) => (stranger(w, i) ? every.find((t) => typo(w, t)) ?? w : w));
    if (better.some((w, i) => w !== words[i])) { words = better; fixed = better.join(" "); }
  }
  const scored = items.map((item) => {
    const s = words.map((w, i) => has(item, w, i)), { title, also } = wordsOf(item);
    const strong = words.some((w, i) => s[i] && !GENERAL.has(stem(w)));   // "this weekend" says nothing about building noise, though the item lists the word
    return { item, found: s.filter(Boolean).length, strong, fits: strong || s.includes(3), total: s.reduce((x, y) => x + y, 0) + soft.filter((w) => title.has(stem(w)) || also.has(stem(w))).length };
  });
  const sure = scored.some((x) => x.found === words.length && x.fits), enough = sure ? words.length : Math.ceil(words.length / 2);
  const kept = scored.filter((x) => x.found >= enough && (sure ? x.fits : x.strong)).sort((x, y) => y.found - x.found || y.total - x.total || !!y.item.front - !!x.item.front);
  const near = kept.length > 0 && kept[0].found > 1 && kept[0].found >= 0.7 * words.length;
  return { items: kept.map((x) => x.item), totals: kept.map((x) => x.total), sure, near, fixed, words: words.length + soft.length };
}
