import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { User } from '../services/db';
import { usersDB } from '../services/db';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => { success: boolean; message: string };
  register: (name: string, email: string, password: string) => { success: boolean; message: string };
  logout: () => void;
  forgotPassword: (email: string) => { success: boolean; message: string };
  resetPassword: (email: string, newPassword: string) => { success: boolean; message: string };
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const savedSession = sessionStorage.getItem('cryptonova_session');
    if (savedSession) {
      try {
        const sessionData = JSON.parse(savedSession);
        const foundUser = usersDB.getById(sessionData.userId);
        if (foundUser) {
          setUser(foundUser);
        }
      } catch {
        sessionStorage.removeItem('cryptonova_session');
      }
    }
  }, []);

  const login = useCallback((email: string, password: string) => {
    const foundUser = usersDB.getByEmail(email);
    if (!foundUser) {
      return { success: false, message: 'invalidCredentials' };
    }
    if (foundUser.password !== password) {
      return { success: false, message: 'invalidCredentials' };
    }
    if (!foundUser.isActive) {
      return { success: false, message: 'error' };
    }
    setUser(foundUser);
    sessionStorage.setItem('cryptonova_session', JSON.stringify({ userId: foundUser.id }));
    return { success: true, message: 'loginSuccess' };
  }, []);

  const register = useCallback((name: string, email: string, password: string) => {
    const existing = usersDB.getByEmail(email);
    if (existing) {
      return { success: false, message: 'emailExists' };
    }
    const newUser = usersDB.create({
      name,
      email,
      password,
      role: 'user',
      isActive: true,
    });
    setUser(newUser);
    sessionStorage.setItem('cryptonova_session', JSON.stringify({ userId: newUser.id }));
    return { success: true, message: 'registerSuccess' };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    sessionStorage.removeItem('cryptonova_session');
  }, []);

  const forgotPassword = useCallback((_email: string) => {
    // Simulated: in real app, send email
    return { success: true, message: 'passwordReset' };
  }, []);

  const resetPassword = useCallback((email: string, newPassword: string) => {
    const foundUser = usersDB.getByEmail(email);
    if (!foundUser) {
      return { success: false, message: 'invalidCredentials' };
    }
    usersDB.update(foundUser.id, { password: newPassword });
    return { success: true, message: 'passwordReset' };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
