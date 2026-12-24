import type { SchoolYear } from './calendar.ts';
import { add, type Day } from './days.ts';

const compact = (day: Day) => day.replaceAll('-', '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replaceAll('\n', '\\n');

/** Calendar files allow 75 bytes a line. A longer one goes on in the next, after a space. */
function fold(line: string): string {
  const lines = [''];
  let bytes = 0;
  for (const letter of line) {
    const size = Buffer.byteLength(letter);
    if (bytes + size > 75) {
      lines.push(' ');
      bytes = 1;
    }
    lines[lines.length - 1] += letter;
    bytes += size;
  }
  return lines.join('\r\n');
}

/** The district's days off and short days, as a calendar file (RFC 5545) that phones can subscribe to. */
export function calendarFeed(years: SchoolYear[]): string {
  const events = years.flatMap(({ off, short, source }) => {
    const event = (kind: string, title: string, { from, through }: { from: Day; through: Day }) => [
      'BEGIN:VEVENT',
      // Stays the same when a title changes, so a phone updates the event instead of adding another.
      `UID:${from}-${kind}@danville-hub`,
      `DTSTAMP:${compact(source.checked)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(from)}`,
      `DTEND;VALUE=DATE:${compact(add(through, 1))}`, // the day after the last one
      `SUMMARY:${escape(title)}`,
      `DESCRIPTION:${escape(`From the school district's calendar, read ${source.checked}. Unofficial. Schools can add short days of their own.\n${source.page}`)}`,
      'TRANSP:TRANSPARENT', // doesn't mark you as busy
      'END:VEVENT',
    ];
    return [
      ...off.flatMap((days) => event('off', `No school: ${days.why}`, days)),
      ...short.flatMap((days) =>
        event('short', days.grades === 'all' ? `${days.why} (short day)` : `Short ${days.from === days.through ? 'day' : 'days'} for TK–8: ${days.why}`, days),
      ),
    ];
  });
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Danville Hub//School days//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:School days (unofficial)',
      ...events,
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}
