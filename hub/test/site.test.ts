import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'astro';
import { expect, onTestFinished, test } from 'vitest';

test('every page says it is unofficial and when it was published', async () => {
  const outDir = mkdtempSync(join(tmpdir(), 'hub-'));
  onTestFinished(() => rmSync(outDir, { recursive: true }));
  const before = Date.now();
  await build({ root: join(import.meta.dirname, '..'), outDir, logLevel: 'error' });

  const pages = readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  expect(pages).not.toHaveLength(0);
  for (const file of pages) {
    const page = readFileSync(join(outDir, file), 'utf8');
    expect(page, file).toContain('is an unofficial volunteer site');
    const [, published] = /Last published <time datetime="([^"]+)"/.exec(page) ?? [];
    expect(Date.parse(published ?? ''), file).toBeGreaterThanOrEqual(before);
  }
});
