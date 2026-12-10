import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://smarttrader.vip',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith('/404/') &&
        !page.endsWith('/404') &&
        !page.endsWith('/vi/404/') &&
        !page.endsWith('/vi/404'),
      serialize(item) {
        item.lastmod = new Date().toISOString();
        return item;
      }
    })
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
