import { defineConfig } from 'vitest/config';

/** Tests that read the built hub. They share one build. */
const built = ['hub/test/{site,search-page,front-page,find-your-school,school-pages,kept,keep,kept-year}.test.ts'];

export default defineConfig({
  test: {
    testTimeout: 30_000,
    projects: [
      { extends: true, test: { name: 'rules', include: ['{hub,packages,sites,jobs}/**/*.test.ts'], exclude: ['**/node_modules/**', ...built] } },
      { extends: true, test: { name: 'built hub', include: built, globalSetup: 'hub/test/built.ts' } },
    ],
  },
});
