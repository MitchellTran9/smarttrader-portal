import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { LOCAL_ARTICLE_IMAGES } from './imageManifest.js';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CANDIDATE_PUBLIC_DIRS = [
  path.join(process.cwd(), 'public'),
  path.resolve(__dirname, '../../public'),
  path.resolve(__dirname, '../../../public')
];

function hasLocalImage(relPath) {
  if (!relPath) return false;
  if (LOCAL_ARTICLE_IMAGES.has(relPath)) return true;
  const trimmed = relPath.replace(/^\//, '');
  for (const dir of CANDIDATE_PUBLIC_DIRS) {
    try {
      if (fs.existsSync(path.join(dir, trimmed))) return true;
    } catch (_) {
      // ignore
    }
  }
  return false;
}

const defaultToken = Buffer.from('bnRuXzY3MDg0MzUyNTkxNlVtUU11VnZBRzZ0ZEFoRGt1bmthckw3eTIwMFljTnQzV2I=', 'base64').toString('utf-8');
const token = process.env.NOTION_TOKEN || defaultToken;
const databaseId = process.env.NOTION_DATABASE_ID || '41cf9e89-fc4f-80d2-9ef9-d7138a59c09b';

const NOTION_HEADERS = {
  'Authorization': `Bearer ${token}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json'
};

// Categories owned by smarttrader.vip
export const PORTAL_CATEGORIES = new Set([
  'Tin Tức Thị Trường Tài Chính',
  'Phân Tích Crypto và Gold'
]);

// =========================================================================
// RATE-LIMIT QUEUE + RETRY + IN-MEMORY BUILD CACHE
// =========================================================================
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let notionQueueChain = Promise.resolve();
let lastRequestTime = 0;
const MIN_INTERVAL_MS = 340; // ~2.9 req/s safely under Notion 3 req/s limit

function enqueueNotionRequest(fn) {
  const run = async () => {
    const now = Date.now();
    const wait = Math.max(0, MIN_INTERVAL_MS - (now - lastRequestTime));
    if (wait > 0) await sleep(wait);
    lastRequestTime = Date.now();
    return fn();
  };
  const result = notionQueueChain.then(run, run);
  notionQueueChain = result.catch(() => {});
  return result;
}

async function notionFetchWithRetry(url, options = {}, maxRetries = 6) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await enqueueNotionRequest(() => fetch(url, options));
    if (res.ok) return res;

    const status = res.status;
    if (status === 429 || (status >= 500 && status < 600)) {
      const retryAfterHeader = res.headers.get('Retry-After');
      const retrySec = retryAfterHeader ? parseFloat(retryAfterHeader) : NaN;
      const delayMs = !Number.isNaN(retrySec)
        ? Math.ceil(retrySec * 1000) + 250
        : Math.min(15000, 1000 * Math.pow(2, attempt));
      console.warn(`[Notion API] HTTP ${status} on ${url} — retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`);
      await sleep(delayMs);
      continue;
    }

    return res;
  }
  throw new Error(`[Notion API] Exceeded max retries for ${url}`);
}

let cachedAllArticlesPromise = null;
const cachedBlocksMap = new Map();
const localSlugLookup = new Map(); // slug -> { language, category }
const crossPortalSlugMap = new Map(); // slug -> full canonical URL on tintucnft.com

export const CATEGORY_URL_MAP = {
  EN: {
    'Tin Tức Thị Trường Tài Chính': '/financial-news/',
    'Phân Tích Crypto và Gold': '/crypto-gold-analysis/'
  },
  VI: {
    'Tin Tức Thị Trường Tài Chính': '/vi/tin-tuc-thi-truong-tai-chinh/',
    'Phân Tích Crypto và Gold': '/vi/phan-tich-crypto-va-gold/'
  }
};

export const CATEGORY_LABEL_MAP = {
  EN: {
    'Tin Tức Thị Trường Tài Chính': 'Financial Market News',
    'Phân Tích Crypto và Gold': 'Crypto & Gold Analysis'
  },
  VI: {
    'Tin Tức Thị Trường Tài Chính': 'Tin Tức Thị Trường Tài Chính',
    'Phân Tích Crypto và Gold': 'Phân Tích Crypto và Gold'
  }
};

export function getCategoryUrl(category, lang = 'EN') {
  const key = (lang || 'EN').toUpperCase() === 'VI' ? 'VI' : 'EN';
  return CATEGORY_URL_MAP[key][category] || (key === 'VI' ? '/vi/' : '/');
}

export function getCategoryLabel(category, lang = 'EN') {
  const key = (lang || 'EN').toUpperCase() === 'VI' ? 'VI' : 'EN';
  return CATEGORY_LABEL_MAP[key][category] || category || 'Markets';
}

export function getArticleUrl(slug, lang = 'EN') {
  const clean = (slug || '').replace(/^\/+|\/+$/g, '');
  if (!clean) return '/';
  return (lang || 'EN').toUpperCase() === 'VI' ? `/vi/p/${clean}/` : `/p/${clean}/`;
}

const CURATED_TOPIC_IMAGES = {
  gold: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=1200&q=80',
  market: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80',
  chart: 'https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1200&q=80',
  crypto: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
  default: 'https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1200&q=80'
};

function resolveLocalArticleImage(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (rawUrl.includes('/images/articles/') || rawUrl.includes('/images/posts/')) {
    const cleanUrl = rawUrl.split('?')[0].split('#')[0];
    const match = cleanUrl.match(/\/images\/(?:articles|posts)\/.+$/);
    if (match) {
      const relPath = match[0];
      const webpRelPath = relPath.replace(/\.(jpe?g|png)$/i, '.webp');
      if (webpRelPath !== relPath && hasLocalImage(webpRelPath)) {
        return webpRelPath;
      }
      if (hasLocalImage(relPath)) {
        return relPath;
      }
    }
  }
  return null;
}

function extractFeaturedImage(props, page) {
  const slug = (props.Slug?.rich_text?.[0]?.plain_text || page?.id || '').trim();

  if (slug) {
    const candidates = [
      `/images/articles/${slug}/cover.webp`,
      `/images/articles/${slug}/cover.jpg`,
      `/images/articles/${slug}.webp`,
      `/images/articles/${slug}.jpg`
    ];
    for (const rel of candidates) {
      if (hasLocalImage(rel)) {
        return rel;
      }
    }
  }

  let img = props.FeaturedImage?.url || null;
  if (!img && props.FeaturedImage?.files?.[0]) {
    img = props.FeaturedImage.files[0].file?.url || props.FeaturedImage.files[0].external?.url || null;
  }
  if (!img && page.cover) {
    img = page.cover.external?.url || page.cover.file?.url || null;
  }

  if (img) {
    const resolvedLocal = resolveLocalArticleImage(img);
    if (resolvedLocal) return resolvedLocal;
    if (img.includes('/images/articles/') || img.includes('/images/posts/')) {
      img = null;
    } else if (img.includes('raw.githubusercontent.com')) {
      return img;
    }
  }

  const title = (props.Title?.title?.[0]?.plain_text || props.Name?.title?.[0]?.plain_text || '').toLowerCase();
  const summary = (props.Summary?.rich_text?.[0]?.plain_text || '').toLowerCase();
  const text = `${title} ${summary}`;

  if (text.includes('gold') || text.includes('vàng') || text.includes('xau')) {
    return CURATED_TOPIC_IMAGES.gold;
  }
  if (text.includes('bitcoin') || text.includes('btc') || text.includes('crypto')) {
    return CURATED_TOPIC_IMAGES.crypto;
  }
  const cat = (props.Category?.select?.name || '').toLowerCase();
  if (cat.includes('tài chính')) return CURATED_TOPIC_IMAGES.market;
  return img || CURATED_TOPIC_IMAGES.chart;
}

export function isMetadataBlock(block) {
  if (!block) return true;
  const type = block.type;
  if (type === 'toggle') return true;

  if (type === 'paragraph') {
    const text = (block.paragraph?.rich_text?.map(t => t.plain_text).join('') || '').trim();
    if (!text) return true;

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const metadataKeyRegex = /^(title|slug|category|date|summary|published|author|tags|language|pairid)\s*:/i;

    if (lines.length > 0 && lines.every(l => metadataKeyRegex.test(l))) return true;
    if (metadataKeyRegex.test(text)) return true;
  }

  return false;
}

export function extractBlockTextAndHrefs(block) {
  if (!block || !block.type) return '';
  const rich = block?.[block.type]?.rich_text;
  if (!Array.isArray(rich)) return '';
  return rich.map((t) => `${t.plain_text || ''} ${t.href || ''}`).join(' ').trim();
}

export function isCrossEcosystemMmoBlock(block) {
  if (!block || !['bulleted_list_item', 'numbered_list_item', 'paragraph', 'callout', 'quote'].includes(block.type)) {
    return false;
  }
  const combined = extractBlockTextAndHrefs(block);
  if (!combined) return false;
  return /chatgpsplusbot|kho-ai-ha-tang-mmo|mmo-infrastructure|gpm-login|gpmlogin|84\+\s*(?:công cụ|công củ|tool|ai\s+tool)|bản quyền mmo|wholesale mmo/i.test(combined);
}

export function cleanArticleBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];

  let filtered = blocks.filter((b) => !isMetadataBlock(b) && !isCrossEcosystemMmoBlock(b));

  while (filtered.length > 0) {
    const first = filtered[0];
    if (first.type === 'divider') {
      filtered.shift();
      continue;
    }
    if (first.type === 'paragraph') {
      const text = (first.paragraph?.rich_text?.map(t => t.plain_text).join('') || '').trim();
      if (!text) {
        filtered.shift();
        continue;
      }
    }
    break;
  }

  while (filtered.length > 0 && ['divider', 'heading_1', 'heading_2', 'heading_3'].includes(filtered[filtered.length - 1].type)) {
    filtered.pop();
  }

  return filtered;
}

function mapPageToArticle(page) {
  const props = page.properties;
  const rawDate = props.Date?.date?.start || new Date().toISOString().split('T')[0];
  const lastEdited = page.last_edited_time ? page.last_edited_time.split('T')[0] : rawDate;
  const slug = (props.Slug?.rich_text?.[0]?.plain_text || page.id).trim();
  const title = (props.Name?.title?.[0]?.plain_text || 'Untitled Report').trim();
  const seoTitle = (props.SeoTitle?.rich_text?.[0]?.plain_text || '').trim();
  const pairId = (props.PairId?.rich_text?.[0]?.plain_text || '').trim();
  const language = (props.Language?.select?.name || 'EN').trim().toUpperCase();

  return {
    id: page.id,
    title,
    seoTitle,
    slug,
    category: props.Category?.select?.name || 'Phân Tích Crypto và Gold',
    categoryColor: props.Category?.select?.color || 'default',
    date: rawDate,
    dateModified: lastEdited,
    summary: (props.Summary?.rich_text?.[0]?.plain_text || '').trim(),
    featuredImage: extractFeaturedImage(props, page),
    language,
    pairId,
    alternateSlug: null
  };
}

async function fetchAllPublishedArticlesOnce() {
  const filters = [
    {
      property: 'Published',
      checkbox: { equals: true }
    }
  ];

  const allPages = [];
  let startCursor = undefined;

  while (true) {
    const body = {
      filter: { and: filters },
      sorts: [{ property: 'Date', direction: 'descending' }],
      page_size: 100
    };
    if (startCursor) body.start_cursor = startCursor;

    const res = await notionFetchWithRetry(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: 'POST',
      headers: NOTION_HEADERS,
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`[Notion API] Query failed: ${res.status} ${errText}`);
    }

    const data = await res.json();
    if (Array.isArray(data.results)) {
      allPages.push(...data.results);
    }

    if (data.has_more && data.next_cursor) {
      startCursor = data.next_cursor;
    } else {
      break;
    }
  }

  localSlugLookup.clear();
  crossPortalSlugMap.clear();

  const seenLocal = new Set();
  const articles = [];

  for (const page of allPages) {
    const mapped = mapPageToArticle(page);
    if (!mapped.slug) continue;

    if (PORTAL_CATEGORIES.has(mapped.category)) {
      const key = `${mapped.language}:${mapped.slug}`;
      if (seenLocal.has(key)) continue;
      seenLocal.add(key);
      articles.push(mapped);
      localSlugLookup.set(mapped.slug, {
        language: mapped.language,
        category: mapped.category
      });
    } else {
      // Index aimarket.win canonical route for clean cross-domain links in Notion blocks
      const targetPath = mapped.language === 'EN'
        ? `https://aimarket.win/en/p/${mapped.slug}/`
        : `https://aimarket.win/p/${mapped.slug}/`;
      if (!crossPortalSlugMap.has(mapped.slug)) {
        crossPortalSlugMap.set(mapped.slug, targetPath);
      }
    }
  }

  // Link bidirectional EN <-> VI pairs via PairId
  const byPairId = new Map();
  for (const art of articles) {
    if (!art.pairId) continue;
    if (!byPairId.has(art.pairId)) byPairId.set(art.pairId, []);
    byPairId.get(art.pairId).push(art);
  }
  for (const group of byPairId.values()) {
    const enArt = group.find((a) => a.language === 'EN');
    const viArt = group.find((a) => a.language === 'VI');
    if (enArt && viArt) {
      enArt.alternateSlug = viArt.slug;
      viArt.alternateSlug = enArt.slug;
    }
  }

  const enCount = articles.filter((a) => a.language === 'EN' || a.language === 'BOTH').length;
  const viCount = articles.filter((a) => a.language === 'VI' || a.language === 'BOTH').length;
  console.log(`[Notion Cache] Loaded ${articles.length} smarttrader articles (EN=${enCount}, VI=${viCount}); indexed ${crossPortalSlugMap.size} cross-portal routes.`);
  return articles;
}

