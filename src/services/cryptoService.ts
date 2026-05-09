export interface CryptoCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number;
  circulating_supply: number;
  total_supply: number | null;
  ath: number;
  ath_change_percentage: number;
  sparkline_in_7d?: { price: number[] };
  last_updated: string;
}

export interface MarketData {
  total_market_cap: number;
  total_volume: number;
  market_cap_percentage: { btc: number; eth: number };
  active_cryptocurrencies: number;
}

export interface CryptoHistory {
  prices: [number, number][];
}

const API_BASE = 'https://api.coingecko.com/api/v3';


let cache: Map<string, { data: any; timestamp: number }> = new Map();
const CACHE_DURATION = 30000; // 30 seconds

async function fetchWithCache(url: string): Promise<any> {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) {
      if (response.status === 429) {
        // Rate limited - use fallback data
        return getFallbackData(url);
      }
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    cache.set(url, { data, timestamp: Date.now() });
    return data;
  } catch {
    return getFallbackData(url);
  }
}

function getFallbackData(url: string): any {
  if (url.includes('coins/markets')) {
    return fallbackCoins;
  }
  if (url.includes('global')) {
    return fallbackMarketData;
  }
  if (url.includes('market_chart')) {
    return { prices: fallbackPrices };
  }
  return null;
}

