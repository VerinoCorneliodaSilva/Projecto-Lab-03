import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LangProvider } from './contexts/LangContext';
import { ToastProvider, useToast } from './components/Toast';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ForgotPasswordPage from './components/ForgotPasswordPage';
import AppLayout from './components/Layout';
import Dashboard from './components/Dashboard';
import WatchlistPage from './components/WatchlistPage';
import AdminPanel from './components/AdminPanel';
import Settings from './components/Settings';
import { notificationsDB } from './services/db';

function AppContent() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { addToast } = useToast();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [authPage, setAuthPage] = useState('login');

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setAuthPage('login');
    } else {
      // Set appropriate default page based on role
      if (currentPage === 'admin' && !isAdmin) {
        setCurrentPage('dashboard');
      }
    }
  }, [isAuthenticated, isAdmin, currentPage]);

  // Welcome notification for new sessions
  useEffect(() => {
    if (isAuthenticated && user) {
      const key = `welcome_${user.id}_${new Date().toDateString()}`;
      if (!sessionStorage.getItem(key)) {
        notificationsDB.create(user.id, {
          title: 'Bem-vindo ao Cryptonova! 👋',
          message: 'Explore o painel para acompanhar o mercado de criptomoedas.',
          type: 'info',
        });
        sessionStorage.setItem(key, '1');
      }
      // Price alerts simulation
      const alertsKey = `alerts_${user.id}_${new Date().toDateString()}`;
      if (!sessionStorage.getItem(alertsKey)) {
        notificationsDB.create(user.id, {
          title: 'Alerta de Preço 📈',
          message: 'Bitcoin ultrapassou os $100,000! Confira o dashboard.',
          type: 'warning',
        });
        notificationsDB.create(user.id, {
          title: 'Novo na Watchlist 🌟',
          message: 'Adicione moedas aos seus favoritos para acompanhar.',
          type: 'success',
        });
        sessionStorage.setItem(alertsKey, '1');
      }
    }
  }, [isAuthenticated, user]);

  const handleNavigate = (page: string) => {
    // Permission check
    if (page === 'admin' && !isAdmin) {
      addToast('error', 'Acesso Negado', 'Apenas administradores podem aceder a esta página.');
      return;
    }
    setCurrentPage(page);
  };

  const handleAuthNavigate = (page: string) => {
    setAuthPage(page);
  };

  // Not authenticated - show auth pages
  if (!isAuthenticated) {
    if (authPage === 'register') {
      return <RegisterPage onNavigate={handleAuthNavigate} />;
    }
    if (authPage === 'forgot') {
      return <ForgotPasswordPage onNavigate={handleAuthNavigate} />;
    }
    return <LoginPage onNavigate={handleAuthNavigate} />;
  }

  // Authenticated - show main app
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'watchlist':
        return <WatchlistPage />;
      case 'admin':
        return isAdmin ? <AdminPanel /> : <Dashboard />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppLayout currentPage={currentPage} onNavigate={handleNavigate}>
      {renderPage()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <AuthProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </AuthProvider>
      </LangProvider>
    </ThemeProvider>
  );
}
