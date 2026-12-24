import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import { dangers, showsAlone, type Danger } from '@danville-hub/search';
import { expect, test } from 'vitest';
import { looseFacts } from '../../packages/content/src/loose-facts.ts';
import { dangerCards } from '../src/search/cards.ts';
import { cardHtml } from '../src/search/draw.ts';

const cards = dangerCards(loadContent(join(import.meta.dirname, '../content')));
const kinds = Object.keys(dangers) as Danger[];
const numbers = (kind: Danger) => cards[kind].buttons.map(({ phone }) => phone);

test.each(kinds)('the card for "%s" has a button for 911', (kind) => {
  expect(numbers(kind)).toContain('911');
});

test('911 is the first button, except for someone in crisis, who sees 988 first', () => {
  for (const kind of kinds) expect(numbers(kind)[0], kind).toBe(kind === 'crisis' ? '988' : '911');
  expect(cards.crisis.buttons).toContainEqual({ says: 'Text', phone: '988', text: true });
});

test('a card has the number of every hotline its words send people to', () => {
  expect(numbers('hurting')).toEqual(['911', '1-800-799-7233', '1-800-422-4453']);
  expect(numbers('assault')).toEqual(['911', '1-800-656-4673', '1-800-422-4453', '1-800-799-7233']);
  expect(numbers('trafficking')).toEqual(['911', '1-888-373-7888', '233733', '1-800-422-4453']);
  expect(numbers('gas')).toEqual(['911', '1-800-743-5000']);
  expect(numbers('line')).toEqual(['911', '1-800-743-5000']);
  expect(numbers('poison')).toEqual(['911', '1-800-222-1222']);
});

test('the cards for sexual assault and trafficking fit someone it happened to, and someone who saw it', () => {
  expect(cards.assault.title).toBe('Has someone hurt you, or a child?');
  expect(cards.trafficking.title).toBe('Are you or someone forced into work or sex?');
});

test('the button to text the trafficking hotline writes the word it needs', () => {
  const html = cardHtml(cards.trafficking, { icons: '', tiles: '' } as Parameters<typeof cardHtml>[1]);
  expect(html).toContain('href="sms:233733?&amp;body=HELP"><span>Text HELP to <span class="num">233733</span>');
  expect(cardHtml(cards.crisis, { icons: '', tiles: '' } as Parameters<typeof cardHtml>[1])).toContain('href="sms:988"');
});

test('the cards that show alone are the quiet ones, and they say when to call 911', () => {
  for (const kind of kinds) {
    expect(Boolean(cards[kind].care), kind).toBe(showsAlone(kind));
  }
  // Each one's first words go with its first button.
  expect(cards.crisis.text).toEqual([expect.stringMatching(/^Call or text 988.* If you’re in danger, call 911\.$/)]);
  expect(cards.line.text[0]).toContain('stay inside unless there’s a fire. Call 911'); // the first lines have to be right alone
  for (const kind of ['assault', 'trafficking', 'hurting'] as const) expect(cards[kind].text[0], kind).toBe('If you’re in danger, call 911.');
});

test('"stay inside" near a fallen line says what to do when something burns', () => {
  const words = cards.line.text.join(' ');
  expect(words).toMatch(/stay inside.*car and a fire starts, .*jump clear.*not touching the car when your feet hit.*home is on fire, get out/);
});

test('every card that says what to do links to the page that says so', () => {
  for (const kind of kinds.filter((name) => name !== 'danger')) expect(cards[kind].sources, kind).not.toEqual([]);
});

test('the words we wrote ourselves hide no fact', () => {
  expect(looseFacts(kinds.map((kind) => cards[kind].title).join('\n').replaceAll('911', ''))).toEqual([]);
});
