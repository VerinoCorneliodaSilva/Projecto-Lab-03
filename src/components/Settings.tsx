import { useLang } from '../contexts/LangContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/Toast';
import { Moon, Sun, User, Mail, Shield, LogOut, Download } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { exportToCSV, exportToPDF } from '../services/exportService';
import { cryptoService } from '../services/cryptoService';

export default function Settings() {
  const { lang, setLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { addToast } = useToast();

  const languages: { code: Language; label: string; flag: string }[] = [
    { code: 'pt', label: 'Português', flag: '🇵🇹' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
  ];

  const handleExportAll = async () => {
    const coins = await cryptoService.getCoins();
    exportToCSV(coins, 'cryptonova_all_coins');
    addToast('success', t('success'), 'CSV exported');
  };

  const handleExportPDF = async () => {
    const coins = await cryptoService.getCoins();
    exportToPDF(coins, 'cryptonova_report');
    addToast('success', t('success'), 'PDF opened for printing');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('settings')}</h1>

      {/* Profile */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{t('name')}</h2>
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{user?.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
            <span className={user?.role === 'admin' ? 'inline-flex mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'inline-flex mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400'}>
              {user?.role === 'admin' ? t('adminUser') : t('commonUser')}
            </span>
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
            <Mail className="w-4 h-4 text-gray-400" />
            <span>{user?.email}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
            <User className="w-4 h-4 text-gray-400" />
            <span>{user?.name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
            <Shield className="w-4 h-4 text-gray-400" />
            <span>{user?.role === 'admin' ? t('adminUser') : t('commonUser')}</span>
          </div>
        </div>
      </div>

      {/* Theme */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{t('theme')}</h2>
        <div className="flex gap-3">
          <button
            onClick={() => theme === 'dark' && toggleTheme()}
            className={cn(
              'flex-1 flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all',
              theme === 'light'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            )}
          >
            <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <Sun className="w-6 h-6 text-amber-500" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">{t('light')}</span>
          </button>
          <button
            onClick={() => theme === 'light' && toggleTheme()}
            className={cn(
              'flex-1 flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all',
              theme === 'dark'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            )}
          >
            <div className="w-12 h-12 rounded-xl bg-gray-900 dark:bg-gray-100 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <Moon className="w-6 h-6 text-indigo-400 dark:text-indigo-600" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">{t('dark')}</span>
          </button>
        </div>
      </div>

      {/* Language */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{t('language')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {languages.map(l => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={cn(
                'flex items-center gap-3 p-4 rounded-xl border-2 transition-all',
                lang === l.code
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              )}
            >
              <span className="text-2xl">{l.flag}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{l.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Export */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{t('exportCSV')} / {t('exportPDF')}</h2>
        <div className="flex gap-3">
          <button onClick={handleExportAll} className="flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button onClick={handleExportPDF} className="flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 text-white font-medium hover:bg-purple-700 transition-colors">
            <Download className="w-4 h-4" /> PDF
          </button>
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={() => { logout(); addToast('success', t('success'), t('logoutSuccess')); }}
        className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl border-2 border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
      >
        <LogOut className="w-5 h-5" /> {t('logout')}
      </button>
    </div>
  );
}

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(' ');
}
