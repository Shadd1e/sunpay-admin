'use client';
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';
interface Toast { id: number; message: string; type: ToastType; }

const ToastContext = createContext<{ toast: (msg: string, type?: ToastType) => void }>({ toast: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  let idRef = 0;

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++idRef;
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  }, []);

  const colors: Record<ToastType, string> = {
    success: 'bg-white border-l-4 border-[#27AE60]',
    error:   'bg-white border-l-4 border-[#E74C3C]',
    info:    'bg-white border-l-4 border-blue-500',
  };
  const iconColors: Record<ToastType, string> = {
    success: 'text-[#27AE60]', error: 'text-[#E74C3C]', info: 'text-blue-500',
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`${colors[t.type]} shadow-lg rounded-lg px-4 py-3 flex items-center gap-3 min-w-[280px] max-w-[360px] animate-in slide-in-from-right`}>
            <span className={`text-sm font-semibold flex-1 ${iconColors[t.type]}`}>{t.message}</span>
            <button onClick={() => setToasts(p => p.filter(x => x.id !== t.id))} className="text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
