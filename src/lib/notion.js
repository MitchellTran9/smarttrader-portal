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

// =========================================================================
// RATE-LIMIT QUEUE + RETRY + IN-MEMORY BUILD CACHE (Fix HTTP 429 & Soft 404)
// =========================================================================
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let notionQueueChain = Promise.resolve();
let lastRequestTime = 0;
const MIN_INTERVAL_MS = 340; // ~2.9 req/s (safely under Notion's 3 req/s limit)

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

// Category URL mapping
export const CATEGORY_URL_MAP = {
  'Thị Trường và AI 247': '/markets-ai-247',
  'Hướng Dẫn Về AI': '/ai-guides',
  'Phân Tích Crypto và Gold': '/crypto-gold-analysis'
};

export function getCategoryUrl(category) {
  return CATEGORY_URL_MAP[category] || '/';
}

// Curated high-resolution 16:9 topic images
const CURATED_TOPIC_IMAGES = {
  gold: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=1200&q=80', // Real Gold bullion bars
  hardware: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80', // Server racks & enterprise IT hardware
  coding: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80', // Modern IDE coding editor
  aivideo: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80', // AI visual generation
  market: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80', // Multi-screen macro trading desk
  chart: 'https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1200&q=80', // Candlestick technical chart
  crypto: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', // Crypto hardware chip
  default: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80'
};

function resolveLocalArticleImage(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (rawUrl.includes('/images/articles/') || rawUrl.includes('/images/posts/')) {
    const cleanUrl = rawUrl.split('?')[0].split('#')[0];
    const match = cleanUrl.match(/\/images\/(?:articles|posts)\/.+$/);
    if (match) {
      const relPath = match[0];
      // Prefer optimized WebP version when present in local public/images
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

  // 1. TOP PRIORITY: Local image in public/images/articles (served via Cloudflare Pages CDN)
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
    // Avoid returning stale raw.githubusercontent.com paths for local article assets that were migrated to WebP
    if (img.includes('/images/articles/') || img.includes('/images/posts/')) {
      img = null;
    } else if (img.includes('raw.githubusercontent.com')) {
      return img;
    }
  }

  const title = (props.Title?.title?.[0]?.plain_text || props.Name?.title?.[0]?.plain_text || '').toLowerCase();
  const summary = (props.Summary?.rich_text?.[0]?.plain_text || '').toLowerCase();
  const text = `${title} ${summary}`;

  // Gold / XAUUSD check: strictly no Bitcoin image for Gold
  if (text.includes('gold') || text.includes('vàng') || text.includes('xau')) {
    if (!img || img.includes('photo-1621416894569')) {
      return CURATED_TOPIC_IMAGES.gold;
    }
  }

  // Infrastructure / VPS / Hardware check
  if (
    text.includes('vps') || text.includes('proxy') || text.includes('infrastructure') ||
    text.includes('server') || text.includes('hardware') || text.includes('hạ tầng') ||
    text.includes('latency') || text.includes('ping') || text.includes('asic')
  ) {
    if (!img || img.includes('photo-1611974789855') || img.includes('photo-1621416894569')) {
      return CURATED_TOPIC_IMAGES.hardware;
    }
  }

  // AI Coding check (Cursor, Replit, Code)
  if (text.includes('cursor') || text.includes('replit') || text.includes('code') || text.includes('coding')) {
    if (!img || img.includes('photo-1558494949')) {
      return CURATED_TOPIC_IMAGES.coding;
    }
  }

  // AI Video check (Runway, Kling, Video)
  if (text.includes('runway') || text.includes('kling') || text.includes('video') || text.includes('animation')) {
    if (!img || img.includes('photo-1558494949')) {
      return CURATED_TOPIC_IMAGES.aivideo;
    }
  }

  if (img) return img;

  // Fallback by Category
  const cat = (props.Category?.select?.name || '').toLowerCase();
  if (cat.includes('market') || cat.includes('thị trường')) return CURATED_TOPIC_IMAGES.market;
  if (cat.includes('guide') || cat.includes('hướng dẫn')) return CURATED_TOPIC_IMAGES.aivideo;
  if (cat.includes('crypto') || cat.includes('phân tích')) return CURATED_TOPIC_IMAGES.gold;

  return CURATED_TOPIC_IMAGES.default;
}

export function isMetadataBlock(block) {
  if (!block) return true;
  const type = block.type;

  // Always skip toggle blocks (internal social media kit)
  if (type === 'toggle') return true;

  // Check if paragraph contains raw frontmatter key-value
  if (type === 'paragraph') {
    const text = (block.paragraph?.rich_text?.map(t => t.plain_text).join('') || '').trim();
    if (!text) return true; // Empty line

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const metadataKeyRegex = /^(title|slug|category|date|summary|published|author|tags|language)\s*:/i;

    if (lines.length > 0 && lines.every(l => metadataKeyRegex.test(l))) {
      return true;
    }
    if (metadataKeyRegex.test(text)) {
      return true;
    }
  }

  return false;
}

export function cleanArticleBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];

  // 1. Remove raw metadata blocks anywhere
  let filtered = blocks.filter(b => !isMetadataBlock(b));

  // 2. Strip leading dividers or empty paragraphs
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

  return filtered;
}

