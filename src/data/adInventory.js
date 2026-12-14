/**
 * Centralized Rich-Media Display & Native Sponsored Ad Inventory for SMARTTRADER.VIP
 *
 * Conversion endpoints (100% Trading & Quantitative Finance — YMYL Compliant):
 * - 1-on-1 Trial & MT5 EA Desk: https://t.me/willrichus
 * - Live SMC Signals & Community: https://t.me/channelmcg
 * - Verified Track Record (Real MT5): https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG
 * - PU Prime Partner Account: https://puprime.org/forex-trading-account/?affid=27133479
 * - PU Prime 1-Click Copytrade: https://puprime.onelink.me/...
 * - Binance Crypto Account: https://www.binance.com/register?ref=I2YXFQRI
 * - Reciprocal Partner Network (Homepage & News only, sponsored nofollow): https://aimarket.win
 */

export const SUPPORT_DESK_URL = 'https://t.me/willrichus';
export const CHANNEL_TG_URL = 'https://t.me/channelmcg';
export const MYFXBOOK_URL = 'https://www.myfxbook.com/members/MCGCHANNEL/nopainnogain/12367128/Ik7eswtbZxtfyb3I3XkG';
export const PUPRIME_REGISTER_URL = 'https://puprime.org/forex-trading-account/?affid=27133479';
export const PUPRIME_COPYTRADE_URL =
  'https://puprime.onelink.me/O5Jx?af_xp=referral&pid=SHARE&deep_link_value=code-LPDT7V%7Cplatform-copytrading&deep_link_sub1=spid-1519221&af_dp=com.pubusiness.pu%3A%2F%2F&af_force_deeplink=true&campaignCode=liyldrYgYaRUO788T100Vw==';
export const BINANCE_REF_URL = 'https://www.binance.com/register?ref=I2YXFQRI';

export const AD_TICKER_PRESETS = {
  bot: [
    { code: 'EA', name: 'Myfxbook #12367128', old: 'REAL', tag: '+24.5%*', tone: 'emerald' },
    { code: 'DD', name: 'Recorded Max Drawdown', old: 'CAP', tag: '5.63%', tone: 'gold' },
    { code: 'SL', name: 'Hard Stop-Loss Per Order', old: 'RISK', tag: 'NO GRID', tone: 'cyan' },
    { code: 'IB', name: 'PU Prime MT5 / Copytrade', old: 'FEE', tag: '$0 IB', tone: 'gold' },
  ],
  signals: [
    { code: 'AU', name: 'XAUUSD · London & NY SMC', old: 'MT5', tag: 'HARD SL', tone: 'gold' },
    { code: 'BT', name: 'BTC / ETH · Liquidity Setup', old: 'CRYPTO', tag: 'R:R 1:2.8+', tone: 'cyan' },
    { code: 'TG', name: '@channelmcg · Free Feed', old: 'LIVE', tag: 'FREE', tone: 'emerald' },
    { code: 'BN', name: 'Binance Crypto Execution', old: 'USDT', tag: 'SYNC', tone: 'gold' },
  ],
  risk: [
    { code: 'LT', name: 'Exact Lot Sizing Engine', old: 'XAUUSD', tag: 'FREE', tone: 'cyan' },
    { code: 'DD', name: 'Drawdown Streak Stress Test', old: 'RISK', tag: '0.5–2%', tone: 'gold' },
    { code: 'BN', name: 'Binance Crypto Spot/Fut', old: 'ACCT', tag: 'READY', tone: 'gold' },
    { code: 'PU', name: 'PU Prime MT5 Partner Desk', old: '1:500', tag: '$0 IB', tone: 'emerald' },
  ],
  aimarket: [
    { code: 'AI', name: 'AI & Big Tech News 24/7', old: 'LIVE', tag: 'DAILY', tone: 'emerald' },
    { code: '84', name: '84+ Licensed AI Tools', old: 'HUB', tag: 'PRO', tone: 'emerald' },
    { code: 'WF', name: 'Automation Playbooks', old: 'GUIDE', tag: 'FREE', tone: 'cyan' },
    { code: 'BI', name: 'Bilingual VI · EN Desk', old: 'WEB', tag: '24/7', tone: 'emerald' },
  ],
};

