// Builds the hub once, for every test that reads the finished pages. Two builds at the same time spoil each other.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'astro';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    /** The folder with the built hub, and the moment just before it was built. */
    built: { dir: string; since: number };
  }
}

export default async function setup(project: TestProject) {
  // The test runner sets this to "/", and the build would believe it.
  delete process.env.BASE_URL;
  const dir = mkdtempSync(join(tmpdir(), 'hub-'));
  const since = Date.now();
  await build({ root: join(import.meta.dirname, '..'), outDir: dir, logLevel: 'error' });
  project.provide('built', { dir, since });
  return () => rmSync(dir, { recursive: true });
}