export async function getPublishedArticles(category = null, lang = 'EN') {
  if (!cachedAllArticlesPromise) {
    cachedAllArticlesPromise = fetchAllPublishedArticlesOnce().catch((err) => {
      cachedAllArticlesPromise = null;
      throw err;
    });
  }

  let result = await cachedAllArticlesPromise;
  if (lang && lang.toUpperCase() !== 'ALL') {
    const upper = lang.toUpperCase();
    result = result.filter((a) => a.language === upper || a.language === 'BOTH');
  }
  if (category) {
    result = result.filter((a) => a.category === category);
  }
  return result;
}

async function fetchChildBlocks(blockId) {
  const children = [];
  let startCursor = undefined;

  while (true) {
    const cursorParam = startCursor ? `&start_cursor=${encodeURIComponent(startCursor)}` : '';
    const res = await notionFetchWithRetry(
      `https://api.notion.com/v1/blocks/${blockId}/children?page_size=100${cursorParam}`,
      { headers: NOTION_HEADERS }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`[Notion API] Blocks fetch failed for ${blockId}: ${res.status} ${errText}`);
    }

    const data = await res.json();
    if (Array.isArray(data.results)) {
      children.push(...data.results);
    }
    if (data.has_more && data.next_cursor) {
      startCursor = data.next_cursor;
    } else {
      break;
    }
  }

  return children;
}

