import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['{hub,packages,sites,jobs}/**/*.test.ts'], testTimeout: 30_000 },
});
