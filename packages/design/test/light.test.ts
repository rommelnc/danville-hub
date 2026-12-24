import { expect, test } from 'vitest';
import { lightAt, seasonOf, skyOf } from '../astro/light.ts';
import { orbsHtml } from '../astro/orbs.ts';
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