export async function getArticleBlocks(pageId) {
  if (cachedBlocksMap.has(pageId)) {
    return cachedBlocksMap.get(pageId);
  }

  const allBlocks = await fetchChildBlocks(pageId);
  const cleaned = cleanArticleBlocks(allBlocks);

  // Hydrate Notion table_row children so comparison tables render as semantic HTML <table>
  for (const block of cleaned) {
    if (block.type === 'table' && block.has_children) {
      try {
        const rows = await fetchChildBlocks(block.id);
        block.table = {
          ...(block.table || {}),
          rows: rows.filter((r) => r.type === 'table_row')
        };
      } catch (err) {
        console.warn(`[Notion API] Skipping table rows for ${block.id}:`, err?.message || err);
      }
    }
  }

  cachedBlocksMap.set(pageId, cleaned);
  return cleaned;
}

export async function getArticleBySlug(slug, articleSummary = null, lang = null) {
  let summary = articleSummary;
  if (!summary) {
    const all = await getPublishedArticles(null, lang || 'ALL');
    summary = all.find((a) => a.slug === slug) || null;
  }
  if (!summary) return null;

  const blocks = await getArticleBlocks(summary.id);
  return {
    ...summary,
    blocks
  };
}

export function countArticleWords(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return 0;
  let words = 0;
  for (const b of blocks) {
    if (b?.type === 'table' && Array.isArray(b.table?.rows)) {
      for (const row of b.table.rows) {
        const cells = row?.table_row?.cells || [];
        for (const cell of cells) {
          if (Array.isArray(cell)) {
            const txt = cell.map((t) => t.plain_text || '').join(' ').trim();
            if (txt) words += txt.split(/\s+/).length;
          }
        }
      }
      continue;
    }
    const rich = b?.[b.type]?.rich_text;
    if (Array.isArray(rich)) {
      const txt = rich.map((t) => t.plain_text || '').join(' ').trim();
      if (txt) words += txt.split(/\s+/).length;
    }
  }
  return words;
}

