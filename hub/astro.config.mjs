import { join } from 'node:path';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rommelnc.github.io',
  base: '/danville-hub/',
  trailingSlash: 'always',
  vite: {
    // The build moves the code, so pages can't find their content folders from where they are.
    define: {
      'import.meta.env.HUB_CONTENT': JSON.stringify(join(import.meta.dirname, 'content')),
      'import.meta.env.SITES': JSON.stringify(join(import.meta.dirname, '../sites')),
    },
  },
});
