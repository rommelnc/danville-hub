#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { checkAccessibility } from './accessibility.ts';
import { checkLinks } from './links.ts';
import type { Problem } from './pages.ts';

const USAGE = `Usage:
  site-checks links <built site> --base /path/ --origin https://example.org
  site-checks accessibility <built site> --base /path/`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { base: { type: 'string', default: '/' }, origin: { type: 'string' } },
});
const [check, dir] = positionals;
const { base, origin } = values;

let problems: Problem[];
if (check === 'links' && dir && origin) problems = checkLinks(dir, { base, origin });
else if (check === 'accessibility' && dir) problems = await checkAccessibility(dir, base);
else {
  console.error(USAGE);
  process.exit(2);
}

for (const { page, message } of problems) console.error(`${page}: ${message}`);
console.log(problems.length === 0 ? `No ${check} problems.` : `${problems.length} ${check} problem(s).`);
process.exitCode = problems.length === 0 ? 0 : 1;
