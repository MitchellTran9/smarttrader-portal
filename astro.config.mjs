// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUARANTINED_SLUGS } from './src/lib/quarantine.js';

function fixSitemapLastmod() {
  return {
    name: 'fix-sitemap-lastmod',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const distDir = fileURLToPath(dir);
        const fallbackDate = `${new Date().toISOString().split('T')[0]}T00:00:00Z`;
        const files = fs.readdirSync(distDir).filter((f) => /^sitemap-\d+\.xml$/.test(f)).sort();
        /** @type {Record<string, string>} */
        const fileMaxLastmod = {};

        for (const file of files) {
          const xmlPath = path.join(distDir, file);
          let xml = fs.readFileSync(xmlPath, 'utf8');
          let maxTs = 0;
          let maxIso = fallbackDate;
          xml = xml.replace(/<url><loc>([^<]+)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>/g, (_, loc) => {
            let relPath = '/';
            try {
              relPath = new URL(loc).pathname;
            } catch {}
            const cleanRel = relPath.replace(/^\/+/, '').replace(/\/+$/, '');
            const htmlPath = cleanRel
              ? path.join(distDir, cleanRel, 'index.html')
              : path.join(distDir, 'index.html');

            let realLastmod = fallbackDate;
            if (fs.existsSync(htmlPath)) {
              const html = fs.readFileSync(htmlPath, 'utf8');
              const modMatch =
                html.match(/<meta[^>]+property=["']article:modified_time["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/"dateModified":"([^"]+)"/);
              if (modMatch && modMatch[1]) {
                realLastmod = modMatch[1];
              }
            }
            const parsedTs = Date.parse(realLastmod);
            if (!Number.isNaN(parsedTs) && parsedTs >= maxTs) {
              maxTs = parsedTs;
              maxIso = realLastmod;
            }
            return `<url><loc>${loc}</loc><lastmod>${realLastmod}</lastmod></url>`;
          });
          fs.writeFileSync(xmlPath, xml, 'utf8');
          fileMaxLastmod[file] = maxIso;
        }

        const indexPath = path.join(distDir, 'sitemap-index.xml');
        if (fs.existsSync(indexPath)) {
          let indexXml = fs.readFileSync(indexPath, 'utf8');
          indexXml = indexXml.replace(
            /<sitemap>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>[^<]*<\/lastmod>)?\s*<\/sitemap>/g,
            (_, loc) => {
              const name = path.basename(loc);
              const lm = fileMaxLastmod[name] || fallbackDate;
              return `<sitemap><loc>${loc}</loc><lastmod>${lm}</lastmod></sitemap>`;
            }
          );
          fs.writeFileSync(indexPath, indexXml, 'utf8');
        }

        if (files.length === 1) {
          fs.copyFileSync(path.join(distDir, files[0]), path.join(distDir, 'sitemap.xml'));
        } else if (fs.existsSync(indexPath)) {
          fs.copyFileSync(indexPath, path.join(distDir, 'sitemap.xml'));
        }
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://smarttrader.vip',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => {
        if (
          page.endsWith('/404/') ||
          page.endsWith('/404') ||
          page.endsWith('/vi/404/') ||
          page.endsWith('/vi/404')
        ) {
          return false;
        }
        try {
          const p = new URL(page).pathname;
          const m = p.match(/^\/(?:vi\/)?p\/([^/]+)\/$/);
          if (m && QUARANTINED_SLUGS.has(m[1])) {
            return false;
          }
        } catch {}
        return true;
      },
      serialize(item) {
        return item;
      },
    }),
    fixSitemapLastmod(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
