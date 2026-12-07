import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set `site` to the real address before deploying: canonical, social image and sitemap depend on it.
export default defineConfig({
  site: 'https://gulsherahmad.github.io',
  base: '/Portfolio',
  integrations: [sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