export const AD_CAMPAIGNS = {
  'top-bot': {
    href: SUPPORT_DESK_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/bot-ea-visual.webp',
    accent: 'gold',
    motionPreset: 'bot',
    showChart: true,
    vi: {
      eyebrow: 'MYFXBOOK #12367128 · REAL MT5',
      headline: 'Bot EA Vàng MT5 · Max DD 5.63%*',
      subline: 'Cắt lỗ cứng từng lệnh · Không Martingale · Nhận 1 tuần chạy thử qua @willrichus',
      cta: 'Nhận thử 7 ngày',
    },
    en: {
      eyebrow: 'MYFXBOOK #12367128 · REAL MT5',
      headline: 'Gold MT5 EA · 5.63% Max DD*',
      subline: 'Hard SL per order · Zero martingale · Request 7-day supervised trial via @willrichus',
      cta: '7-Day Trial',
    },
  },

  'top-signals': {
    href: CHANNEL_TG_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/signal-vip-visual.webp',
    accent: 'cyan',
    motionPreset: 'signals',
    showChart: false,
    vi: {
      eyebrow: 'SMC SIGNAL DESK · @CHANNELMCG',
      headline: 'Tín Hiệu Vàng & Crypto Đồng Bộ MT5',
      subline: 'Minh bạch Entry, Hard SL & TP1/TP2 · Vào kênh Telegram hoàn toàn miễn phí',
      cta: 'Vào @channelmcg',
    },
    en: {
      eyebrow: 'SMC SIGNAL DESK · @CHANNELMCG',
      headline: 'Live Gold & Crypto SMC Signals',
      subline: 'Explicit Entry, Hard SL & TP targets synced from MT5 · Join free Telegram channel',
      cta: 'Join @channelmcg',
    },
  },

  'home-mid-signals': {
    href: CHANNEL_TG_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/signal-vip-visual.webp',
    accent: 'cyan',
    motionPreset: 'signals',
    showChart: false,
    vi: {
      eyebrow: 'TELEGRAM SMC LIVE · @CHANNELMCG',
      headline: 'Theo Dõi Tín Hiệu Vàng XAUUSD & Crypto Miễn Phí 24/7',
      subline: 'Đồng bộ lệnh trực tiếp từ Webhook MT5 · Quản trị rủi ro rõ ràng, không gồng lỗ âm',
      cta: 'Vào @channelmcg',
    },
    en: {
      eyebrow: 'TELEGRAM SMC LIVE · @CHANNELMCG',
      headline: 'Follow Live Gold XAUUSD & Crypto Signals Free 24/7',
      subline: 'Synced directly from MT5 webhook with explicit Hard Stop Loss & R:R structure',
      cta: 'Join @channelmcg',
    },
  },

  'partner-aimarket': {
    href: {
      vi: 'https://aimarket.win/',
      en: 'https://aimarket.win/en/',
    },
    external: true,
    sponsored: true,
    image: '/images/ads/smarttrader-cover-visual.webp',
    accent: 'emerald',
    motionPreset: 'aimarket',
    showChart: false,
    vi: {
      eyebrow: 'ĐỐI TÁC HỆ SINH THÁI · AIMARKET.WIN',
      headline: 'AI Market — Tin Công Nghệ AI 24/7 & Bộ Công Cụ Bản Quyền',
      subline: 'Cổng thông tin chuyên biệt về mô hình AI mới nhất, hướng dẫn tự động hóa & 84+ công cụ làm việc',
      cta: 'Vào aimarket.win',
    },
    en: {
      eyebrow: 'PARTNER NETWORK · AIMARKET.WIN',
      headline: 'AI Market — 24/7 AI News, Guides & 84+ Software Tools',
      subline: 'Dedicated AI portal tracking frontier models, automation playbooks & licensed productivity tools',
      cta: 'Visit aimarket.win',
    },
  },

  'article-mid-ea': {
    href: SUPPORT_DESK_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/bot-ea-visual.webp',
    accent: 'gold',
    motionPreset: 'bot',
    showChart: true,
    vi: {
      eyebrow: 'NO PAIN NO GAIN EA · MYFXBOOK #12367128',
      headline: 'Chạy Thử 7 Ngày Bot EA Vàng MT5 — Hard SL, DD 5.63%*',
      subline: 'Hiệu suất quá khứ không đảm bảo lợi nhuận tương lai · Hỗ trợ cài đặt 1-1 qua @willrichus',
      cta: 'Nhận thử 7 ngày',
    },
    en: {
      eyebrow: 'NO PAIN NO GAIN EA · MYFXBOOK #12367128',
      headline: '7-Day Gold MT5 EA Trial — Hard SL, 5.63% Max DD*',
      subline: 'Past Myfxbook telemetry does not guarantee future returns · 1-on-1 desk via @willrichus',
      cta: 'Request Trial',
    },
  },

  'article-mid-crypto': {
    href: {
      vi: '/vi/cong-cu-tinh-lot-quan-tri-rui-ro/',
      en: '/position-size-drawdown-calculator/',
    },
    external: false,
    sponsored: false,
    image: '/images/ads/signal-vip-visual.webp',
    accent: 'cyan',
    motionPreset: 'risk',
    showChart: false,
    vi: {
      eyebrow: 'QUẢN TRỊ RỦI RO CRYPTO & VÀNG',
      headline: 'Tính Chuẩn Khối Lượng Lot & Mô Phỏng Chuỗi Drawdown Miễn Phí',
      subline: 'Đo trước ngưỡng chịu đựng tài khoản trước khi vào lệnh biến động mạnh',
      cta: 'Tính Lot & Rủi Ro',
    },
    en: {
      eyebrow: 'CRYPTO & GOLD RISK ENGINE',
      headline: 'Calculate Exact Position Size & Drawdown Buffer Free',
      subline: 'Stress-test losing streaks and fixed % risk before entering high-volatility swings',
      cta: 'Open Calculator',
    },
  },

  'sidebar-mrec-signals': {
    href: CHANNEL_TG_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/smarttrader-cover-visual.webp',
    accent: 'gold',
    motionPreset: 'signals',
    showChart: false,
    vi: {
      eyebrow: 'TÍN HIỆU SMC 24/7',
      headline: 'Đừng vào lệnh Vàng theo cảm tính.',
      subline: 'Sổ lệnh MT5 & Crypto · @channelmcg',
      cta: 'Vào @channelmcg',
    },
    en: {
      eyebrow: 'LIVE SMC DESK',
      headline: 'Trade Gold with structure, not FOMO.',
      subline: 'MT5 & Crypto tape · @channelmcg',
      cta: 'Join @channelmcg',
    },
  },

  'sidebar-mrec-bot': {
    href: SUPPORT_DESK_URL,
    external: true,
    sponsored: false,
    image: '/images/ads/smarttrader-cover-visual.webp',
    accent: 'gold',
    motionPreset: 'bot',
    showChart: false,
    vi: {
      eyebrow: 'MYFXBOOK #12367128',
      headline: 'Kiểm chứng thật trước khi chạy vốn.',
      subline: 'Max DD 5.63%* · Thử 7 ngày',
      cta: 'Nhận thử ngay',
    },
    en: {
      eyebrow: 'MYFXBOOK #12367128',
      headline: 'Audit live data before scaling.',
      subline: '5.63% Max DD* · 7-day trial',
      cta: 'Request trial',
    },
  },
};

