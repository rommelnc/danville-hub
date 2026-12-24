const MONTHS = 'January|February|March|April|June|July|August|September|October|November|December';
const DAYS = '(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?';
const COUNTS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|sixty|ninety|half an?';
const UNITS =
  'minutes?|hours?|days?|weeks?|months?|years?|dollars?|cents?|percent|foot|feet|inch(?:es)?|yards?|miles?|acres?|stor(?:y|ies)';

// "May" is left out: it is far more often a verb, and a date in May has a digit anyway.
const LOOKS_LIKE_A_FACT = new RegExp(
  [
    String.raw`[$#(]?\d(?:[\w.,:%/()-]*[\w%])?`,
    String.raw`\b(?:${MONTHS}|${DAYS})\b`,
    String.raw`\b(?:noon|midnight)\b`,
    String.raw`\b(?:${COUNTS})[ -](?:\w+ )?(?:${UNITS})\b`,
  ].join('|'),
  'gi',
);

/** Finds numbers, dates, times and amounts typed straight into the text, where no source backs them. */
export function looseFacts(text: string, notFacts: readonly string[] = []): string[] {
  let rest = text;
  for (const words of [...notFacts].sort((a, b) => b.length - a.length)) rest = rest.replaceAll(words, ' ');
  return [...rest.matchAll(LOOKS_LIKE_A_FACT)].map(([found]) => found);
}
