#!/usr/bin/env node
import { globSync } from 'node:fs';
import { loadContent } from './load.ts';

const folders = globSync(['hub/content', 'jobs/content', 'sites/*/content']);
let count = 0;
for (const folder of folders) {
  const { problems, pages, facts } = loadContent(folder);
  for (const problem of problems) console.error(`${folder}/${problem}`);
  count += problems.length;
  console.log(`${folder}: ${pages.length} page(s), ${facts.size} fact(s), ${problems.length} problem(s).`);
}
if (folders.length === 0) console.log('No content folders yet.');
process.exitCode = count === 0 ? 0 : 1;