export function resolveCampaign({ slot, lang = 'vi', campaignId, contextText = '' }) {
  const locale = lang === 'en' ? 'en' : 'vi';
  let resolvedId = campaignId;

  if (!resolvedId) {
    if (slot === 'top-billboard') resolvedId = 'top-bot';
    else if (slot === 'home-mid-strip') resolvedId = 'home-mid-signals';
    else if (slot === 'partner-cross-promo') resolvedId = 'partner-aimarket';
    else if (slot === 'sidebar-mrec') resolvedId = 'sidebar-mrec-signals';
    else if (slot === 'article-mid') {
      const isCrypto = /\bbtc\b|bitcoin|\beth\b|crypto|altcoin|solana|binance|stablecoin/i.test(
        contextText || ''
      );
      resolvedId = isCrypto ? 'article-mid-crypto' : 'article-mid-ea';
    }
  }

  const entry = AD_CAMPAIGNS[resolvedId] || AD_CAMPAIGNS['top-bot'];
  const copy = entry[locale] || entry.vi;
  const href = typeof entry.href === 'string' ? entry.href : entry.href[locale];
  const tickerRows = AD_TICKER_PRESETS[entry.motionPreset || 'bot'] || AD_TICKER_PRESETS.bot;

  return {
    id: resolvedId,
    href,
    external: Boolean(entry.external),
    sponsored: Boolean(entry.sponsored),
    image: entry.image,
    accent: entry.accent || 'gold',
    motionPreset: entry.motionPreset || 'bot',
    showChart: Boolean(entry.showChart),
    tickerRows,
    ...copy,
  };
}

