import type { Fact } from './schema.ts';

/** After this many days without a check, a page tells the reader the fact may be old. */
export const STALE_AFTER_DAYS = 90;

export function isStale(fact: Fact, today: string): boolean {
  return (Date.parse(today) - Date.parse(fact.checked)) / 86_400_000 > STALE_AFTER_DAYS;
}

/** Today's date where our readers are, as YYYY-MM-DD. */
export function todayHere(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
}

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

/** A fact the way a reader sees it. */
export function factText(fact: Fact): string {
  switch (fact.kind) {
    case 'date': {
      const on = day.format(new Date(fact.on));
      return fact.until ? `${on} to ${day.format(new Date(fact.until))}` : on;
    }
    case 'phone':
      return fact.phone;
    case 'email':
      return fact.email;
    default:
      return fact.text;
  }
}
