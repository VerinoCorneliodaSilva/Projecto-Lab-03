// Relational Database Simulation with 3+ tables using localStorage
// Tables: users, watchlists, transactions, notifications

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  createdAt: string;
  isActive: boolean;
}

export interface WatchlistEntry {
  id: string;
  userId: string;
  coinId: string;
  coinName: string;
  coinSymbol: string;
  addedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  coinId: string;
  coinName: string;
  type: 'buy' | 'sell';
  amount: number;
  price: number;
  total: number;
  date: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: string;
}

export interface Database {
  users: User[];
  watchlists: WatchlistEntry[];
  transactions: Transaction[];
  notifications: Notification[];
}

const DB_KEY = 'cryptonova_db';

function getDB(): Database {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    return JSON.parse(raw);
  }
  const initial: Database = {
    users: [
      {
        id: 'admin-001',
        name: 'Admin Cryptonova',
        email: 'admin@cryptonova.com',
        password: 'admin123',
        role: 'admin',
        createdAt: new Date().toISOString(),
        isActive: true,
      },
    ],
    watchlists: [],
    transactions: [],
    notifications: [],
  };
  localStorage.setItem(DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveDB(db: Database): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// Users CRUD
export const usersDB = {
  getAll: (): User[] => getDB().users,
  getById: (id: string): User | undefined => getDB().users.find(u => u.id === id),
  getByEmail: (email: string): User | undefined => getDB().users.find(u => u.email.toLowerCase() === email.toLowerCase()),
  create: (data: Omit<User, 'id' | 'createdAt'>): User => {
    const db = getDB();
    const user: User = { ...data, id: generateId(), createdAt: new Date().toISOString() };
    db.users.push(user);
    saveDB(db);
    return user;
  },
  update: (id: string, data: Partial<User>): User | null => {
    const db = getDB();
    const idx = db.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    db.users[idx] = { ...db.users[idx], ...data };
    saveDB(db);
    return db.users[idx];
  },
  delete: (id: string): boolean => {
    const db = getDB();
    const idx = db.users.findIndex(u => u.id === id);
    if (idx === -1) return false;
    db.users.splice(idx, 1);
    // Clean related data
    db.watchlists = db.watchlists.filter(w => w.userId !== id);
    db.transactions = db.transactions.filter(t => t.userId !== id);
    db.notifications = db.notifications.filter(n => n.userId !== id);
    saveDB(db);
    return true;
  },
  count: (): number => getDB().users.length,
  countActive: (): number => getDB().users.filter(u => u.isActive).length,
  countToday: (): number => {
    const today = new Date().toDateString();
    return getDB().users.filter(u => new Date(u.createdAt).toDateString() === today).length;
  },
};

// Watchlist CRUD
export const watchlistDB = {
  getByUserId: (userId: string): WatchlistEntry[] => getDB().watchlists.filter(w => w.userId === userId),
  add: (userId: string, coinId: string, coinName: string, coinSymbol: string): WatchlistEntry | null => {
    const db = getDB();
    const exists = db.watchlists.find(w => w.userId === userId && w.coinId === coinId);
    if (exists) return null;
    const entry: WatchlistEntry = {
      id: generateId(),
      userId,
      coinId,
      coinName,
      coinSymbol,
      addedAt: new Date().toISOString(),
    };
    db.watchlists.push(entry);
    saveDB(db);
    return entry;
  },
  remove: (userId: string, coinId: string): boolean => {
    const db = getDB();
    const idx = db.watchlists.findIndex(w => w.userId === userId && w.coinId === coinId);
    if (idx === -1) return false;
    db.watchlists.splice(idx, 1);
    saveDB(db);
    return true;
  },
  isFavorite: (userId: string, coinId: string): boolean => {
    return getDB().watchlists.some(w => w.userId === userId && w.coinId === coinId);
  },
};

// Transactions CRUD
export const transactionsDB = {
  getByUserId: (userId: string): Transaction[] => getDB().transactions.filter(t => t.userId === userId),
  create: (userId: string, data: Omit<Transaction, 'id' | 'userId'>): Transaction => {
    const db = getDB();
    const transaction: Transaction = { ...data, id: generateId(), userId };
    db.transactions.push(transaction);
    saveDB(db);
    return transaction;
  },
  delete: (id: string): boolean => {
    const db = getDB();
    const idx = db.transactions.findIndex(t => t.id === id);
    if (idx === -1) return false;
    db.transactions.splice(idx, 1);
    saveDB(db);
    return true;
  },
  count: (): number => getDB().transactions.length,
};

// Notifications CRUD
export const notificationsDB = {
  getByUserId: (userId: string): Notification[] => getDB().notifications.filter(n => n.userId === userId),
  create: (userId: string, data: Omit<Notification, 'id' | 'userId' | 'read' | 'createdAt'>): Notification => {
    const db = getDB();
    const notification: Notification = {
      ...data,
      id: generateId(),
      userId,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.push(notification);
    saveDB(db);
    return notification;
  },
  markAsRead: (id: string): boolean => {
    const db = getDB();
    const idx = db.notifications.findIndex(n => n.id === id);
    if (idx === -1) return false;
    db.notifications[idx].read = true;
    saveDB(db);
    return true;
  },
  markAllAsRead: (userId: string): void => {
    const db = getDB();
    db.notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    saveDB(db);
  },
  delete: (id: string): boolean => {
    const db = getDB();
    const idx = db.notifications.findIndex(n => n.id === id);
    if (idx === -1) return false;
    db.notifications.splice(idx, 1);
    saveDB(db);
    return true;
  },
  clearAll: (userId: string): void => {
    const db = getDB();
    db.notifications = db.notifications.filter(n => n.userId !== userId);
    saveDB(db);
  },
  unreadCount: (userId: string): number => {
    return getDB().notifications.filter(n => n.userId === userId && !n.read).length;
  },
};
