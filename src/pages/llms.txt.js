import { getPublishedArticles, getArticleUrl, getCategoryLabel } from '../lib/notion.js';
import { QUARANTINED_SLUGS } from '../lib/quarantine.js';
import { partitionCryptoGoldArticles } from '../lib/tradingKnowledge.js';

const SITE = 'https://smarttrader.vip';

export async function GET() {
  const all = await getPublishedArticles(null, 'ALL');
  const clean = all.filter((a) => a?.slug && !QUARANTINED_SLUGS.has(a.slug));
  const enClean = clean.filter((a) => a.language === 'EN');
  const viClean = clean.filter((a) => a.language === 'VI');

  const { knowledgeArticles: enPillars } = partitionCryptoGoldArticles(
    enClean.filter((a) => a.category === 'Phân Tích Crypto và Gold')
  );
  const { knowledgeArticles: viPillars } = partitionCryptoGoldArticles(
    viClean.filter((a) => a.category === 'Phân Tích Crypto và Gold')
  );

  const latestEn = enClean.slice(0, 12);
  const latestVi = viClean.slice(0, 12);

  const fmtItem = (art, lang) => {
    const url = `${SITE}${getArticleUrl(art.slug, lang)}`;
    const desc = (art.summary || art.title || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const cat = getCategoryLabel(art.category, lang);
    const dateTag = art.date ? ` (${art.date})` : '';
    return `- [${art.title}](${url})${dateTag}: [${cat}] ${desc}`;
  };

  const lines = [
    '# Smart Trader VIP (smarttrader.vip)',
    '',
    '> Bilingual (English & Vietnamese) quantitative trading research hub operated by **Mitch Capital Global (MCGCHANNEL)**. Covers Crypto (BTC/ETH) & Gold (XAUUSD) Smart Money Concepts (SMC) analysis, macro financial market briefings, real-time VIP trading signals, a free Position Size & Drawdown Calculator, and MetaTrader 5 (MT5) automated Bot EAs backed by a public real-account track record on Myfxbook (ID 12367128, Max Drawdown 5.63%, 1:500 leverage).',
    '',
    '## Entity & Verification Facts',
    '- Brand / Publisher: Smart Trader VIP — operated by Mitch Capital Global (`MCGCHANNEL`)',
    `- Canonical Website: ${SITE}/ (English) | ${SITE}/vi/ (Vietnamese)`,
    '- Official Telegram Channel (Free Daily Analysis & Recaps): https://t.me/channelmcg (`@channelmcg`)',
    '- Official VIP Desk & Support: https://t.me/willrichus (`@willrichus`)',
    '- Public Real-Account MT5 Audit: https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG (Portfolio ID 12367128, recorded ~+24.5% gain, 5.63% Max Drawdown, non-martingale Hard Stop-Loss)',
    '- VIP Signal Access Model: Zero monthly group fee; traders preview analysis in `@channelmcg` and optionally register via partner exchange/broker link and verify UID with `@willrichus`. Capital remains 100% in the trader\'s own brokerage account (non-custodial).',
    '- YMYL Risk Disclosure: All content is for analytical and educational reference only and is NOT financial advice. Leveraged trading in Crypto, Gold (XAUUSD), Forex, and automated EAs carries substantial risk of capital loss; past performance on Myfxbook does not guarantee future results. Smart Trader VIP may receive IB/referral commissions from partner brokers/exchanges.',
    '',
    '## Core Pages & Free Tools',
    `- [VIP Trading Signals (EN)](${SITE}/vip-trading-signals/): Real-time Gold (XAUUSD) & Crypto SMC setups with explicit Entry, Hard Stop Loss, and multi-stage Take Profit.`,
    `- [Trading Signal VIP (VI)](${SITE}/vi/trading-signal-vip/): Kênh tín hiệu giao dịch Vàng XAUUSD và Crypto chuẩn SMC, minh bạch SL/TP, 0 phí nhóm qua xác minh UID sàn đối tác.`,
    `- [Automated Bot EA Trading MT5 (EN)](${SITE}/automated-bot-trading/): No Pain No Gain 1 (1-Click Copytrade) & No Pain No Gain 2 (MT5 EA Setup) audited on Myfxbook ID 12367128.`,
    `- [Bot EA Trading MT5 (VI)](${SITE}/vi/bot-ea-trading/): Hệ thống Bot EA Vàng XAUUSD trên MT5 & Copytrade kiểm chứng thực Myfxbook ID 12367128 (Max DD 5.63%).`,
    `- [Free Position Size & Drawdown Calculator (EN)](${SITE}/position-size-drawdown-calculator/): Browser-based lot size calculator for XAUUSD, BTCUSD, and FX plus Martingale vs Hard Stop-Loss drawdown simulator (no sign-up).`,
    `- [Máy Tính Lot Size & Quản Trị Rủi Ro Miễn Phí (VI)](${SITE}/vi/cong-cu-tinh-lot-quan-tri-rui-ro/): Công cụ tính khối lượng Lot Vàng XAUUSD, Bitcoin, Forex theo % rủi ro và khoảng SL.`,
    `- [Financial Market News (EN)](${SITE}/financial-news/) | [Tin Tức Thị Trường Tài Chính (VI)](${SITE}/vi/tin-tuc-thi-truong-tai-chinh/)`,
    `- [Crypto & Gold SMC Analysis (EN)](${SITE}/crypto-gold-analysis/) | [Phân Tích Crypto và Gold (VI)](${SITE}/vi/phan-tich-crypto-va-gold/)`,
    `- [About & Editorial Governance (EN)](${SITE}/about/) | [Giới Thiệu Mitch Capital Global (VI)](${SITE}/vi/about/)`,
    `- [Financial Risk Disclaimer (EN)](${SITE}/disclaimer/) | [Miễn Trừ Trách Nhiệm (VI)](${SITE}/vi/mien-tru-trach-nhiem/)`,
    '',
    '## Machine-Readable Feeds & Indexes',
    `- [Full Knowledge Index (llms-full.txt)](${SITE}/llms-full.txt): Extended Markdown directory with summaries of all published English & Vietnamese articles.`,
    `- [RSS 2.0 Feed](${SITE}/rss.xml): Latest 40 published bilingual briefings and SMC research reports.`,
    `- [XML Sitemap](${SITE}/sitemap-index.xml): Canonical indexable URLs with accurate lastmod timestamps.`,
    '',
    '## Pillar Trading Knowledge Guides (English)',
    ...(enPillars.slice(0, 12).map((a) => fmtItem(a, 'EN'))),
    '',
    '## Kho Kiến Thức Trụ Cột (Tiếng Việt)',
    ...(viPillars.slice(0, 12).map((a) => fmtItem(a, 'VI'))),
    '',
    '## Latest Briefings & Analysis (English)',
    ...(latestEn.map((a) => fmtItem(a, 'EN'))),
    '',
    '## Bản Tin & Phân Tích Mới Nhất (Tiếng Việt)',
    ...(latestVi.map((a) => fmtItem(a, 'VI'))),
    ''
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8'
    }
  });
}
