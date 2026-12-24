// The search as a reader meets it: our own offices, dates and cards, drawn. The rules alone are tested in packages/search.
import { dangerIn } from '@danville-hub/search';
import { describe, expect, test } from 'vitest';
import design from '../../packages/design/test/phrases.json' with { type: 'json' };
import ours from '../../packages/search/test/phrases.json' with { type: 'json' };
import { searchOn } from './search-data.ts';

const look = searchOn('2026-12-24');
const first = (words: string) => look(words).lines[0];
const help = [...design.help, ...ours.help].map(([words = '']) => words);

describe('danger', () => {
  test('every danger phrase puts a card with 911 first', () => {
    for (const words of help) {
      const { html } = look(words);
      expect(html, words).toMatch(/^<div class="hit (urgent|care)" role="alert">/);
      expect(html.slice(0, html.indexOf('</div>')), words).toContain('href="tel:911"');
    }
  });

  test('911 and 988 come first whenever we aren’t sure what someone means', () => {
    for (const words of [...design.none, ...design.closest.map(([text = '']) => text), 'я в опасности', '救命']) {
      const { html, found } = look(words);
      expect(['closest', 'none'], words).toContain(found.found);
      expect(html, words).toMatch(/^<p class="sos loud">.*tel:911.*tel:988.*sms:988/);
    }
  });

  test('911 and 988 come first for a safety office too, and for a misspelling', () => {
    for (const words of ['loud party', 'bleach', 'pills', 'power line', 'wire', 'my husband', 'hotline', 'garbge']) expect(look(words).html, words).toMatch(/^<p class="sos loud">/);
    for (const words of ['week of dec 28', 'week of thanksgiving']) expect(look(words).html, words).not.toContain('Holiday pickup');
    for (const words of ['fire station', 'trash', 'library', 'my power is out', 'jan 15']) expect(look(words).html, words).not.toContain('sos loud');
    expect(first('hay clases hoy')).toBe('No school on Thursday, December 24.');
    expect(first('clases mañana')).toBe('No school on Friday, December 25.');
    for (const words of ['clases hoy en la mañana', '¿hay clases esta mañana?']) expect(searchOn('2027-01-08')(words).found.asked, words).toMatchObject({ about: 'school', day: '2027-01-08' });
    expect(look('mi hijo está enfermo').html).toContain('/school/all/');
    expect(look('prison').found.danger).toBeUndefined();
    expect(look('gas is leeking').html).toMatch(/^<div class="hit urgent"/);
  });

  test('the technical lead’s phrases', () => {
    expect(first('toddler ate tylenol')).toBe('Poison, or too much medicine?');
    expect(first('ready to die')).toBe('You don’t have to handle this alone.');
    expect(first('nobody cares if i die')).toBe('You don’t have to handle this alone.');
    expect(dangerIn('shooting range')).toBeUndefined();
  });

  test('harassment shows the 911 card, then the police and where the district takes reports', () => {
    const { html } = look('harassment');
    expect(html).toMatch(/^<div class="hit urgent"/);
    expect(html).toContain('Police, when it’s not an emergency');
    expect(html).toContain('Report bullying or a threat');
  });

  test('911 comes right after the first lines of every card', () => {
    for (const words of help) expect(look(words).html.split('<p class="do">')[0]!.match(/<p/g)!.length, words).toBeLessThan(3);
    expect(look('power line down').lines.at(-1)).toMatch(/^From /);
  });

  test('every card has a line in Spanish, marked as Spanish', () => {
    for (const words of help) expect(look(words).html, words).toMatch(/<p lang="es">.*llame al 911/);
  });

  test('no number shows twice', () => {
    const { html } = look('smell gas pge');
    expect(html.match(/tel:\+18007435000/g)).toHaveLength(1);
  });
});