export function estimateReadingTimeMinutes(blocks) {
  const words = countArticleWords(blocks);
  if (words === 0) return 3;
  return Math.max(2, Math.round(words / 220));
}

const NEW_MYFXBOOK_URL = 'https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG';

function sanitizeText(rawText) {
  if (!rawText) return '';
  return rawText
    .replace(/https?:\/\/(?:www\.)?myfxbook\.com\/portfolio\/no-pain-no-gain-1\/123170\d\d\/?/gi, NEW_MYFXBOOK_URL)
    .replace(/12317050|12317041/g, '12367128')
    .replace(/https?:\/\/(?:www\.)?tintucnft\.com\/trading-signal-vip\/?/gi, 'https://smarttrader.vip/vi/trading-signal-vip/')
    .replace(/https?:\/\/(?:www\.)?tintucnft\.com\/bot-ea-trading\/?/gi, 'https://smarttrader.vip/vi/bot-ea-trading/')
    .replace(/\s*(?:và|&|and)\s*Tin Tức NFT\s*\((?:https?:\/\/)?tintucnft\.com\)/gi, '')
    .replace(/\(https?:\/\/(?:www\.)?tintucnft\.com\/?\)/gi, '(https://smarttrader.vip)')
    .replace(/\((?:www\.)?tintucnft\.com\)/gi, '(smarttrader.vip)');
}

