'use client';
/**
 * Toast notifications (DESIGN_SYSTEM.md §6.11): polite live region, at most three stacked,
 * auto-dismiss after 4,600 ms, exit animation 260 ms (instant under reduced motion).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { IconClose, IconInfo, IconOk, IconWarn } from '@/components/primitives/icons';
import { prefersReducedMotion } from '@/components/motion/env';

export type ToastTone = 'info' | 'ok' | 'warn' | 'bad';
interface ToastItem { id: number; title: string; message: string; tone: ToastTone; out: boolean }
type ToastFn = (title: string, message?: string, tone?: ToastTone) => void;

const ToastContext = createContext<ToastFn>(() => undefined);
export const useToast = (): ToastFn => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }): ReactNode {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => { timers.current.delete(t); fn(); }, ms);
    timers.current.add(t);
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, out: true } : x)));
    later(() => setItems((xs) => xs.filter((x) => x.id !== id)), prefersReducedMotion() ? 0 : 260);
  }, [later]);

  const toast = useCallback<ToastFn>((title, message = '', tone = 'info') => {
    const id = ++seq.current;
    setItems((xs) => [...xs, { id, title, message, tone, out: false }].slice(-3));
    later(() => dismiss(id), 4600);
  }, [dismiss, later]);

  useEffect(() => {
    const set = timers.current;
    return () => set.forEach((t) => clearTimeout(t));
  }, []);

  const value = useMemo(() => toast, [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" id="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast${t.tone !== 'info' ? ` toast--${t.tone}` : ''}${t.out ? ' is-out' : ''}`}>
            {t.tone === 'ok' ? <IconOk /> : t.tone === 'warn' || t.tone === 'bad' ? <IconWarn /> : <IconInfo />}
            <div><b>{t.title}</b><span>{t.message}</span></div>
            <button type="button" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}><IconClose size={12} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
