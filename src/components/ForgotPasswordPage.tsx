import { useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useToast } from '../components/Toast';
import { useTheme } from '../contexts/ThemeContext';
import { Mail, ArrowLeft, Globe, Sun, Moon, TrendingUp } from 'lucide-react';
import { cn } from '../utils/cn';
import type { Language } from '../i18n/translations';

export default function ForgotPasswordPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { forgotPassword } = useAuth();
  const { lang, setLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const languages: { code: Language; label: string; flag: string }[] = [
    { code: 'pt', label: 'PT', flag: '🇵🇹' },
    { code: 'en', label: 'EN', flag: '🇬🇧' },
    { code: 'fr', label: 'FR', flag: '🇫🇷' },
    { code: 'es', label: 'ES', flag: '🇪🇸' },
  ];

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!email.trim()) newErrors.email = t('emailRequired');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = t('invalidCredentials');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    forgotPassword(email);
    setLoading(false);
    addToast('success', t('success'), t('passwordReset'));
    setTimeout(() => onNavigate('login'), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 dark:from-gray-950 dark:via-indigo-950 dark:to-slate-900 p-4 sm:p-6 transition-colors duration-500">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            <span className="text-2xl font-bold text-gray-900 dark:text-white">Cryptonova</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative group">
              <button className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm">
                <Globe className="w-4 h-4" /><span>{lang.toUpperCase()}</span>
              </button>
              <div className="absolute right-0 top-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {languages.map(l => (
                  <button key={l.code} onClick={() => setLang(l.code)}
                    className={cn('flex items-center gap-2 px-4 py-2.5 w-full text-sm hover:bg-indigo-50 dark:hover:bg-indigo-900/30', lang === l.code && 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400')}>
                    <span>{l.flag}</span><span>{l.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={toggleTheme} className="p-2 rounded-lg bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="mb-8">
          <button onClick={() => onNavigate('login')} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" /> {t('backToLogin')}
          </button>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{t('resetPassword')}</h2>
          <p className="text-gray-500 dark:text-gray-400">{t('email')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t('email')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(prev => ({ ...prev, email: '' })); }}
                className={cn(
                  'w-full pl-11 pr-4 py-3 rounded-xl border bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/50',
                  errors.email ? 'border-red-300 dark:border-red-600' : 'border-gray-200 dark:border-gray-700'
                )}
                placeholder="email@exemplo.com"
              />
            </div>
            {errors.email && <p className="mt-1.5 text-sm text-red-500">{errors.email}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all hover:shadow-xl active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? t('loading') : t('resetPassword')}
          </button>
        </form>
      </div>
    </div>
  );
}
