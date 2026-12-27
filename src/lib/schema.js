/**
 * Canonical Schema.org Entity Graph for Smart Trader VIP (smarttrader.vip)
 * Single source of truth for @id: https://smarttrader.vip/#organization across all EN & VI pages.
 * Strictly grounded in verified visible facts only (zero fabricated ratings/claims).
 */

export const SITE_URL = 'https://smarttrader.vip';
export const ORG_ID = `${SITE_URL}/#organization`;
export const MYFXBOOK_URL = 'https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG';

export function buildOrganizationSchema(lang = 'en') {
  const isVi = lang === 'vi';
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'Smart Trader VIP',
    alternateName: ['Mitch Capital Global', 'MCGCHANNEL'],
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/banner.jpg`
    },
    description: isVi
      ? 'Đội ngũ nghiên cứu giao dịch định lượng Vàng XAUUSD, Crypto Smart Money Concepts (SMC) và vận hành hệ thống Bot EA MT5 kiểm chứng công khai trên Myfxbook ID 12367128.'
      : 'Quantitative trading research desk operated by Mitch Capital Global covering Gold (XAUUSD), Crypto Smart Money Concepts (SMC), live VIP signals, and MT5 EA Bots verified on Myfxbook ID 12367128.',
    publishingPrinciples: isVi ? `${SITE_URL}/vi/mien-tru-trach-nhiem/` : `${SITE_URL}/disclaimer/`,
    knowsAbout: [
      'Gold (XAUUSD) Trading',
      'Cryptocurrency Market Analysis',
      'Smart Money Concepts (SMC)',
      'MetaTrader 5 Expert Advisors',
      'Quantitative Risk Management'
    ],
    sameAs: [
      MYFXBOOK_URL,
      'https://t.me/channelmcg',
      'https://t.me/willrichus'
    ]
  };
}

export function buildWebsiteSchema(lang = 'en') {
  const isVi = lang === 'vi';
  const url = isVi ? `${SITE_URL}/vi/` : `${SITE_URL}/`;
  return {
    '@type': 'WebSite',
    '@id': isVi ? `${SITE_URL}/vi/#website` : `${SITE_URL}/#website`,
    url,
    name: isVi ? 'Smart Trader VIP (Tiếng Việt)' : 'Smart Trader VIP',
    inLanguage: isVi ? 'vi-VN' : 'en-US',
    publisher: { '@id': ORG_ID }
  };
}

const VERIFIED_TOPIC_RULES = [
  { re: /\b(?:bitcoin|btc|btcusd)\b/i, name: 'Bitcoin', sameAs: 'https://en.wikipedia.org/wiki/Bitcoin' },
  { re: /\b(?:ethereum|eth|ethusd)\b/i, name: 'Ethereum', sameAs: 'https://en.wikipedia.org/wiki/Ethereum' },
  { re: /\b(?:xauusd|gold|vàng)\b/i, name: 'Gold (XAUUSD)', sameAs: 'https://en.wikipedia.org/wiki/Gold_as_an_investment' },
  { re: /\b(?:crypto|cryptocurrency|altcoin|tiền mã hóa|tiền điện tử)\b/i, name: 'Cryptocurrency', sameAs: 'https://en.wikipedia.org/wiki/Cryptocurrency' },
  { re: /\b(?:forex|eurusd|gbpusd|usdjpy|dxy)\b/i, name: 'Foreign exchange market', sameAs: 'https://en.wikipedia.org/wiki/Foreign_exchange_market' },
  { re: /\b(?:fed|fomc|federal reserve|cục dự trữ liên bang)\b/i, name: 'Federal Reserve', sameAs: 'https://en.wikipedia.org/wiki/Federal_Reserve' },
  { re: /\b(?:cpi|lạm phát|inflation|pce)\b/i, name: 'Consumer Price Index', sameAs: 'https://en.wikipedia.org/wiki/Consumer_price_index' },
  { re: /\b(?:mt5|metatrader 5|bot ea|expert advisor)\b/i, name: 'MetaTrader 5' },
  { re: /\b(?:smc|smart money|order block|fvg|liquidity|thanh khoản)\b/i, name: 'Smart Money Concepts' },
  { re: /\b(?:drawdown|stop loss|lot size|quản trị rủi ro|quản trị vốn|risk management)\b/i, name: 'Financial Risk Management' }
];

export function extractArticleAboutEntities(title = '', summary = '') {
  const hay = `${title} ${summary}`;
  const entities = [];
  for (const rule of VERIFIED_TOPIC_RULES) {
    if (rule.re.test(hay)) {
      const node = { '@type': 'Thing', name: rule.name };
      if (rule.sameAs) node.sameAs = rule.sameAs;
      entities.push(node);
    }
    if (entities.length >= 5) break;
  }
  return entities;
}

export function buildArticleGraph({
  article,
  lang = 'en',
  canonicalUrl,
  categoryLabel,
  categoryUrl,
  absoluteImage,
  datePublishedIso,
  dateModifiedIso,
  wordCount
}) {
  const isVi = lang === 'vi';
  const isNews = article.category === 'Tin Tức Thị Trường Tài Chính';
  const about = extractArticleAboutEntities(article.title, article.summary);

  const articleNode = {
    '@type': isNews ? 'NewsArticle' : 'Article',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl
    },
    isPartOf: { '@id': isVi ? `${SITE_URL}/vi/#website` : `${SITE_URL}/#website` },
    headline: article.title,
    description: article.summary || article.title,
    image: [absoluteImage],
    datePublished: datePublishedIso,
    dateModified: dateModifiedIso,
    inLanguage: isVi ? 'vi-VN' : 'en-US',
    articleSection: categoryLabel,
    isAccessibleForFree: true,
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID }
  };

  if (Number.isFinite(wordCount) && wordCount > 0) {
    articleNode.wordCount = wordCount;
  }
  if (about.length > 0) {
    articleNode.about = about;
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(lang),
      articleNode,
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: isVi ? 'Trang chủ' : 'Home',
            item: isVi ? `${SITE_URL}/vi/` : `${SITE_URL}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: categoryLabel,
            item: `${SITE_URL}${categoryUrl}`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: canonicalUrl
          }
        ]
      }
    ]
  };
}
