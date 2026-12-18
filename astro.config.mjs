// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://thvphuong.id.vn',
  integrations: [sitemap()],
  // Old URLs from the previous design keep working.
  redirects: {
    '/about': '/#about',
    '/services': '/experience/#service',
  },
});