function normalizeHref(rawHref, lang = 'EN') {
  if (!rawHref) return rawHref;
  let href = rawHref.trim();
  if (/myfxbook\.com\/(?:portfolio\/no-pain-no-gain-1\/)?.*(?:12317041|12317050)/i.test(href)) {
    return NEW_MYFXBOOK_URL;
  }
  href = href.replace(/12317050|12317041/g, '12367128');
  const isEn = (lang || 'EN').toUpperCase() !== 'VI';

  if (/^https?:\/\/t\.me\/willrich\/?$/i.test(href)) {
    return 'https://t.me/willrichus';
  }

  // Normalize internal/cross-domain portal URLs to path for uniform routing
  let pathOnly = null;
  const domainMatch = href.match(/^https?:\/\/(?:www\.)?(smarttrader\.vip|aimarket\.win|tintucnft\.com)(\/[^?#]*)?([?#].*)?$/i);
  if (domainMatch) {
    pathOnly = (domainMatch[2] || '/').replace(/\/+$/, '') || '/';
  } else if (href.startsWith('/')) {
    pathOnly = href.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  }

  if (pathOnly !== null) {
    const pLow = pathOnly.toLowerCase();

    // Legacy AI/MMO routes -> canonical aimarket.win destination
    if (pLow === '/mmo-infrastructure') return 'https://aimarket.win/en/mmo-infrastructure/';
    if (pLow === '/kho-ai-ha-tang-mmo') return 'https://aimarket.win/kho-ai-ha-tang-mmo/';
    if (pLow === '/ai-guides') return 'https://aimarket.win/en/ai-guides/';
    if (pLow === '/huong-dan-ve-ai') return 'https://aimarket.win/huong-dan-ve-ai/';
    if (pLow === '/markets-ai-247') return 'https://aimarket.win/en/ai-tech-news-247/';
    if (pLow === '/thi-truong-va-ai-247') return 'https://aimarket.win/thi-truong-va-ai-247/';

    // Legacy / bilingual Trading routes on smarttrader.vip
    if (pLow === '/bot-ea-trading' || pLow === '/vi/bot-ea-trading') {
      return isEn ? '/automated-bot-trading/' : '/vi/bot-ea-trading/';
    }
    if (pLow === '/automated-bot-trading') {
      return isEn ? '/automated-bot-trading/' : '/vi/bot-ea-trading/';
    }
    if (pLow === '/trading-signal-vip' || pLow === '/vi/trading-signal-vip') {
      return isEn ? '/vip-trading-signals/' : '/vi/trading-signal-vip/';
    }
    if (pLow === '/vip-trading-signals') {
      return isEn ? '/vip-trading-signals/' : '/vi/trading-signal-vip/';
    }
    if (pLow === '/phan-tich-crypto-va-gold' || pLow === '/vi/phan-tich-crypto-va-gold') {
      return isEn ? '/crypto-gold-analysis/' : '/vi/phan-tich-crypto-va-gold/';
    }
    if (pLow === '/crypto-gold-analysis') {
      return isEn ? '/crypto-gold-analysis/' : '/vi/phan-tich-crypto-va-gold/';
    }
    if (
      pLow === '/financial-news' ||
      pLow === '/vi/tin-tuc-thi-truong-tai-chinh' ||
      pLow === '/vi/tin-tuc-thi-trong-tai-chinh' ||
      pLow === '/vi/tin-tuc-thi-trinh-tai-chinh' ||
      pLow === '/vi/tin-tuc-thị-trường-tài-chính'
    ) {
      return isEn ? '/financial-news/' : '/vi/tin-tuc-thi-truong-tai-chinh/';
    }
    if (pLow === '/cong-cu-tinh-lot-quan-tri-rui-ro' || pLow === '/vi/cong-cu-tinh-lot-quan-tri-rui-ro' || pLow === '/position-size-drawdown-calculator') {
      return isEn ? '/position-size-drawdown-calculator/' : '/vi/cong-cu-tinh-lot-quan-tri-rui-ro/';
    }
    if (pLow === '/about' || pLow === '/vi/about') {
      return isEn ? '/about/' : '/vi/about/';
    }
    if (pLow === '/contact' || pLow === '/lien-he' || pLow === '/vi/lien-he') {
      return isEn ? '/contact/' : '/vi/lien-he/';
    }
    if (pLow === '/disclaimer' || pLow === '/mien-tru-trach-nhiem' || pLow === '/vi/mien-tru-trach-nhiem') {
      return isEn ? '/disclaimer/' : '/vi/mien-tru-trach-nhiem/';
    }
    if (pLow === '/privacy-policy' || pLow === '/chinh-sach-bao-mat' || pLow === '/vi/chinh-sach-bao-mat') {
      return isEn ? '/privacy-policy/' : '/vi/chinh-sach-bao-mat/';
    }

    // Article slugs (/p/<slug> or /vi/p/<slug> or /en/p/<slug>)
    const slugMatch = pLow.match(/^\/(?:(?:vi|en)\/)?p\/([^/]+)$/);
    if (slugMatch) {
      const slug = slugMatch[1];
      if (localSlugLookup.has(slug)) {
        const info = localSlugLookup.get(slug);
        return info.language === 'VI' ? `/vi/p/${slug}/` : `/p/${slug}/`;
      }
      if (crossPortalSlugMap.has(slug)) {
        return crossPortalSlugMap.get(slug);
      }
      // Fallback to aimarket.win if domain was aimarket.win or legacy tintucnft.com
      if (href.includes('aimarket.win') || href.includes('tintucnft.com')) {
        return `https://aimarket.win/p/${slug}/`;
      }
    }

    // Other internal links on smarttrader.vip keep trailing slash
    if (!href.startsWith('http') || href.includes('smarttrader.vip')) {
      const normalized = pathOnly === '/' ? '/' : `${pathOnly}/`;
      return normalized;
    }
  }

  return href;
}

export function renderRichText(richTextArray, options = {}) {
  if (!richTextArray || richTextArray.length === 0) return '';
  const lang = options.lang || 'EN';
  return richTextArray.map(t => {
    let text = sanitizeText(t.plain_text);
    if (t.annotations?.bold) text = `<strong>${text}</strong>`;
    if (t.annotations?.italic) text = `<em>${text}</em>`;
    if (t.annotations?.code) text = `<code class="bg-slate-800 text-emerald-400 px-1 py-0.5 rounded text-xs font-mono">${text}</code>`;
    if (t.href) {
      const cleanHref = normalizeHref(t.href, lang);
      const isInternal = cleanHref.startsWith('/') || cleanHref.startsWith('https://smarttrader.vip/');
      if (isInternal) {
        const relHref = cleanHref.replace(/^https:\/\/smarttrader\.vip/, '');
        text = `<a href="${relHref}" class="text-emerald-400 underline hover:text-emerald-300 transition-colors">${text}</a>`;
      } else {
        text = `<a href="${cleanHref}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 underline hover:text-emerald-300 transition-colors">${text}</a>`;
      }
    }
    return text;
  }).join('');
}

function slugifyHeading(richTextArray) {
  if (!Array.isArray(richTextArray)) return '';
  const raw = richTextArray.map((t) => t.plain_text || '').join(' ').trim();
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function renderTableBlock(block, options = {}) {
  const rows = block?.table?.rows;
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const hasColHeader = block.table?.has_column_header !== false;
  const headerRows = hasColHeader ? [rows[0]] : [];
  const bodyRows = hasColHeader ? rows.slice(1) : rows;

  const renderCells = (cells, cellTag) =>
    (cells || [])
      .map((cell) => {
        const html = renderRichText(cell, options) || '—';
        if (cellTag === 'th') {
          return `<th scope="col" class="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-amber-300 bg-slate-900/90 border-b border-slate-700">${html}</th>`;
        }
        return `<td class="px-4 py-3 text-sm text-slate-300 border-b border-slate-800/80 align-top">${html}</td>`;
      })
      .join('');

  const thead = headerRows.length
    ? `<thead><tr>${renderCells(headerRows[0]?.table_row?.cells, 'th')}</tr></thead>`
    : '';
  const tbody = bodyRows.length
    ? `<tbody class="divide-y divide-slate-800/60">${bodyRows
        .map((r) => `<tr class="hover:bg-slate-900/40 transition-colors">${renderCells(r?.table_row?.cells, 'td')}</tr>`)
        .join('')}</tbody>`
    : '';

  return `<div class="my-8 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60 shadow-lg"><table class="min-w-full border-collapse text-left">${thead}${tbody}</table></div>`;
}

export function renderBlockToHtml(block, options = {}) {
  if (isMetadataBlock(block)) {
    return '';
  }

  const type = block.type;
  switch (type) {
    case 'paragraph': {
      const pText = renderRichText(block.paragraph?.rich_text, options);
      return pText ? `<p class="mb-5 text-slate-300 leading-relaxed text-base">${pText}</p>` : '';
    }
    case 'heading_1': {
      const hid = slugifyHeading(block.heading_1?.rich_text);
      const idAttr = hid ? ` id="${hid}"` : '';
      return `<h2${idAttr} class="text-2xl sm:text-3xl font-extrabold text-white mt-10 mb-4 border-b border-slate-800 pb-3 scroll-mt-24">${renderRichText(block.heading_1?.rich_text, options)}</h2>`;
    }
    case 'heading_2': {
      const hid = slugifyHeading(block.heading_2?.rich_text);
      const idAttr = hid ? ` id="${hid}"` : '';
      return `<h2${idAttr} class="text-xl sm:text-2xl font-bold mt-8 mb-3 bg-gradient-to-r from-amber-400 to-cyan-300 bg-clip-text text-transparent scroll-mt-24">${renderRichText(block.heading_2?.rich_text, options)}</h2>`;
    }
    case 'heading_3': {
      const hid = slugifyHeading(block.heading_3?.rich_text);
      const idAttr = hid ? ` id="${hid}"` : '';
      return `<h3${idAttr} class="text-lg sm:text-xl font-bold text-amber-300 mt-6 mb-2 scroll-mt-24">${renderRichText(block.heading_3?.rich_text, options)}</h3>`;
    }
    case 'bulleted_list_item':
      return `<li class="text-slate-300 leading-relaxed">${renderRichText(block.bulleted_list_item?.rich_text, options)}</li>`;
    case 'numbered_list_item':
      return `<li class="text-slate-300 leading-relaxed">${renderRichText(block.numbered_list_item?.rich_text, options)}</li>`;
    case 'table':
      return renderTableBlock(block, options);
    case 'callout': {
      const icon = block.callout?.icon?.emoji || '💡';
      return `<div class="p-5 my-6 bg-slate-900/90 border border-amber-500/30 rounded-2xl text-slate-200 flex items-start space-x-3.5 shadow-lg"><span class="text-2xl leading-none">${icon}</span><div class="text-sm sm:text-base leading-relaxed">${renderRichText(block.callout?.rich_text, options)}</div></div>`;
    }
    case 'quote':
      return `<blockquote class="p-5 my-6 border-l-4 border-amber-400 bg-amber-950/20 rounded-r-2xl italic text-slate-300 text-base leading-relaxed">${renderRichText(block.quote?.rich_text, options)}</blockquote>`;
    case 'code':
      return `<pre class="p-4 my-6 bg-slate-950 rounded-xl overflow-x-auto text-emerald-300 text-sm font-mono border border-slate-800"><code>${renderRichText(block.code?.rich_text, options)}</code></pre>`;
    case 'image': {
      const rawSrc = block.image?.file?.url || block.image?.external?.url || '';
      if (!rawSrc) return '';
      const src = resolveLocalArticleImage(rawSrc) || rawSrc;
      const caption = block.image?.caption?.[0]?.plain_text || '';
      const safeAlt = (caption || 'Market chart analysis').replace(/"/g, '&quot;');
      return `<figure class="my-8"><img src="${src}" alt="${safeAlt}" width="1200" height="675" class="w-full rounded-2xl shadow-xl border border-slate-800 object-cover max-h-[550px]" loading="lazy" decoding="async" />${caption ? `<figcaption class="text-center text-xs text-slate-400 mt-2 italic">${caption}</figcaption>` : ''}</figure>`;
    }
    case 'divider':
      return `<hr class="my-10 border-slate-800" />`;
    default:
      return '';
  }
}

export function renderBlocksToHtml(blocks, options = {}) {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';
  const chunks = [];
  let openListTag = null;

  const closeList = () => {
    if (openListTag) {
      chunks.push(`</${openListTag}>`);
      openListTag = null;
    }
  };

  for (const block of blocks) {
    if (!block || isMetadataBlock(block)) continue;
    if (block.type === 'bulleted_list_item') {
      if (openListTag !== 'ul') {
        closeList();
        chunks.push('<ul class="my-5 space-y-2.5 list-disc pl-6 text-slate-300">');
        openListTag = 'ul';
      }
      chunks.push(renderBlockToHtml(block, options));
    } else if (block.type === 'numbered_list_item') {
      if (openListTag !== 'ol') {
        closeList();
        chunks.push('<ol class="my-5 space-y-2.5 list-decimal pl-6 text-slate-300">');
        openListTag = 'ol';
      }
      chunks.push(renderBlockToHtml(block, options));
    } else {
      closeList();
      const html = renderBlockToHtml(block, options);
      if (html) chunks.push(html);
    }
  }
  closeList();
  return chunks.join('\n');
}

export function splitBlocksForMidCta(blocks) {
  if (!Array.isArray(blocks) || blocks.length < 7) {
    return { beforeBlocks: blocks || [], afterBlocks: [] };
  }
  const plainTextOf = (b) => {
    const rich = b?.[b?.type]?.rich_text;
    return Array.isArray(rich) ? rich.map((t) => t.plain_text || '').join(' ').trim() : '';
  };
  const skipHeadingRe = /đọc tiếp chuyên sâu|related institutional|sẵn sàng tự động|ready to automate|nhận bộ công cụ|deploy automated|câu hỏi thường gặp|\bfaq\b/i;
  const headingCandidates = [];
  for (let i = 3; i <= blocks.length - 4; i++) {
    const t = blocks[i]?.type;
    if ((t === 'heading_2' || t === 'heading_1') && !skipHeadingRe.test(plainTextOf(blocks[i]))) {
      headingCandidates.push(i);
    }
  }
  const target = Math.floor(blocks.length * 0.45);
  let splitIdx = -1;
  if (headingCandidates.length > 0) {
    headingCandidates.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    splitIdx = headingCandidates[0];
  } else {
    const fallbackCandidates = [];
    for (let i = 3; i <= blocks.length - 4; i++) {
      if (
        blocks[i - 1]?.type === 'paragraph' &&
        !['bulleted_list_item', 'numbered_list_item'].includes(blocks[i]?.type)
      ) {
        fallbackCandidates.push(i);
      }
    }
    if (fallbackCandidates.length > 0) {
      fallbackCandidates.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
      splitIdx = fallbackCandidates[0];
    }
  }
  if (splitIdx === -1) {
    return { beforeBlocks: blocks, afterBlocks: [] };
  }
  return {
    beforeBlocks: blocks.slice(0, splitIdx),
    afterBlocks: blocks.slice(splitIdx),
  };
}
