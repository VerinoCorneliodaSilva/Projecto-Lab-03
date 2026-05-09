import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLang } from '../contexts/LangContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { cryptoService, type CryptoCoin } from '../services/cryptoService';
import { watchlistDB } from '../services/db';
import { exportToCSV, exportToPDF } from '../services/exportService';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  Search, Star, ArrowUpRight, ArrowDownRight, TrendingUp,
  Download, RefreshCw, DollarSign, BarChart3, Globe, Eye
} from 'lucide-react';
import { cn } from '../utils/cn';

function formatNumber(n: number): string {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function formatPrice(n: number): string {
  if (n >= 1) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

export default function Dashboard() {
  const { t } = useLang();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [coins, setCoins] = useState<CryptoCoin[]>([]);
  const [marketData, setMarketData] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'gainers' | 'losers' | 'favorites'>('all');
  const [loading, setLoading] = useState(true);
  const [selectedCoin, setSelectedCoin] = useState<CryptoCoin | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  const loadCoins = useCallback(async () => {
    setLoading(true);
    const [data, market] = await Promise.all([
      cryptoService.getCoins(),
      cryptoService.getMarketData(),
    ]);
    setCoins(data);
    setMarketData(market);
    setLoading(false);
  }, []);

  const refreshCoins = useCallback(async () => {
    setRefreshing(true);
    cryptoService.clearCache();
    const data = await cryptoService.getCoins();
    setCoins(data);
    setRefreshing(false);
  }, []);

  useEffect(() => { loadCoins(); }, [loadCoins]);

  // Load favorites
  useEffect(() => {
    if (!user) return;
    const favs = watchlistDB.getByUserId(user.id);
    setFavorites(new Set(favs.map(f => f.coinId)));
  }, [user]);

  // Load chart for selected coin
  useEffect(() => {
    if (!selectedCoin) return;
    setChartLoading(true);
    cryptoService.getCoinHistory(selectedCoin.id, 7).then(data => {
      setChartData(data.prices.map((p: [number, number]) => ({
        date: new Date(p[0]).toLocaleDateString(),
        price: p[1],
      })));
      setChartLoading(false);
    });
  }, [selectedCoin]);

  const toggleFavorite = useCallback((coin: CryptoCoin) => {
    if (!user) return;
    if (favorites.has(coin.id)) {
      watchlistDB.remove(user.id, coin.id);
      setFavorites(prev => { const n = new Set(prev); n.delete(coin.id); return n; });
    } else {
      watchlistDB.add(user.id, coin.id, coin.name, coin.symbol);
      setFavorites(prev => new Set([...prev, coin.id]));
    }
  }, [user, favorites]);

  const filteredCoins = useMemo(() => {
    let result = coins;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(s) || c.symbol.toLowerCase().includes(s));
    }
    if (filter === 'gainers') result = result.filter(c => (c.price_change_percentage_24h || 0) > 0).sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0));
    if (filter === 'losers') result = result.filter(c => (c.price_change_percentage_24h || 0) < 0).sort((a, b) => (a.price_change_percentage_24h || 0) - (b.price_change_percentage_24h || 0));
    if (filter === 'favorites') result = result.filter(c => favorites.has(c.id));
    return result;
  }, [coins, search, filter, favorites]);

  const handleExportCSV = () => exportToCSV(filteredCoins, 'cryptonova_data');
  const handleExportPDF = () => exportToPDF(filteredCoins);

  const handleSelectCoin = (coin: CryptoCoin) => {
    setSelectedCoin(coin);
  };

  return (
    <div className="space-y-6">
      {/* Market Overview */}
      {marketData && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Globe, label: t('totalMarketCap'), value: formatNumber(marketData.total_market_cap), color: 'text-indigo-500' },
            { icon: BarChart3, label: t('totalVolume'), value: formatNumber(marketData.total_volume), color: 'text-purple-500' },
            { icon: TrendingUp, label: t('btcDominance'), value: `${marketData.market_cap_percentage?.btc?.toFixed(1) || 0}%`, color: 'text-orange-500' },
            { icon: DollarSign, label: t('activeCryptos'), value: marketData.active_cryptocurrencies?.toLocaleString() || '0', color: 'text-green-500' },
          ].map((card, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 hover:shadow-lg transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className={cn('w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center', card.color)}>
                  <card.icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters & Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('search')}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'all', label: t('allCoins') },
            { key: 'gainers', label: t('topGainers') },
            { key: 'losers', label: t('topLosers') },
            { key: 'favorites', label: t('favorites') },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key as any)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap',
                filter === f.key
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={refreshCoins} className={cn('p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all', refreshing && 'animate-spin')}>
            <RefreshCw className="w-5 h-5 text-gray-500" />
          </button>
          <button onClick={handleExportCSV} className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-sm text-gray-600 dark:text-gray-300">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button onClick={handleExportPDF} className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-sm text-gray-600 dark:text-gray-300">
            <Download className="w-4 h-4" /> PDF
          </button>
        </div>
      </div>

      {/* Chart + Coin Detail */}
      {selectedCoin && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <img src={selectedCoin.image} alt={selectedCoin.name} className="w-10 h-10 rounded-full" />
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedCoin.name}</h3>
                <span className="text-sm text-gray-500 dark:text-gray-400">{selectedCoin.symbol.toUpperCase()}</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatPrice(selectedCoin.current_price)}</p>
              <div className={cn('flex items-center gap-1 justify-end', (selectedCoin.price_change_percentage_24h || 0) >= 0 ? 'text-green-500' : 'text-red-500')}>
                {(selectedCoin.price_change_percentage_24h || 0) >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span className="text-sm font-medium">{Math.abs(selectedCoin.price_change_percentage_24h || 0).toFixed(2)}%</span>
              </div>
            </div>
          </div>
          <div className="h-64">
            {chartLoading ? (
              <div className="h-full flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#f0f0f0'} />
                  <XAxis dataKey="date" stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} fontSize={12} />
                  <YAxis stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} fontSize={12} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#1f2937' : '#fff',
                      border: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`,
                      borderRadius: '12px',
                      color: theme === 'dark' ? '#fff' : '#000',
                    }}
                    formatter={(value: any) => [`$${Number(value).toLocaleString()}`, t('price')]}
                  />
                  <Area type="monotone" dataKey="price" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
            {[
              { label: t('marketCap'), value: formatNumber(selectedCoin.market_cap) },
              { label: t('volume'), value: formatNumber(selectedCoin.total_volume) },
              { label: t('supply'), value: selectedCoin.circulating_supply?.toLocaleString() || 'N/A' },
              { label: 'ATH', value: formatPrice(selectedCoin.ath) },
              { label: 'ATH %', value: `${selectedCoin.ath_change_percentage?.toFixed(1)}%` },
              { label: 'Rank', value: `#${selectedCoin.market_cap_rank}` },
            ].map((item, i) => (
              <div key={i}>
                <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Coin Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center">
            <div className="animate-spin w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full mb-4" />
            <p className="text-gray-500 dark:text-gray-400">{t('loading')}</p>
          </div>
        ) : filteredCoins.length === 0 ? (
          <div className="p-20 text-center">
            <Eye className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">{t('noResults')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-10"></th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('name')}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('price')}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('change24h')}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">{t('marketCap')}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">{t('volume')}</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell w-40">{t('sparkline')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCoins.map(coin => (
                  <tr
                    key={coin.id}
                    onClick={() => handleSelectCoin(coin)}
                    className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleFavorite(coin); }}
                        className="text-gray-400 hover:text-yellow-500 transition-colors"
                      >
                        <Star className={cn('w-4 h-4', favorites.has(coin.id) && 'fill-yellow-400 text-yellow-400')} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={coin.image} alt={coin.name} className="w-8 h-8 rounded-full" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm">{coin.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{coin.symbol.toUpperCase()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">{formatPrice(coin.current_price)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={cn(
                        'inline-flex items-center gap-1 text-sm font-medium',
                        (coin.price_change_percentage_24h || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      )}>
                        {(coin.price_change_percentage_24h || 0) >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {Math.abs(coin.price_change_percentage_24h || 0).toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600 dark:text-gray-300 hidden sm:table-cell">{formatNumber(coin.market_cap)}</td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600 dark:text-gray-300 hidden md:table-cell">{formatNumber(coin.total_volume)}</td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {coin.sparkline_in_7d?.price && (
                        <div className="h-10 w-32 ml-auto">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={coin.sparkline_in_7d.price.map((p, i) => ({ i, p }))}>
                              <Line
                                type="monotone"
                                dataKey="p"
                                stroke={(coin.price_change_percentage_24h || 0) >= 0 ? '#10b981' : '#ef4444'}
                                strokeWidth={1.5}
                                dot={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
