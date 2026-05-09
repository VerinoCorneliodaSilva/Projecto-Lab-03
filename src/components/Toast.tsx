import { useState, useCallback, type ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { cn } from '../utils/cn';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

interface ToastContextType {
  addToast: (type: ToastType, title: string, message: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);
let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, title: string, message: string) => {
    const id = `toast-${++toastId}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={cn(
              'flex items-start gap-3 p-4 rounded-xl shadow-2xl border backdrop-blur-sm animate-slideIn',
              toast.type === 'success' && 'bg-green-50/95 dark:bg-green-950/90 border-green-200 dark:border-green-800',
              toast.type === 'error' && 'bg-red-50/95 dark:bg-red-950/90 border-red-200 dark:border-red-800',
              toast.type === 'warning' && 'bg-yellow-50/95 dark:bg-yellow-950/90 border-yellow-200 dark:border-yellow-800',
              toast.type === 'info' && 'bg-blue-50/95 dark:bg-blue-950/90 border-blue-200 dark:border-blue-800'
            )}
          >
            <div className="flex-shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-500" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-blue-500" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn(
                'text-sm font-semibold',
                toast.type === 'success' && 'text-green-800 dark:text-green-200',
                toast.type === 'error' && 'text-red-800 dark:text-red-200',
                toast.type === 'warning' && 'text-yellow-800 dark:text-yellow-200',
                toast.type === 'info' && 'text-blue-800 dark:text-blue-200'
              )}>{toast.title}</p>
              <p className={cn(
                'text-sm mt-0.5',
                toast.type === 'success' && 'text-green-700 dark:text-green-300',
                toast.type === 'error' && 'text-red-700 dark:text-red-300',
                toast.type === 'warning' && 'text-yellow-700 dark:text-yellow-300',
                toast.type === 'info' && 'text-blue-700 dark:text-blue-300'
              )}>{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
