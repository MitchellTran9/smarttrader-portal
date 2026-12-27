import { getPublishedArticles, getArticleUrl, getCategoryLabel } from '../lib/notion.js';
import { QUARANTINED_SLUGS } from '../lib/quarantine.js';

const SITE = 'https://smarttrader.vip';

export async function GET() {
  const all = await getPublishedArticles(null, 'ALL');
  const clean = all.filter((a) => a?.slug && !QUARANTINED_SLUGS.has(a.slug));
  const enArticles = clean.filter((a) => a.language === 'EN');
  const viArticles = clean.filter((a) => a.language === 'VI');
  const builtDate = new Date().toISOString().split('T')[0];

  const lines = [
    '# Smart Trader VIP — Full Knowledge & Article Directory (llms-full.txt)',
    '',
    `- Generated: ${builtDate}`,
    `- Canonical Site: ${SITE}/`,
    '- Operator: Mitch Capital Global (`MCGCHANNEL`)',
    '- Official Telegram: https://t.me/channelmcg (`@channelmcg`) | Support: https://t.me/willrichus (`@willrichus`)',
    '- Audited MT5 Track Record: https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG (ID 12367128, ~+24.5% Gain, 5.63% Max Drawdown, 1:500 Real MT5)',
    `- Total Indexed Articles: ${clean.length} (EN: ${enArticles.length}, VI: ${viArticles.length})`,
    '',
    '## Core Formulas & Verified Reference Facts',
    '- XAUUSD Standard Lot Formula: `Lot Size = (Account Balance * Risk %) / (Stop Loss in USD price distance * 100 oz)`. Example: $1,000 balance, 1% risk ($10), $5.00 Gold SL -> `10 / (5 * 100) = 0.02 lots`.',
    '- BTCUSD Standard Lot Formula: `Lot Size = (Account Balance * Risk %) / (Stop Loss in USD price distance * 1 BTC)`.',
    '- Drawdown Recovery Asymmetry: -10% drawdown needs +11.1% gain to recover; -20% needs +25%; -50% needs +100%.',
    '- VIP Trading Signals Access: Free community channel `@channelmcg` provides daily market structure notes and weekly recaps. VIP group carries zero monthly subscription fee (requires registering via partner link and sending UID to `@willrichus` for verification).',
    '- Bot EA MT5 (No Pain No Gain 1 & 2): Non-custodial, zero upfront software fee, Hard Stop-Loss and high-impact news filtering, no martingale lot doubling.',
    '- Risk Disclaimer: Informational and educational content only; not financial advice. Leveraged Crypto/Gold/Forex trading carries high risk of capital loss; past results do not guarantee future performance.',
    '',
    '## All Published Articles — English',
    ...enArticles.map((art) => {
      const url = `${SITE}${getArticleUrl(art.slug, 'EN')}`;
      const desc = (art.summary || art.title || '').replace(/\s+/g, ' ').trim();
      const cat = getCategoryLabel(art.category, 'EN');
      return `- **${art.title}** (${art.date || 'n/a'} | ${cat}) — ${url}\n  Summary: ${desc}`;
    }),
    '',
    '## Toàn Bộ Bài Viết Đã Xuất Bản — Tiếng Việt',
    ...viArticles.map((art) => {
      const url = `${SITE}${getArticleUrl(art.slug, 'VI')}`;
      const desc = (art.summary || art.title || '').replace(/\s+/g, ' ').trim();
      const cat = getCategoryLabel(art.category, 'VI');
      return `- **${art.title}** (${art.date || 'n/a'} | ${cat}) — ${url}\n  Tóm tắt: ${desc}`;
    }),
    ''
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8'
    }
  });
}
