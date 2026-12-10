import { createContext, useCallback, useContext, useState } from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const ToastContext = createContext(null);

function SuccessTickIcon({ className }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.5 10.3L8.8 12.6L13.6 7.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ title, description = '', variant = 'info', duration = 4500 }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, description, variant, duration, open: true }]);
  }, []);

  const toast = {
    success: (title, description) => addToast({ title, description, variant: 'success' }),
    error: (title, description) => addToast({ title, description, variant: 'error' }),
    info: (title, description) => addToast({ title, description, variant: 'info' }),
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {toasts.map((item) => {
          const Icon =
            item.variant === 'success'
              ? SuccessTickIcon
              : item.variant === 'error'
                ? AlertCircle
                : Info;
          return (
            <ToastPrimitive.Root
              key={item.id}
              duration={item.duration}
              open={item.open}
              onOpenChange={(open) => {
                if (!open) removeToast(item.id);
              }}
              className={cn(
                'flex items-start gap-3 rounded-xl border bg-surface-elevated p-4 text-ink shadow-elevated transition-[transform,opacity] duration-200 ease-out-expo',
                item.variant === 'success' && 'border-primary-600/50 dark:border-primary-400/50',
                item.variant === 'error' && 'border-rose-400 dark:border-rose-700',
                item.variant === 'info' && 'border-line'
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  'mt-0.5 h-5 w-5 shrink-0',
                  item.variant === 'success' && 'text-pine-600 dark:text-primary-400',
                  item.variant === 'error' && 'text-rose-700 dark:text-rose-400',
                  item.variant === 'info' && 'text-primary-700 dark:text-primary-400'
                )}
              />
              <div className="flex-1 text-sm">
                <ToastPrimitive.Title className="font-semibold">{item.title}</ToastPrimitive.Title>
                {item.description ? (
                  <ToastPrimitive.Description className="mt-1 text-ink-muted">
                    {item.description}
                  </ToastPrimitive.Description>
                ) : null}
              </div>
              <ToastPrimitive.Close
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          );
        })}
        <ToastPrimitive.Viewport className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 ml-auto flex max-w-sm flex-col gap-2 outline-none sm:left-auto sm:right-4 lg:bottom-4" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.toast;
}
