import { useState, useEffect, useCallback } from 'react';
import { useLang } from '../contexts/LangContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/Toast';
import { cryptoService, type CryptoCoin } from '../services/cryptoService';
import { watchlistDB, transactionsDB, type Transaction } from '../services/db';
import { exportTransactionsCSV } from '../services/exportService';
import {
  Star, ArrowUpRight, ArrowDownRight, Trash2, Plus,
  TrendingUp, TrendingDown, Wallet, Download, X
} from 'lucide-react';
import { cn } from '../utils/cn';

function formatNumber(n: number): string {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function WatchlistPage() {
  const { t } = useLang();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [coins, setCoins] = useState<CryptoCoin[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [data] = await Promise.all([
      cryptoService.getCoins(),
    ]);
    setCoins(data);
    if (user) {
      const favs = watchlistDB.getByUserId(user.id);
      setFavoriteIds(favs.map(f => f.coinId));
      const txs = transactionsDB.getByUserId(user.id);
      setTransactions(txs);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const favCoins = coins.filter(c => favoriteIds.includes(c.id));
  const totalValue = favCoins.reduce((sum, c) => sum + c.current_price, 0);
  const gainers = favCoins.filter(c => (c.price_change_percentage_24h || 0) > 0).length;
  const losers = favCoins.filter(c => (c.price_change_percentage_24h || 0) < 0).length;

  const toggleFavorite = (coin: CryptoCoin) => {
    if (!user) return;
    if (favoriteIds.includes(coin.id)) {
      watchlistDB.remove(user.id, coin.id);
      setFavoriteIds(prev => prev.filter(id => id !== coin.id));
      addToast('info', t('watchlist'), `${coin.name} ${t('removeFromWatchlist').toLowerCase()}`);
    } else {
      watchlistDB.add(user.id, coin.id, coin.name, coin.symbol);
      setFavoriteIds(prev => [...prev, coin.id]);
      addToast('success', t('watchlist'), `${coin.name} ${t('addToWatchlist').toLowerCase()}`);
    }
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const coinId = formData.get('coin') as string;
    const type = formData.get('type') as 'buy' | 'sell';
    const amount = parseFloat(formData.get('amount') as string);
    const price = parseFloat(formData.get('price') as string);

    const coin = coins.find(c => c.id === coinId);
    if (!coin) return;

    transactionsDB.create(user.id, {
      coinId,
      coinName: coin.name,
      type,
      amount,
      price,
      total: amount * price,
      date: new Date().toISOString(),
    });

    setShowAddModal(false);
    loadData();
    addToast('success', t('success'), t('addTransaction'));
  };

  const handleDeleteTransaction = (id: string) => {
    transactionsDB.delete(id);
    loadData();
  };

  const handleExportTransactions = () => {
    exportTransactionsCSV(transactions);
    addToast('success', t('success'), 'CSV exported');
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Star, label: t('favorites'), value: favCoins.length, color: 'text-yellow-500' },
          { icon: TrendingUp, label: t('topGainers'), value: gainers, color: 'text-green-500' },
          { icon: TrendingDown, label: t('topLosers'), value: losers, color: 'text-red-500' },
          { icon: Wallet, label: t('totalValue'), value: formatNumber(totalValue), color: 'text-indigo-500' },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700">
            <div className={`w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center mb-3 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Favorites List */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('favorites')}</h2>
        </div>
        {loading ? (
          <div className="p-12 flex justify-center">
            <div className="animate-spin w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : favCoins.length === 0 ? (
          <div className="p-12 text-center">
            <Star className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">{t('noResults')}</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">{t('search')} → ★</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
            {favCoins.map(coin => (
              <div key={coin.id} className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                <div className="flex items-center gap-4">
                  <img src={coin.image} alt={coin.name} className="w-10 h-10 rounded-full" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{coin.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{coin.symbol.toUpperCase()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {coin.current_price < 1 ? `$${coin.current_price.toFixed(4)}` : `$${coin.current_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </p>
                  <div className={cn('flex items-center gap-1 justify-end text-sm', (coin.price_change_percentage_24h || 0) >= 0 ? 'text-green-500' : 'text-red-500')}>
                    {(coin.price_change_percentage_24h || 0) >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    {Math.abs(coin.price_change_percentage_24h || 0).toFixed(2)}%
                  </div>
                </div>
                <button
                  onClick={() => toggleFavorite(coin)}
                  className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors ml-4"
                >
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('transactions')}</h2>
          <div className="flex gap-2">
            <button
              onClick={handleExportTransactions}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Download className="w-4 h-4" /> CSV
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-4 h-4" /> {t('addTransaction')}
            </button>
          </div>
        </div>
        {transactions.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">{t('noTransactions')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('date')}</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('name')}</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('type')}</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('amount')}</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">{t('buyPrice')}</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase hidden md:table-cell">{t('totalValue')}</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</td>
                    <td className="px-5 py-3 text-sm font-medium text-gray-900 dark:text-white">{tx.coinName}</td>
                    <td className="px-5 py-3">
                      <span className={cn(
                        'px-2.5 py-1 rounded-full text-xs font-medium',
                        tx.type === 'buy' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                      )}>
                        {tx.type === 'buy' ? t('buy') : t('sell')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-right text-gray-900 dark:text-white">{tx.amount}</td>
                    <td className="px-5 py-3 text-sm text-right text-gray-500 dark:text-gray-400 hidden sm:table-cell">${tx.price.toFixed(2)}</td>
                    <td className="px-5 py-3 text-sm text-right font-semibold text-gray-900 dark:text-white hidden md:table-cell">${tx.total.toFixed(2)}</td>
                    <td className="px-5 py-3 text-center">
                      <button onClick={() => handleDeleteTransaction(tx.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('addTransaction')}</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleAddTransaction} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('name')}</label>
                <select name="coin" required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  {coins.map(c => <option key={c.id} value={c.id}>{c.name} ({c.symbol.toUpperCase()})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('type')}</label>
                <select name="type" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  <option value="buy">{t('buy')}</option>
                  <option value="sell">{t('sell')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('amount')}</label>
                <input name="amount" type="number" step="any" required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('buyPrice')}</label>
                <input name="price" type="number" step="any" required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  {t('cancel')}
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors">
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