function mapPageToArticle(page) {
  const props = page.properties;
  const rawDate = props.Date?.date?.start || new Date().toISOString().split('T')[0];
  const lastEdited = page.last_edited_time ? page.last_edited_time.split('T')[0] : rawDate;
  const slug = (props.Slug?.rich_text?.[0]?.plain_text || page.id).trim();
  const title = (props.Name?.title?.[0]?.plain_text || 'Untitled Article').trim();
  const seoTitle = (props.SeoTitle?.rich_text?.[0]?.plain_text || '').trim();

  return {
    id: page.id,
    title,
    seoTitle,
    slug,
    category: props.Category?.select?.name || 'General',
    categoryColor: props.Category?.select?.color || 'default',
    date: rawDate,
    dateModified: lastEdited,
    summary: (props.Summary?.rich_text?.[0]?.plain_text || '').trim(),
    featuredImage: extractFeaturedImage(props, page),
    language: props.Language?.select?.name || 'EN'
  };
}

async function fetchAllPublishedArticlesOnce() {
  const filters = [
    {
      property: 'Published',
      checkbox: { equals: true }
    },
    {
      or: [
        { property: 'Language', select: { equals: 'EN' } },
        { property: 'Language', select: { equals: 'Both' } }
      ]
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

  // Deduplicate by slug keeping the latest entry
  const seen = new Set();
  const articles = [];
  for (const page of allPages) {
    const mapped = mapPageToArticle(page);
    if (!mapped.slug || seen.has(mapped.slug)) continue;
    seen.add(mapped.slug);
    articles.push(mapped);
  }

  console.log(`[Notion Cache] Loaded ${articles.length} unique EN/Both published articles across all pages.`);
  return articles;
}

export async function getPublishedArticles(category = null) {
  if (!cachedAllArticlesPromise) {
    cachedAllArticlesPromise = fetchAllPublishedArticlesOnce().catch((err) => {
      cachedAllArticlesPromise = null;
      throw err;
    });
  }

  const allArticles = await cachedAllArticlesPromise;
  if (!category) return allArticles;
  return allArticles.filter((a) => a.category === category);
}

export async function getArticleBlocks(pageId) {
  if (cachedBlocksMap.has(pageId)) {
    return cachedBlocksMap.get(pageId);
  }

  const allBlocks = [];
  let startCursor = undefined;

  while (true) {
    const cursorParam = startCursor ? `&start_cursor=${encodeURIComponent(startCursor)}` : '';
    const res = await notionFetchWithRetry(
      `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100${cursorParam}`,
      { headers: NOTION_HEADERS }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`[Notion API] Blocks fetch failed for ${pageId}: ${res.status} ${errText}`);
    }

    const data = await res.json();
    if (Array.isArray(data.results)) {
      allBlocks.push(...data.results);
    }
    if (data.has_more && data.next_cursor) {
      startCursor = data.next_cursor;
    } else {
      break;
    }
  }

  const cleaned = cleanArticleBlocks(allBlocks);
  cachedBlocksMap.set(pageId, cleaned);
  return cleaned;
}

export async function getArticleBySlug(slug, articleSummary = null) {
  let summary = articleSummary;
  if (!summary) {
    const all = await getPublishedArticles();
    summary = all.find((a) => a.slug === slug) || null;
  }
  if (!summary) return null;

  const blocks = await getArticleBlocks(summary.id);
  return {
    ...summary,
    blocks
  };
}

export function estimateReadingTimeMinutes(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return 3;
  let words = 0;
  for (const b of blocks) {
    const rich = b?.[b.type]?.rich_text;
    if (Array.isArray(rich)) {
      const txt = rich.map((t) => t.plain_text || '').join(' ').trim();
      if (txt) words += txt.split(/\s+/).length;
    }
  }
  return Math.max(2, Math.round(words / 220));
}

function normalizeHref(rawHref) {
  if (!rawHref) return rawHref;
  let href = rawHref.trim();
  // Fix legacy wrong admin handle https://t.me/willrich -> https://t.me/willrichus
  if (/^https?:\/\/t\.me\/willrich\/?$/i.test(href)) {
    return 'https://t.me/willrichus';
  }
  if (/^https?:\/\/(www\.)?smarttrader\.vip(\/[^?#]*)?$/i.test(href)) {
    href = href.replace(/^http:\/\//i, 'https://').replace(/^https:\/\/www\./i, 'https://');
  }
  return href;
}

export function renderRichText(richTextArray) {
  if (!richTextArray || richTextArray.length === 0) return '';
  return richTextArray.map(t => {
    let text = t.plain_text;
    if (t.annotations?.bold) text = `<strong>${text}</strong>`;
    if (t.annotations?.italic) text = `<em>${text}</em>`;
    if (t.annotations?.code) text = `<code class="bg-slate-800 text-emerald-400 px-1 py-0.5 rounded text-xs font-mono">${text}</code>`;
    if (t.href) {
      const cleanHref = normalizeHref(t.href);
      const isInternal = cleanHref.startsWith('/') || cleanHref.startsWith('https://smarttrader.vip');
      if (isInternal) {
        const relHref = cleanHref.replace(/^https:\/\/smarttrader\.vip/, '') || '/';
        text = `<a href="${relHref}" class="text-emerald-400 underline hover:text-emerald-300 transition-colors">${text}</a>`;
      } else {
        text = `<a href="${cleanHref}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 underline hover:text-emerald-300 transition-colors">${text}</a>`;
      }
    }
    return text;
  }).join('');
}

export function renderBlockToHtml(block) {
  if (isMetadataBlock(block)) {
    return '';
  }

  const type = block.type;
  switch (type) {
    case 'paragraph': {
      const pText = renderRichText(block.paragraph?.rich_text);
      return pText ? `<p class="mb-5 text-slate-300 leading-relaxed text-base">${pText}</p>` : '';
    }
    case 'heading_1':
      return `<h2 class="text-2xl sm:text-3xl font-extrabold text-white mt-10 mb-4 border-b border-slate-800 pb-3">${renderRichText(block.heading_1?.rich_text)}</h2>`;
    case 'heading_2':
      return `<h3 class="text-xl sm:text-2xl font-bold text-white mt-8 mb-3 bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">${renderRichText(block.heading_2?.rich_text)}</h3>`;
    case 'heading_3':
      return `<h4 class="text-lg sm:text-xl font-bold text-amber-300 mt-6 mb-2">${renderRichText(block.heading_3?.rich_text)}</h4>`;
    case 'bulleted_list_item':
      return `<li class="ml-6 list-disc text-slate-300 mb-2.5 leading-relaxed">${renderRichText(block.bulleted_list_item?.rich_text)}</li>`;
    case 'numbered_list_item':
      return `<li class="ml-6 list-decimal text-slate-300 mb-2.5 leading-relaxed">${renderRichText(block.numbered_list_item?.rich_text)}</li>`;
    case 'callout': {
      const icon = block.callout?.icon?.emoji || '💡';
      return `<div class="p-5 my-6 bg-slate-900/90 border border-emerald-500/30 rounded-2xl text-slate-200 flex items-start space-x-3.5 shadow-lg"><span class="text-2xl leading-none">${icon}</span><div class="text-sm sm:text-base leading-relaxed">${renderRichText(block.callout?.rich_text)}</div></div>`;
    }
    case 'quote':
      return `<blockquote class="p-5 my-6 border-l-4 border-amber-400 bg-amber-950/20 rounded-r-2xl italic text-slate-300 text-base leading-relaxed">${renderRichText(block.quote?.rich_text)}</blockquote>`;
    case 'code':
      return `<pre class="p-4 my-6 bg-slate-950 rounded-xl overflow-x-auto text-emerald-300 text-sm font-mono border border-slate-800"><code>${renderRichText(block.code?.rich_text)}</code></pre>`;
    case 'image': {
      const rawSrc = block.image?.file?.url || block.image?.external?.url || '';
      if (!rawSrc) return '';
      const src = resolveLocalArticleImage(rawSrc) || rawSrc;
      const caption = block.image?.caption?.[0]?.plain_text || '';
      const safeAlt = (caption || 'Article illustration').replace(/"/g, '&quot;');
      return `<figure class="my-8"><img src="${src}" alt="${safeAlt}" width="1200" height="675" class="w-full rounded-2xl shadow-xl border border-slate-800 object-cover max-h-[550px]" loading="lazy" decoding="async" />${caption ? `<figcaption class="text-center text-xs text-slate-400 mt-2 italic">${caption}</figcaption>` : ''}</figure>`;
    }
    case 'divider':
      return `<hr class="my-10 border-slate-800" />`;
    default:
      return '';
  }
}
