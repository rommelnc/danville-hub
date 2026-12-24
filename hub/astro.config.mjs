import { join } from 'node:path';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rommelnc.github.io',
  base: '/danville-hub/',
  trailingSlash: 'always',
  vite: {
    // Pages find the content folders of each site here, wherever the build puts their code.
    define: { 'import.meta.env.SITES': JSON.stringify(join(import.meta.dirname, '../sites')) },
  },
});