export function getSponsoredSpotlightItems(lang = 'vi') {
  const isEn = lang === 'en';
  return [
    {
      sponsor: isEn ? 'Audited · Myfxbook #12367128' : 'Kiểm chứng · Myfxbook #12367128',
      title: isEn
        ? 'No Pain No Gain MT5 EA & 1-Click PU Prime Copytrade'
        : 'Bot EA Vàng MT5 & Copytrade 1-Click Trên PU Prime',
      summary: isEn
        ? 'Real MT5 track record (+24.5%*, 5.63% Max DD, Hard SL). Past performance does not guarantee future returns.'
        : 'Hồ sơ tài khoản thực (+24.5%*, Max DD 5.63%, Hard SL). Hiệu suất lịch sử không đảm bảo lợi nhuận tương lai.',
      cta: isEn ? 'Inspect Bot & Trial →' : 'Xem Hồ Sơ & Chạy Thử →',
      href: isEn ? '/automated-bot-trading/' : '/vi/bot-ea-trading/',
      external: false,
      sponsored: false,
      image: '/images/ads/bot-ea-visual.webp',
      tag: 'DD 5.63%*',
    },
    {
      sponsor: isEn ? 'Live Desk · MT5 Webhook' : 'Sổ Lệnh Thực · Webhook MT5',
      title: isEn
        ? 'Real-Time Gold (XAUUSD) & Crypto SMC Signal Board'
        : 'Bảng Tín Hiệu Vàng (XAUUSD) & Crypto Chuẩn SMC Realtime',
      summary: isEn
        ? 'Transparent Entry, Hard Stop Loss, and staggered Take Profit updates synced straight from our desk.'
        : 'Cập nhật điểm vào lệnh, cắt lỗ cứng và TP từng phần đồng bộ trực tiếp từ MT5 & kênh @channelmcg.',
      cta: isEn ? 'Open Live Signal Board →' : 'Mở Bảng Tín Hiệu Live →',
      href: isEn ? '/vip-trading-signals/' : '/vi/trading-signal-vip/',
      external: false,
      sponsored: false,
      image: '/images/ads/signal-vip-visual.webp',
      tag: 'LIVE TAPE',
    },
    {
      sponsor: isEn ? 'Partner Broker · Crypto Exchange' : 'Đối Tác Sàn Giao Dịch',
      title: isEn
        ? 'Create Binance Account for Crypto SMC Execution & USDT'
        : 'Tạo Tài Khoản Binance Giao Dịch Crypto & Nạp Rút USDT',
      summary: isEn
        ? 'High-liquidity Spot & Futures execution for Crypto setups, or register PU Prime MT5 for Gold Copytrade.'
        : 'Thanh khoản sâu cho các kèo Crypto SMC trên Binance, hoặc mở tài khoản PU Prime MT5 chạy Copytrade Vàng.',
      cta: isEn ? 'Register on Binance ↗' : 'Tạo Tài Khoản Binance ↗',
      href: BINANCE_REF_URL,
      external: true,
      sponsored: true,
      image: '/images/ads/partner-exchange-visual.webp',
      tag: 'BINANCE',
    },
  ];
}
