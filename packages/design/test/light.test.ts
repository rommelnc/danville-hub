import { expect, test } from 'vitest';
import { lightAt, seasonOf, skyOf } from '../astro/light.ts';
import { orbsHtml, sunAndMoon } from '../astro/orbs.ts';
import { TOWNS } from '../preview/data.js';
import { scene } from '../preview/parts.js';
import { state } from '../preview/state.js';
import * as preview from '../preview/today.js';
import { towns } from '../astro/towns.ts';

test('the light matches the preview at every hour of the year', () => {
  for (let time = Date.UTC(2027, 0, 1, 8); time < Date.UTC(2028, 0, 1, 8); time += 36e5) {
    const now = new Date(time);
    const [day, clock] = now.toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).split(' ') as [string, string];
    expect(seasonOf(now), day).toBe(preview.seasonOf(day));
    for (const dark of [false, true]) {
      expect(skyOf(now, dark), `${day} ${clock}`).toBe(preview.skyOf(day, Number(clock.slice(0, 2)), dark));
    }
  }
});

test('the light works as text copied into a page, with nothing around it', () => {
  const copy = new Function(`return (${lightAt})`)() as typeof lightAt;
  const now = new Date('2026-12-25T01:30:00Z');
  expect(copy(now, false)).toEqual({ season: 'green', sky: 'evening' });
});

test('every town has the view the designer drew', () => {
  for (const [id, { name, px, py, view }] of Object.entries(towns)) {
    expect({ name, px, py, view }).toEqual({ name: TOWNS[id].name, px: TOWNS[id].px, py: TOWNS[id].py, view: TOWNS[id].view });
  }
});

test('the sun and the moon stand where the preview draws them, in every town', () => {
  const before = { ...state };
  const seen = new Set<string>();
  for (let i = 0; i < 1500; i++) {
    const now = new Date(Date.UTC(2027, 0, 1, 8) + i * 5 * 36e5); // every fifth hour, so every hour of the day comes up
    const [day, clock] = now.toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).split(' ') as [string, string];
    for (const [town, { view }] of Object.entries(towns)) {
      Object.assign(state, { day, hour: Number(clock.slice(0, 2)), town });
      const drawn = orbsHtml(now, view);
      expect(scene('home', '#today', ''), `${town}, ${day} ${clock}`).toContain(`<div aria-hidden="true">${drawn}</div>`);
      for (const [, name] of drawn.matchAll(/orb (sun|moon)/g)) seen.add(name!);
    }
  }
  Object.assign(state, before);
  expect([...seen].sort()).toEqual(['moon', 'sun']);
});

/** Height and direction from the ground, from the open-source library astronomy-engine 2, which isn't installed here. */
test.each([
  ['2026-12-24T18:00:00-08:00', 1.1, 59.5],
  ['2027-08-16T21:00:00-07:00', 12.6, 118.7],
  ['2027-10-15T18:30:00-07:00', 1.1, 71.9],
])('the moon is where it really is, to about a degree, at %s', (time, alt, az) => {
  const { moon } = sunAndMoon(new Date(time));
  expect(Math.abs(moon.alt - alt)).toBeLessThan(1.1);
  expect(Math.abs(moon.az - az)).toBeLessThan(1.1);
});

/** The same library's places, a small step from the moon toward the sun. */
test.each([
  ['2027-08-29T05:00:00-07:00', -157.8],
  ['2027-08-22T23:30:00-07:00', -123.1],
  ['2027-03-11T08:00:00-08:00', 64.6],
])('the moon’s lit side faces the sun, at %s', (time, turn) => {
  expect(Math.abs(sunAndMoon(new Date(time)).moon.turn - turn)).toBeLessThan(1.5);
});
