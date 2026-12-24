import { describe, expect, test } from 'vitest';
import { calendarFeed, loadCalendar } from '../src/index.ts';

const years = loadCalendar();
const feed = calendarFeed(years);
const events = feed.replaceAll('\r\n ', '').split('BEGIN:VEVENT').slice(1);
const about = (day: string) => events.filter((event) => event.includes(`DTSTART;VALUE=DATE:${day}`));

describe('the calendar file', () => {
  test('has every day off and short day once, each with its own id', () => {
    expect(events).toHaveLength(years.flatMap(({ off, short }) => [...off, ...short]).length);
    expect(new Set(events.map((event) => /UID:(.*)/.exec(event)![1])).size).toBe(events.length);
  });

  test('ends a break the day after its last day, as the format asks', () => {
    expect(about('20261221')).toHaveLength(1);
    expect(about('20261221')[0]).toContain('DTEND;VALUE=DATE:20270102');
    expect(about('20261221')[0]).toContain('SUMMARY:No school: Winter break');
  });

  test('says who a short day is for', () => {
    expect(about('20270317')[0]).toContain('SUMMARY:Short days for TK–8: Parent conferences');
    expect(about('20270603')[0]).toContain('SUMMARY:Last day of school (short day)');
  });

  test('keeps to the format: line ends, at most 75 bytes a line, commas escaped', () => {
    expect(feed.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(feed.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/);
    for (const line of feed.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(events[0]).toContain(`calendar\\, read ${years[0]!.source.checked}`);
  });
});
