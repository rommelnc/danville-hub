const NUMBERS =
  'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|' +
  'twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|dozen|half an?';
const BETWEEN = `${NUMBERS}|and|square|cubic|business|calendar|working|school|full|more`;
const UNITS =
  "minutes?|hours?|days?|weeks?|months?|years?|dollars?|cents?|percent|foot|feet|ft|inch(?:es)?|yards?|miles?|acres?|" +
  "pounds?|gallons?|stor(?:y|ies)|o['’]clock";
const HOLIDAYS =
  "Thanksgiving|Christmas|Juneteenth|New Year['’]?s|(?:Labor|Memorial|Veterans|Independence|Presidents['’]?) Day";

/** Capitals matter for these: "Sat" and "March" are also ordinary words. */
const NAMES = new RegExp(
  [
    String.raw`\b(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b`,
    String.raw`\b(?:January|February|March|April|June|July|August|September|October|November|December)\b`,
    String.raw`\b(?:in|until|by|since|from|before|after|through|during|early|late|mid|the|this|every|each|next|last)[ -]May\b`,
    String.raw`\b(?:${HOLIDAYS})\b`,
  ].join('|'),
  'g',
);

const NUMBERS_AND_TIMES = new RegExp(
  [
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`,
    String.raw`[$#(]?[\d¼½¾⅓⅔⅛⅜⅝⅞](?:[\w.,:%/()¼½¾⅓⅔⅛⅜⅝⅞-]*[\w%])?`,
    String.raw`\b(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|weekdays?|weekends?)\b`,
    String.raw`\b(?:noon|midnight)\b`,
    String.raw`\b(?:${NUMBERS})(?:[ -](?:${BETWEEN})){0,4}[ -](?:${UNITS})\b`,
    String.raw`\b(?:hundreds?|thousands?|millions?)\b`,
  ].join('|'),
  'gi',
);

/**
 * Finds numbers, dates, times, amounts and email addresses typed straight into the text, where no
 * source backs them. It can't notice every fact: docs/design/content.md lists what gets through.
 */
export function looseFacts(text: string, notFacts: readonly string[] = []): string[] {
  let rest = text;
  for (const words of [...notFacts].sort((a, b) => b.length - a.length)) {
    // Whole words only, so "Step 1" doesn't also excuse "Step 12".
    rest = rest.replaceAll(new RegExp(String.raw`(?<![\w$.])${escape(words)}(?!\w|[.,:]\d)`, 'g'), ' ');
  }
  return [NAMES, NUMBERS_AND_TIMES]
    .flatMap((pattern) => [...rest.matchAll(pattern)])
    .sort((a, b) => a.index - b.index)
    .map(([found]) => found);
}

/** Makes text safe to use inside a pattern. Node 24 has RegExp.escape, but we also support 22. */
function escape(words: string): string {
  return words.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}
