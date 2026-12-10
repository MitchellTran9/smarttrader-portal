/**
 * Trading Knowledge Curriculum Registry (Foundations -> Advanced)
 * Partitions `Phân Tích Crypto và Gold` articles into:
 *   1. `knowledgeArticles` (ordered Level 1 -> Level 2 -> Level 3)
 *   2. `analysisArticles`  (quantitative & institutional technical reports)
 * Every article appears in at most one section on the category page.
 */

const CURRICULUM_SLUG_LEVELS = {
  // Level 1: Foundations (1..6)
  'thanh-khoan-thi-truong-trading-la-gi': { level: 1, order: 1 },
  'market-liquidity-in-trading-explained': { level: 1, order: 1 },
  'smc-la-gi-smart-money-concept': { level: 1, order: 2 },
  'what-is-smc-smart-money-concepts-guide': { level: 1, order: 2 },
  'price-action-la-gi-mo-hinh-nen': { level: 1, order: 3 },
  'price-action-trading-pin-bar-engulfing': { level: 1, order: 3 },
  'huong-dan-giao-dich-vang-xauusd-a-z': { level: 1, order: 4 },
  'how-to-trade-gold-xauusd-complete-guide': { level: 1, order: 4 },
  'cap-tien-forex-va-tuong-quan-dxy': { level: 1, order: 5 },
  'major-forex-pairs-dxy-correlation-guide': { level: 1, order: 5 },
  'ai-trading-la-gi-phan-tich-dinh-luong': { level: 1, order: 6 },
  'what-is-ai-trading-quantitative-mt5-guide': { level: 1, order: 6 },

  // Level 2: Market Mechanics & SMC Order Flow (7..11)
  'buy-side-sell-side-liquidity-bsl-ssl': { level: 2, order: 7 },
  'buy-side-vs-sell-side-liquidity-bsl-ssl': { level: 2, order: 7 },
  'dinh-day-bang-nhau-eqh-eql-smc': { level: 2, order: 8 },
  'equal-highs-equal-lows-eqh-eql-smc': { level: 2, order: 8 },
  'nen-dong-tien-displacement-va-imbalance': { level: 2, order: 9 },
  'displacement-candles-imbalance-smc': { level: 2, order: 9 },
  'phan-tich-volume-vsa-dong-tien-lon': { level: 2, order: 10 },
  'volume-spread-analysis-vsa-institutional-flow': { level: 2, order: 10 },
  'vung-cung-cau-supply-demand-vs-smc': { level: 2, order: 11 },
  'supply-and-demand-zones-chart-mapping': { level: 2, order: 11 },

  // Level 3: Execution & Risk Mastery (12..16)
  'nguyen-tac-dat-stop-loss-theo-cau-truc-swing': { level: 3, order: 12 },
  'structural-stop-loss-placement-swing-rules': { level: 3, order: 12 },
  'quy-trinh-vao-lenh-da-khung-xac-nhan-m15': { level: 3, order: 13 },
  'multi-timeframe-m15-confirmation-entry-rules': { level: 3, order: 13 },
  'khung-gio-giao-thoa-london-new-york-19h-21h': { level: 3, order: 14 },
  'london-new-york-overlap-19h-21h-session': { level: 3, order: 14 },
  'chien-luoc-giao-dich-tin-non-farm-cpi-fed': { level: 3, order: 15 },
  'trading-nfp-cpi-fomc-macro-volatility': { level: 3, order: 15 },
  'rui-ro-gian-spread-truot-gia-rollover': { level: 3, order: 16 },
  'spread-widening-slippage-low-liquidity-risk': { level: 3, order: 16 },

  // Existing Published Foundation / SMC / Risk Pillars (Day-1 Library Coverage)
  'k-thuat-power-of-3-amd-ket-hop-vung-premium-discou': { level: 1, order: 101 },
  'power-of-3-gold-trading-strategy': { level: 1, order: 101 },
  'chien-luoc-thanh-khoan-xauusd-btc-smc': { level: 1, order: 102 },
  'smc-liquidity-hunt-order-block-strategy': { level: 1, order: 102 },
  'high-low-liquidity-sweeps': { level: 1, order: 103 },

  'cach-nhan-dien-khoi-order-block-hop-le-va-khoang-t': { level: 2, order: 201 },
  'identifying-valid-order-blocks-fvg-1-3-rr-setups': { level: 2, order: 201 },
  'bi-mat-internal-to-external-liquidity-k-thuat-doc-': { level: 2, order: 202 },
  'internal-to-external-liquidity-gold-crypto': { level: 2, order: 202 },
  'boc-tach-khoi-lenh-order-block-khung-h4-vang-xauus': { level: 2, order: 203 },
  'mastering-order-blocks-fvgs-for-1-3-rr-trades': { level: 2, order: 203 },

  'bi-quyet-quan-tri-von-theo-thuat-toan-dinh-luong-q': { level: 3, order: 301 },
  'quantitative-risk-management-kelly-vs-fixed-fractional': { level: 3, order: 301 },
  'bay-inducement-khung-m30-vang-xauusd-bi-mat-du-lon': { level: 3, order: 302 },
  'xauusd-m30-inducement-trap-smart-money': { level: 3, order: 302 },
};

function normalizeAscii(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function classifyKnowledgeArticle(art) {
  const slug = String(art?.slug || '').trim().toLowerCase();
  if (CURRICULUM_SLUG_LEVELS[slug]) {
    return CURRICULUM_SLUG_LEVELS[slug];
  }

  const hay = normalizeAscii(`${art?.title || ''} ${slug}`);
  if (/\bgmail\b|\bworkspace\b/.test(hay)) {
    return null;
  }

  if (/\bla gi\b|\bwhat is\b|\ba-z\b|\bprice action\b/.test(hay)) {
    return { level: 1, order: 150 };
  }
  if (/\bbsl\b|\bssl\b|\beqh\b|\beql\b|\bdisplacement\b|\bvsa\b|\bcung cau\b|\bsupply and demand\b/.test(hay)) {
    return { level: 2, order: 250 };
  }
  if (/\bstop loss\b|\b19h\b|\bnon-farm\b|\bnfp\b|\bgian spread\b|\bspread widening\b|\bda khung\b|\bmulti-timeframe\b/.test(hay)) {
    return { level: 3, order: 350 };
  }

  return null;
}

export function partitionCryptoGoldArticles(articles = []) {
  const knowledgeArticles = [];
  const knowledgeSlugs = new Set();

  for (const art of articles) {
    const meta = classifyKnowledgeArticle(art);
    if (meta) {
      knowledgeSlugs.add(art.slug);
      knowledgeArticles.push({
        ...art,
        knowledgeLevel: meta.level,
        curriculumOrder: meta.order,
      });
    }
  }

  knowledgeArticles.sort((a, b) => {
    if (a.knowledgeLevel !== b.knowledgeLevel) return a.knowledgeLevel - b.knowledgeLevel;
    if (a.curriculumOrder !== b.curriculumOrder) return a.curriculumOrder - b.curriculumOrder;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });

  const analysisArticles = articles.filter((art) => !knowledgeSlugs.has(art.slug));

  const counts = {
    all: knowledgeArticles.length,
    l1: knowledgeArticles.filter((a) => a.knowledgeLevel === 1).length,
    l2: knowledgeArticles.filter((a) => a.knowledgeLevel === 2).length,
    l3: knowledgeArticles.filter((a) => a.knowledgeLevel === 3).length,
  };

  return { knowledgeArticles, analysisArticles, counts };
}
