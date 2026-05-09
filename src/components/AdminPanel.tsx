import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { useLang } from '../contexts/LangContext';
import { useToast } from '../components/Toast';
import { useAuth } from '../contexts/AuthContext';
import { usersDB, transactionsDB, type User } from '../services/db';
import { Users, UserPlus, Edit2, Trash2, X, TrendingUp, Activity, Calendar } from 'lucide-react';
import { cn } from '../utils/cn';

export default function AdminPanel() {
  const { t } = useLang();
  const { addToast } = useToast();
  const { user } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ total: 0, active: 0, today: 0, transactions: 0 });

  const loadUsers = useCallback(() => {
    setUsers(usersDB.getAll());
    setStats({
      total: usersDB.count(),
      active: usersDB.countActive(),
      today: usersDB.countToday(),
      transactions: transactionsDB.count(),
    });
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleCreateUser = (e: FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const role = formData.get('role') as 'admin' | 'user';

    if (!name || !email || !password) {
      addToast('error', t('error'), 'Preencha todos os campos');
      return;
    }

    const existing = usersDB.getByEmail(email);
    if (existing && !editingUser) {
      addToast('error', t('error'), t('emailExists'));
      return;
    }

    if (editingUser) {
      usersDB.update(editingUser.id, { name, email, role });
      addToast('success', t('success'), t('editUser'));
    } else {
      usersDB.create({ name, email, password, role, isActive: true });
      addToast('success', t('success'), t('createUser'));
    }

    setShowCreateModal(false);
    setEditingUser(null);
    loadUsers();
  };

  const handleDelete = (userId: string) => {
    if (userId === user?.id) {
      addToast('error', t('error'), 'Não pode eliminar a sua conta');
      return;
    }
    if (!confirm(t('confirmDelete'))) return;
    usersDB.delete(userId);
    addToast('success', t('success'), t('delete'));
    loadUsers();
  };

  const handleToggleActive = (u: User) => {
    usersDB.update(u.id, { isActive: !u.isActive });
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('admin')}</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, label: t('totalUsers'), value: stats.total, color: 'bg-indigo-500' },
          { icon: Activity, label: t('activeUsers'), value: stats.active, color: 'bg-green-500' },
          { icon: Calendar, label: t('registeredToday'), value: stats.today, color: 'bg-purple-500' },
          { icon: TrendingUp, label: t('transactions'), value: stats.transactions, color: 'bg-orange-500' },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Users Management */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('manageUsers')}</h2>
          <button
            onClick={() => { setEditingUser(null); setShowCreateModal(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" /> {t('createUser')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('name')}</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">{t('email')}</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('role')}</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase hidden md:table-cell">{t('date')}</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold', u.role === 'admin' ? 'bg-red-500' : 'bg-indigo-500')}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white text-sm">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={cn(
                      'px-2.5 py-1 rounded-full text-xs font-medium',
                      u.role === 'admin' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400'
                    )}>
                      {u.role === 'admin' ? t('adminUser') : t('commonUser')}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => handleToggleActive(u)} className={cn(
                        'px-2 py-1 rounded text-xs font-medium transition-colors',
                        u.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'
                      )}>
                        {u.isActive ? '✓' : '✗'}
                      </button>
                      <button onClick={() => { setEditingUser(u); setShowCreateModal(true); }} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-500 dark:text-gray-400">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(u.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-gray-500 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingUser ? t('editUser') : t('createUser')}
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('name')}</label>
                <input name="name" defaultValue={editingUser?.name} required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('email')}</label>
                <input name="email" type="email" defaultValue={editingUser?.email} required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
              </div>
              {!editingUser && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('password')}</label>
                  <input name="password" type="password" required className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('role')}</label>
                <select name="role" defaultValue={editingUser?.role || 'user'} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  <option value="user">{t('commonUser')}</option>
                  <option value="admin">{t('adminUser')}</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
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