describe('what people look for', () => {
  test('the water company’s words don’t push out who else can help', () => {
    for (const town of ['danville', 'san-ramon', 'alamo'] as const) {
      const offices = (words: string) => searchOn('2026-12-24', town)(words).found.groups.flatMap(({ kind, items }) => (kind === 'offices' ? items.map(({ title }) => title) : []));
      expect(offices('broken water main')[0], town).toMatch(/^Water/);
      expect(offices('broken toilet'), town).toContain('Sewer spilling or backing up');
      expect(offices('broken sewer pipe')[0], town).toMatch(/^Sewer/);
      expect(searchOn('2026-12-24', town)('broken gas pipe').found.danger, town).toBe('gas');
      expect(offices('leaking pipe').join(), town).not.toContain('gas');
      expect(offices('broken water heater')[0], town).toBe('Building permit');
      expect(offices('main number').join(), town).not.toContain('Water');
    }
    expect(look('main number').html).toContain('Town of Danville, main office');
    // Two agencies share San Ramon.
    for (const words of ['sewer pipe', 'broken sewer pipe', 'burst sewer pipe']) expect(searchOn('2026-12-24', 'san-ramon')(words).html, words).toContain('Sewer, in south San Ramon');
    expect(searchOn('2026-12-24', 'san-ramon')('broken cart').html).toContain('Garbage pickup');
  });

  test.each([
    ['broken water main', 'Water'],
    ['donde tiro pintura', 'Paint, chemicals and other hazardous waste'],
    ['donde tiro las pilas', 'What goes in which cart'],
    ['trash', 'Garbage pickup'],
    ['basura', 'Garbage pickup'],
    ['do i need a permit to move my sink', 'Building permit'],
    ['is the permit office open today', 'Building permit'],
    ['tree removal', 'What you can build, and where'],
    ['pothole', 'Pothole or broken streetlight'],
    ['my power is out', 'Power is out'],
    ['toilet overflowing', 'Sewer spilling or backing up'],
    ['coyote', 'Lost or stray animal'],
    ['rats', 'Mosquitoes, rats and ticks'],
    ['library hours', 'Danville Library'],
    ['loud party', 'Police, when it’s not an emergency'],
    ['se fue la luz', 'Power is out'],
    ['cuando pasa la basura', 'Garbage pickup'],
    ['ratas', 'Mosquitoes, rats and ticks'],
    ['bache', 'Pothole or broken streetlight'],
    ['ruido', 'Police, when it’s not an emergency'],
    ['horario de la biblioteca', 'Danville Library'],
    ['enroll my kid', 'Public schools'],
    ['city hall', 'Anything else at the town'],
  ])('"%s" brings up "%s" first', (words, need) => {
    const { found, lines } = look(words);
    expect(found.found).toBe('sure');
    expect(lines[lines.indexOf('Who to call') + 1]).toBe(need);
  });

  test('a report card is in the guide for school families', () => {
    const { found, html } = look('report card');
    expect(found.found).toBe('sure');
    expect(html).toContain('/school/find/');
  });

  test('a day gets the school answer, then what else is different', () => {
    expect(look('jan 18').lines.slice(0, 6)).toEqual([
      'No school on Monday, January 18.',
      'It’s Martin Luther King Jr. Day.',
      'Students are back the next day.',
      'See the whole school year',
      'Also that day',
      expect.stringContaining('We don’t know if town offices are open on Martin Luther King Jr. Day'),
    ]);
    expect(look('jan 18').lines.join()).toContain('Library closing days');
    expect(look('jan 18').found.go).toBe('/school/?day=2027-01-18');
  });

  test('an office’s hours on a day, and an honest answer past the end of its list', () => {
    expect(first('is town hall open today')).toBe('Town offices are open 8:30 to 5 on Thursday, December 24.');
    expect(look('town hall dec 28').lines.slice(0, 2)).toEqual(['Town offices are closed on Monday, December 28.', 'They open again Monday, January 4 at 8:30.']);
    expect(first('town hall jan 18')).toBe('We don’t know if town offices are open on Monday, January 18.');
    // San Ramon's city offices stay closed between Christmas and New Year.
    for (const words of ['city offices closed', 'city offices december 28']) expect(searchOn('2026-12-24', 'san-ramon')(words).lines.join().replaceAll('\u00a0', ' '), words).toContain('City office closing daysDecember 25 to January 3');
    expect(look('town hall jan 18').lines[1]).toBe('It’s Martin Luther King Jr. Day, and our list of closings doesn’t reach it. Call before you go: (925) 314-3388.');
    expect(first('is town hall open')).toBe('Town offices are open 8:30 to 5 on Thursday, December 24.');
    expect(look('town hall jan 19').lines.slice(0, 2)).toEqual(['Town offices should be open 8:30 to 5 on Tuesday, January 19.', 'Those are the usual hours. Our list of closings doesn’t reach that day.']);
    expect(look('library dec 31').lines.slice(0, 2)).toEqual(['Danville Library is open 10 to 5 on Thursday, December 31.', 'It closes early that day.']);
    expect(look('library dec 24').lines[1]).toBe('It opens again Saturday, December 26 at 10.');
    expect(searchOn('2026-12-28')('library dec 25').lines.slice(0, 2)).toEqual(['Danville Library was closed on Friday, December 25.', 'From Contra Costa County Library']);
  });

  test('a week and a break', () => {
    expect(look('is there school next week').lines.slice(0, 2)).toEqual(['No school the week of December 28.', 'Students are back Tuesday, January 5.']);
    expect(searchOn('2027-01-10')('next week').lines.slice(0, 1)).toEqual(['School every day the week of January 11.']);
    expect(searchOn('2027-01-12')('next week').lines.slice(0, 2)).toEqual(['School the week of January 18, except Monday.', 'It’s Martin Luther King Jr. Day.']);
    expect(searchOn('2027-03-10')('next week').lines.slice(0, 2)).toEqual(['School every day the week of March 15.', 'Wednesday, Thursday and Friday are short days, for TK to 8th grade.']);
    expect(look('spring break').lines.slice(0, 2)).toEqual(['Spring break is Friday, April 2, to Friday, April 9.', 'Students are back Monday, April 12.']);
    expect(first('thanksgiving break')).toBe('Thanksgiving break is Monday, November 22, 2027, to Friday, November 26, 2027.');
    expect(first('spring break 2031')).toBe('We don’t know about spring break 2031.');
    expect(first('summer break')).toBe('Summer starts after Thursday, June 3, the last day of school.');
    expect(searchOn('2027-06-20')('summer').lines[0]).toContain('June 3');
  });

  test('a long list of closings shows the next three, and where the rest are', () => {
    const { lines } = look('library');
    const at = lines.indexOf('Library closing daysDecember 24 to December 25');
    expect(lines.slice(at + 1, at + 4)).toEqual(['Friday, January 1', 'January 17 to January 18', 'See the rest at Contra Costa County Library']);
  });

  test('a late pickup shows for its holiday, not only for the day it comes', () => {
    const late = 'Holiday pickup: Friday’s garbage comes Saturday';
    for (const words of ['garbage christmas', 'trash christmas', 'trash pickup christmas', 'is trash picked up on christmas', 'is trash late christmas', 'christmas', 'dec 25', 'dec 26', 'jan 1', 'trash late']) {
      const { lines } = look(words);
      expect(lines.find((line) => line.startsWith(late)), words).toContain('Saturday, ');
    }
    expect(look('dec 26').lines.join()).not.toContain('December 25 to December 26');
    const lateIn = (words: string) => searchOn('2026-12-24', 'san-ramon')(words).lines.join();
    expect(lateIn('trash late')).toContain('Thursday’s garbage comes FridayFriday, November 26');
    expect(lateIn('trash late')).toContain('Saturday, November 27');
    expect(lateIn('christmas tree')).toContain('Houses: holiday trees');
    expect(searchOn('2027-12-28')('trash new years day').lines.join()).toContain('We don’t know if garbage comes on');
  });

  test('Danville’s permit guides show there, and nowhere else', () => {
    const guides = (words: string, town?: 'san-ramon') => searchOn('2026-12-24', town)(words).html.match(/\/danville\/permits\/[\w-]+\//g);
    expect(guides('kitchen remodel')?.[0]).toBe('/danville/permits/kitchen-or-bathroom/');
    expect(guides('water heater')?.[0]).toBe('/danville/permits/water-heater-furnace-ac/');
    expect(guides('do i need a permit')).toContain('/danville/permits/do-i-need-one/');
    expect(guides('inspection')).toContain('/danville/permits/apply-and-inspections/');
    expect(guides('kitchen remodel', 'san-ramon')).toBeNull();
    expect(guides('permit san ramon')).toBeNull();
    expect(first('danville')).toBe('Danville');
    expect(look('danville').lines[1]).toContain('With a Danville address outside them, the county handles permits.');
  });

  test('another town answers when it is named, and offers to switch', () => {
    const { html, lines } = look('garbage san ramon');
    expect(lines).toContain('ACI of San Ramon');
    expect(lines).not.toContain('Republic Services');
    expect(html).toContain('<button type="button" class="btn" data-town="san-ramon">Switch to San Ramon</button>');
    expect(first('alamo creek')).not.toBe('Alamo'); // it isn't in Alamo
  });

  test('what school families look for leads to the page that has it', () => {
    for (const words of ['school lunch menu', 'grades', 'school bus', 'school forms', 'enroll my kid', 'infinite campus', 'volunteer at school', 'almuerzo escolar', 'inscribir a mi hijo']) {
      expect(look(words).html, words).toContain('/school/find/"');
    }
    for (const words of ['bullying', 'my kid is being bullied', 'mi hijo sufre bullying', 'bullied at school by older kids', 'bully hit my kid', 'cyberbullying', 'school threat', 'threatened', 'my child is being threatened at school']) expect(look(words).html, words).toContain('/school/find/#report-bullying-or-a-threat"');
    // It covers many things, so it stays out of the way unless every word fits.
    for (const words of ['school', 'grading permit', 'permit form', 'boundary fence', 'kid didnt get off the bus', 'trip and fall', 'meals for seniors', 'expired medication', 'medication', 'urgent care', 'elder care', 'food bank', 'register to vote', 'matricula del carro'])
      expect(look(words).html, words).not.toContain('/school/find/');
    for (const words of ['my kid is being bullied', 'my kid is being bullied at school', 'acoso escolar', 'mi hija sufre acoso', 'a student is bullying my child']) {
      expect(look(words).found.found, words).toBe('sure');
      expect(look(words).html, words).not.toContain('sos loud');
    }
    for (const words of ['student', 'mi hijo', 'class', 'yoga class', 'escuela de manejo']) expect(look(words).html, words).not.toContain('bullying');
    expect(look('grading permit').html).toContain('Building permit');
    expect(look('boundary fence').html).toContain('What you can build');
    for (const words of ['counselor', 'i need a counselor', 'need a counselor for my kid']) expect(look(words).html, words).not.toContain('/school/find/');
  });

  test('a closing leaves once it is over', () => {
    const closed = 'Closed December 25 to January 3';
    expect(look('building permit').lines).toContain(closed);
    expect(searchOn('2027-01-04')('building permit').lines).not.toContain(closed);
  });

  test('"find" and "call" lead to the list of schools, or to the offices, by what comes with them', () => {
    const go = (words: string) => look(words).found.go;
    for (const words of ['find your school', 'find my school', 'find school', 'call school', 'call my school', 'who do i call at school']) expect(go(words), words).toBe('/school/all/');
    expect(go('find who to call')).toBe('/who/');
    for (const words of ['privacy', 'cookies', 'forget my school', 'what do you remember']) expect(look(words).html, words).toMatch(/^<h2>This site<\/h2><ul class="list"><li><a class="row" href="\/device\/"/);
    expect(go('who are you')).toBe('#about');
    for (const words of ['elementary school first day', 'middle school calendar', 'high school last day']) expect(look(words).html, words).toMatch(/^<h2>Guides<\/h2><ul class="list"><li><a class="row" href="\/school\/"/);
    for (const words of ['elementary school', 'middle schools', 'high school bell schedule']) expect(go(words), words).toBe('/school/all/');
    expect(look('find elementary school').html).toContain('/school/all/');
    expect(look('find police').lines).toContain('Police, when it’s not an emergency');
    expect(look('find police').html).not.toContain('/school/');
    expect(look('find library').lines).toContain('Danville Library');
  });

  test('a school’s name, or a sick day, leads to its page', () => {
    expect(first('monte vista')).toBe('Monte Vista High School');
    expect(look('monte vista').html).toContain('href="/school/monte-vista-high/"');
    expect(look('monte vista').found.go).toBe('/school/monte-vista-high/');
    for (const words of ['my kid is sick', 'absent', 'report an absence', 'bell schedule', 'fever']) expect(look(words).html, words).toMatch(/^<h2>Guides<\/h2><ul class="list"><li><a class="row" href="\/school\/all\/"/);
  });
});

test('nothing typed can become part of the page', () => {
  for (const words of ['<img src=x onerror=alert(1)>', '"><b>garbge</b>', 'garbge <script>']) expect(look(words).html).not.toMatch(/<img|<script|<b>garbge/);
});