const fallbackCoins: CryptoCoin[] = [
  { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', image: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png', current_price: 104523, market_cap: 2078000000000, market_cap_rank: 1, total_volume: 48500000000, price_change_percentage_24h: 2.34, price_change_percentage_7d_in_currency: 5.67, circulating_supply: 19800000, total_supply: 21000000, ath: 108000, ath_change_percentage: -3.2, sparkline_in_7d: { price: [98000, 99500, 97800, 100200, 101500, 103000, 102500, 104000, 103500, 104523] }, last_updated: new Date().toISOString() },
  { id: 'ethereum', symbol: 'eth', name: 'Ethereum', image: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png', current_price: 3845, market_cap: 463000000000, market_cap_rank: 2, total_volume: 22000000000, price_change_percentage_24h: -1.23, price_change_percentage_7d_in_currency: 3.45, circulating_supply: 120200000, total_supply: null, ath: 4878, ath_change_percentage: -21.2, sparkline_in_7d: { price: [3600, 3650, 3700, 3680, 3750, 3800, 3780, 3820, 3830, 3845] }, last_updated: new Date().toISOString() },
  { id: 'tether', symbol: 'usdt', name: 'Tether', image: 'https://assets.coingecko.com/coins/images/325/small/Tether.png', current_price: 1.00, market_cap: 125000000000, market_cap_rank: 3, total_volume: 65000000000, price_change_percentage_24h: 0.01, price_change_percentage_7d_in_currency: 0.02, circulating_supply: 125000000000, total_supply: 125000000000, ath: 1.32, ath_change_percentage: -24.2, sparkline_in_7d: { price: [1.0, 1.0, 0.999, 1.0, 1.001, 1.0, 0.999, 1.0, 1.0, 1.0] }, last_updated: new Date().toISOString() },
  { id: 'solana', symbol: 'sol', name: 'Solana', image: 'https://assets.coingecko.com/coins/images/4128/small/solana.png', current_price: 172.45, market_cap: 82000000000, market_cap_rank: 4, total_volume: 4200000000, price_change_percentage_24h: 4.56, price_change_percentage_7d_in_currency: 12.34, circulating_supply: 475000000, total_supply: 580000000, ath: 260, ath_change_percentage: -33.7, sparkline_in_7d: { price: [155, 158, 160, 162, 165, 168, 170, 169, 171, 172.45] }, last_updated: new Date().toISOString() },
  { id: 'binancecoin', symbol: 'bnb', name: 'BNB', image: 'https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png', current_price: 645, market_cap: 94000000000, market_cap_rank: 5, total_volume: 2100000000, price_change_percentage_24h: -0.87, price_change_percentage_7d_in_currency: 1.23, circulating_supply: 146000000, total_supply: 146000000, ath: 720, ath_change_percentage: -10.4, sparkline_in_7d: { price: [630, 632, 628, 635, 640, 638, 642, 643, 644, 645] }, last_updated: new Date().toISOString() },
  { id: 'ripple', symbol: 'xrp', name: 'XRP', image: 'https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png', current_price: 2.35, market_cap: 137000000000, market_cap_rank: 6, total_volume: 8500000000, price_change_percentage_24h: 3.21, price_change_percentage_7d_in_currency: 8.9, circulating_supply: 58300000000, total_supply: 100000000000, ath: 3.40, ath_change_percentage: -30.9, sparkline_in_7d: { price: [2.10, 2.15, 2.18, 2.20, 2.25, 2.28, 2.30, 2.32, 2.33, 2.35] }, last_updated: new Date().toISOString() },
  { id: 'cardano', symbol: 'ada', name: 'Cardano', image: 'https://assets.coingecko.com/coins/images/975/small/cardano.png', current_price: 0.78, market_cap: 27500000000, market_cap_rank: 7, total_volume: 890000000, price_change_percentage_24h: -2.45, price_change_percentage_7d_in_currency: -1.23, circulating_supply: 35300000000, total_supply: 45000000000, ath: 3.09, ath_change_percentage: -74.8, sparkline_in_7d: { price: [0.82, 0.81, 0.80, 0.79, 0.785, 0.78, 0.775, 0.77, 0.775, 0.78] }, last_updated: new Date().toISOString() },
  { id: 'dogecoin', symbol: 'doge', name: 'Dogecoin', image: 'https://assets.coingecko.com/coins/images/5/small/dogecoin.png', current_price: 0.225, market_cap: 33000000000, market_cap_rank: 8, total_volume: 2800000000, price_change_percentage_24h: 5.67, price_change_percentage_7d_in_currency: 15.23, circulating_supply: 147000000000, total_supply: null, ath: 0.73, ath_change_percentage: -69.2, sparkline_in_7d: { price: [0.195, 0.198, 0.200, 0.205, 0.210, 0.215, 0.218, 0.220, 0.222, 0.225] }, last_updated: new Date().toISOString() },
  { id: 'avalanche-2', symbol: 'avax', name: 'Avalanche', image: 'https://assets.coingecko.com/coins/images/12559/small/avalanche-logo.png', current_price: 25.67, market_cap: 10800000000, market_cap_rank: 9, total_volume: 680000000, price_change_percentage_24h: -3.12, price_change_percentage_7d_in_currency: 2.45, circulating_supply: 420000000, total_supply: 720000000, ath: 144.96, ath_change_percentage: -82.3, sparkline_in_7d: { price: [24, 24.5, 24.8, 25, 25.2, 25.5, 25.3, 25.6, 25.5, 25.67] }, last_updated: new Date().toISOString() },
  { id: 'polkadot', symbol: 'dot', name: 'Polkadot', image: 'https://assets.coingecko.com/coins/images/12171/small/polkadot.png', current_price: 5.12, market_cap: 7800000000, market_cap_rank: 10, total_volume: 320000000, price_change_percentage_24h: 1.89, price_change_percentage_7d_in_currency: -0.56, circulating_supply: 1520000000, total_supply: null, ath: 55.0, ath_change_percentage: -90.7, sparkline_in_7d: { price: [5.0, 5.05, 5.08, 5.10, 5.12, 5.08, 5.10, 5.11, 5.10, 5.12] }, last_updated: new Date().toISOString() },
];

const fallbackMarketData: MarketData = {
  total_market_cap: 3200000000000,
  total_volume: 125000000000,
  market_cap_percentage: { btc: 58.2, eth: 14.5 },
  active_cryptocurrencies: 14500,
};

const fallbackPrices: [number, number][] = [
  [Date.now() - 86400000 * 7, 98000],
  [Date.now() - 86400000 * 6, 99500],
  [Date.now() - 86400000 * 5, 97800],
  [Date.now() - 86400000 * 4, 100200],
  [Date.now() - 86400000 * 3, 101500],
  [Date.now() - 86400000 * 2, 103000],
  [Date.now() - 86400000, 102500],
  [Date.now(), 104523],
];

export const cryptoService = {
  getCoins: async (currency = 'usd', page = 1, perPage = 50): Promise<CryptoCoin[]> => {
    try {
      const data = await fetchWithCache(
        `${API_BASE}/coins/markets?vs_currency=${currency}&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=24h,7d`
      );
      return data || fallbackCoins;
    } catch {
      return fallbackCoins;
    }
  },

  getMarketData: async (): Promise<MarketData> => {
    try {
      const data = await fetchWithCache(`${API_BASE}/global`);
      if (data?.data) {
        return {
          total_market_cap: data.data.total_market_cap?.usd || 0,
          total_volume: data.data.total_volume?.usd || 0,
          market_cap_percentage: data.data.market_cap_percentage || { btc: 58, eth: 14 },
          active_cryptocurrencies: data.data.active_cryptocurrencies || 0,
        };
      }
      return fallbackMarketData;
    } catch {
      return fallbackMarketData;
    }
  },

  getCoinHistory: async (coinId: string, days = 7): Promise<CryptoHistory> => {
    try {
      const data = await fetchWithCache(
        `${API_BASE}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`
      );
      return { prices: data?.prices || fallbackPrices };
    } catch {
      return { prices: fallbackPrices };
    }
  },

  clearCache: () => {
    cache.clear();
  },
};
