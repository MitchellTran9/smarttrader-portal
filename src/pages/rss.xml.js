import { getPublishedArticles, getArticleUrl } from '../lib/notion.js';
import { QUARANTINED_SLUGS } from '../lib/quarantine.js';

function escapeXml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const all = await getPublishedArticles(null, 'ALL');
  const items = all
    .filter((art) => art?.slug && !QUARANTINED_SLUGS.has(art.slug))
    .slice(0, 40);
  const nowRfc = new Date().toUTCString();

  const itemXml = items
    .map((art) => {
      const lang = art.language === 'VI' ? 'VI' : 'EN';
      const link = `https://smarttrader.vip${getArticleUrl(art.slug, lang)}`;
      const pubDate = art.date ? new Date(`${art.date}T08:00:00Z`).toUTCString() : nowRfc;
      return `    <item>
      <title>${escapeXml(art.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(art.category || 'Smart Trader VIP')}</category>
      <description>${escapeXml(art.summary || art.title)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Smart Trader VIP (smarttrader.vip) — Crypto, Gold XAUUSD &amp; Macro Market Intelligence</title>
    <link>https://smarttrader.vip/</link>
    <atom:link href="https://smarttrader.vip/rss.xml" rel="self" type="application/rss+xml" />
    <description>Institutional Crypto &amp; Gold SMC analysis, 24/7 macro market news, and Myfxbook-verified MT5 EA insights by Mitch Capital Global.</description>
    <language>en</language>
    <lastBuildDate>${nowRfc}</lastBuildDate>
${itemXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8'
    }
  });
}
