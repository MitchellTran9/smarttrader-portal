let cachedSignalsPromise = null;

const FALLBACK_SIGNALS = [
  {
    kind: 'gold',
    side: 'BUY',
    symbol: 'XAUUSD',
    entry: '3718.50',
    metaLabel: 'PnL',
    metaVal: '+$142.00',
    isPositive: true,
    status: 'CLOSED',
  },
  {
    kind: 'crypto',
    side: 'LONG',
    symbol: 'BTC/USDT',
    entry: '96,400',
    metaLabel: 'SL',
    metaVal: '95,200',
    isPositive: true,
    status: '20x',
  },
  {
    kind: 'crypto',
    side: 'LONG',
    symbol: 'ETH/USDT',
    entry: '3,420',
    metaLabel: 'SL',
    metaVal: '3,355',
    isPositive: true,
    status: '20x',
  },
];

function normalizePayload(data) {
  if (!data || typeof data !== 'object') return FALLBACK_SIGNALS;
  const rows = [];

  const goldList = Array.isArray(data.gold_mt5) ? data.gold_mt5 : [];
  const openGold = goldList.filter((g) => g && g.status === 'OPEN');
  const pickedGold = (openGold.length > 0 ? openGold : goldList).slice(0, 1);

  for (const g of pickedGold) {
    const cleanSym = String(g.symbol || 'XAUUSD').replace(/\.[a-z0-9]+$/i, '').toUpperCase();
    const side = String(g.type || 'BUY').toUpperCase();
    const isOpen = g.status === 'OPEN';
    const profit = parseFloat(g.profit || 0);
    const sign = profit >= 0 ? '+' : '-';
    rows.push({
      kind: 'gold',
      side,
      symbol: cleanSym,
      entry: g.entry ? String(g.entry) : 'Market',
      metaLabel: isOpen ? 'SL' : 'PnL',
      metaVal: isOpen ? String(g.sl || 'Hard SL') : `${sign}$${Math.abs(profit).toFixed(1)}`,
      isPositive: isOpen ? true : profit >= 0,
      status: isOpen ? 'LIVE' : 'MT5',
    });
  }

  const cryptoList = Array.isArray(data.crypto_telegram) ? data.crypto_telegram : [];
  for (const c of cryptoList.slice(0, 3 - rows.length)) {
    const side = String(c.action || 'LONG').toUpperCase();
    const rawEntry = String(c.entry || 'Market').split(/\s*-\s*/)[0].trim();
    const tp0 = Array.isArray(c.tps) && c.tps.length > 0 ? String(c.tps[0]) : '';
    rows.push({
      kind: 'crypto',
      side,
      symbol: String(c.symbol || 'BTC/USDT').toUpperCase(),
      entry: rawEntry,
      metaLabel: tp0 ? 'TP1' : 'SL',
      metaVal: tp0 || String(c.sl || '---'),
      isPositive: side === 'LONG' || side === 'BUY',
      status: String(c.leverage || 'VIP'),
    });
  }

  if (rows.length < 3 && goldList.length > 1) {
    for (const g of goldList.slice(1, 1 + (3 - rows.length))) {
      const cleanSym = String(g.symbol || 'XAUUSD').replace(/\.[a-z0-9]+$/i, '').toUpperCase();
      const side = String(g.type || 'BUY').toUpperCase();
      const profit = parseFloat(g.profit || 0);
      const sign = profit >= 0 ? '+' : '-';
      rows.push({
        kind: 'gold',
        side,
        symbol: cleanSym,
        entry: g.entry ? String(g.entry) : 'Market',
        metaLabel: 'PnL',
        metaVal: `${sign}$${Math.abs(profit).toFixed(1)}`,
        isPositive: profit >= 0,
        status: 'MT5',
      });
    }
  }

  return rows.length > 0 ? rows.slice(0, 3) : FALLBACK_SIGNALS;
}

export async function getInitialSidebarSignals() {
  if (!cachedSignalsPromise) {
    cachedSignalsPromise = (async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch('https://signal.smarttrader.vip/api/signals', {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) return FALLBACK_SIGNALS;
        const json = await res.json();
        return normalizePayload(json);
      } catch (_) {
        return FALLBACK_SIGNALS;
      }
    })();
  }
  return cachedSignalsPromise;
}
