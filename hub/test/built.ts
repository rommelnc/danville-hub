// Builds the hub before the tests that read the finished pages, one build after the other. Two builds at the same time spoil each other.
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { build } from 'astro';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    /** The folder with the built hub, and the moment just before it was built. */
    built: { dir: string; since: number };
    /** The hub as built early on a day of conferences, when the answers for the two kinds of grades differ in length. */
    builtOnConferences: string;
  }
}

const ASTRO = join(createRequire(import.meta.url).resolve('astro/package.json'), '../bin/astro.mjs');

export default async function setup(project: TestProject) {
  // The test runner sets this to "/", and the build would believe it.
  delete process.env.BASE_URL;
  const root = join(import.meta.dirname, '..');
  const [dir, conferences] = [0, 1].map(() => mkdtempSync(join(tmpdir(), 'hub-'))) as [string, string];
  const since = Date.now();
  await build({ root, outDir: dir, logLevel: 'error' });
  project.provide('built', { dir, since });

  // In a process of its own, with a clock that stands still. In this one, Node would hand back the pages it just made.
  const clock = `const now = ${Date.parse('2027-03-17T01:20:00-07:00')};
    globalThis.Date = class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } };`;
  await promisify(execFile)(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(clock)}`, ASTRO, 'build', '--outDir', conferences], { cwd: root });
  project.provide('builtOnConferences', conferences);
  return () => [dir, conferences].forEach((folder) => rmSync(folder, { recursive: true }));
}
