import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { onTestFinished } from 'vitest';

/** Writes a small built site to a temporary folder that is removed after the test. */
export function site(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'site-checks-'));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

export function html(body: string, head = ''): string {
  return `<!doctype html><html lang="en"><head><title>Test</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">${head}</head>
    <body><main><h1>Test</h1>${body}</main></body></html>`;
}
