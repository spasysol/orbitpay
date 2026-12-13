import { config } from './config.js';

/**
 * Live prices from CoinGecko.
 * - Default: public keyless endpoint (rate-limited, fine for a demo).
 * - If COINGECKO_API_KEY is set: uses the key. COINGECKO_PLAN=pro targets
 *   pro-api.coingecko.com with x-cg-pro-api-key; any other plan value uses
 *   the demo header x-cg-demo-api-key on the public host.
 * The key is read from the environment only and never stored in the repo.
 */
export function priceSourceLabel() {
  if (!config.coingeckoApiKey) return 'CoinGecko public API (no key)';
  return config.coingeckoPlan === 'pro'
    ? 'CoinGecko Pro API (key from env)'
    : 'CoinGecko Demo API (key from env)';
}

export async function fetchPrices(coinIds) {
  const ids = [...new Set(coinIds)].filter(Boolean);
  if (ids.length === 0) return {};
  const pro = Boolean(config.coingeckoApiKey) && config.coingeckoPlan === 'pro';
  const host = pro ? 'https://pro-api.coingecko.com' : 'https://api.coingecko.com';
  const url = `${host}/api/v3/simple/price?ids=${encodeURIComponent(ids.join(','))}&vs_currencies=usd`;
  const headers = { accept: 'application/json' };
  if (config.coingeckoApiKey) {
    headers[pro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = config.coingeckoApiKey;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`CoinGecko price fetch failed: HTTP ${res.status}`);
  }
  const data = await res.json();
  const prices = {};
  for (const id of ids) {
    if (data[id]?.usd != null) prices[id] = Number(data[id].usd);
  }
  return prices;
}
