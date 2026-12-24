import { factText, type Content, type Source } from '@danville-hub/content';
import type { Danger } from '@danville-hub/search';
import { find } from '../who/list.ts';

/** What shows first when someone types a danger. */
export interface Card {
  title: string;
  /** What to do, in order. */
  text: string[];
  /** The least a Spanish reader needs. The danger words are in Spanish too. */
  spanish: string;
  buttons: Button[];
  /** Quiet colors, for someone in crisis or being hurt. */
  care?: boolean;
  sources: Source[];
}
export interface Button {
  says: string;
  phone: string;
  /** Opens a text message, not a call. When the text has to say a word, that word. */
  text?: true | string;
}

/** Everything that could be wrong or change is the name of a fact in hub/content/facts.yaml. */
interface Plan extends Pick<Card, 'title' | 'care'> {
  /** Names of facts, or IN_DANGER. Each is a paragraph, and so is each list of them. */
  text?: readonly (string | readonly string[])[];
  spanish?: string;
  buttons: readonly Button[];
}

const NOW: Button = { says: 'Call', phone: '911' };
/** On the cards where someone may not see that this is an emergency too. */
const IN_DANGER = 'If you’re in danger, call 911.';
const PGE: Button = { says: 'PG&E', phone: 'line-down-phone' };

const plans: Record<Danger, Plan> = {
  crisis: {
    title: 'You don’t have to handle this alone.',
    care: true,
    text: [['crisis-steps', IN_DANGER]],
    spanish: 'crisis-spanish',
    buttons: [{ says: 'Call', phone: 'crisis-phone' }, { says: 'Text', phone: 'crisis-phone', text: true }, NOW],
  },
  assault: {
    title: 'Has someone hurt you, or a child?',
    care: true,
    text: [IN_DANGER, 'assault-steps'],
    buttons: [NOW, { says: 'Sexual assault', phone: 'assault-phone' }, { says: 'Child abuse', phone: 'child-phone' }, { says: 'Domestic violence', phone: 'violence-phone' }],
  },
  trafficking: {
    title: 'Are you or someone forced into work or sex?',
    care: true,
    text: [IN_DANGER, 'trafficking-steps'],
    buttons: [NOW, { says: 'Human trafficking', phone: 'trafficking-phone' }, { says: 'Text HELP to', phone: 'trafficking-text', text: 'HELP' }, { says: 'Child abuse', phone: 'child-phone' }],
  },
  hurting: {
    title: 'Is someone hurting you, or a child?',
    care: true,
    text: [IN_DANGER, 'violence-steps'],
    buttons: [NOW, { says: 'Domestic violence', phone: 'violence-phone' }, { says: 'Child abuse', phone: 'child-phone' }],
  },
  gas: { title: 'Smell gas? Leave now.', text: ['gas-steps'], buttons: [NOW, PGE] },
  co: { title: 'Carbon monoxide? Get outside now.', text: ['carbon-monoxide-steps'], buttons: [NOW] },
  line: { title: 'Fallen or sparking line? Stay away.', text: ['line-steps', 'line-car-fire-steps', 'line-home-fire-steps'], buttons: [NOW, PGE] },
  fire: { title: 'Fire or smoke? Get out.', text: ['fire-steps'], buttons: [NOW] },
  poison: { title: 'Poison, or too much medicine?', text: ['poison-steps'], buttons: [NOW, { says: 'Poison Help', phone: 'poison-phone' }] },
  danger: { title: 'In danger? Call 911.', buttons: [NOW] },
};
const kinds = Object.keys(plans) as Danger[];

/** The names of every fact on a card. 911 is not one: nobody has to look it up. */
const factsOn = ({ text = [], spanish, buttons }: Plan) => [
  ...text.flat().filter((line) => line !== IN_DANGER),
  ...(spanish ? [spanish] : []),
  ...buttons.map(({ phone }) => phone).filter((phone) => phone !== NOW.phone),
];
export const cardFacts = kinds.flatMap((kind) => factsOn(plans[kind]));

/** Every card, with its facts filled in. */
export function dangerCards({ facts, sources }: Content): Record<Danger, Card> {
  const words = (name: string) => (name === NOW.phone ? name : factText(find(facts, name)));
  const card = (plan: Plan): Card => ({
    title: plan.title,
    care: plan.care,
    text: (plan.text ?? []).map((lines) => [lines].flat().map((line) => (line === IN_DANGER ? line : words(line))).join(' ')),
    spanish: `${plan.spanish ? `${words(plan.spanish)} ` : ''}Si está en peligro, llame al 911.`,
    buttons: plan.buttons.map((button) => ({ ...button, phone: words(button.phone) })),
    sources: [...new Set(factsOn(plan).map((name) => find(facts, name).source))].map((name) => find(sources, name)),
  });
  return Object.fromEntries(kinds.map((kind) => [kind, card(plans[kind])])) as Record<Danger, Card>;
}
