'use client';
/** Unmounts the intro loader after the shared-element handoff (or immediately if it never ran). */
import { useSyncExternalStore, type ReactNode } from 'react';

declare global {
  interface Window { __intro?: { state: number } }
}

const done = (): boolean => !document.documentElement.classList.contains('intro') || (window.__intro?.state ?? 2) > 1;
const subscribe = (l: () => void): (() => void) => {
  window.addEventListener('equip:intro-end', l);
  return () => window.removeEventListener('equip:intro-end', l);
};

export function IntroGate({ children }: { children: ReactNode }): ReactNode {
  const gone = useSyncExternalStore(subscribe, done, () => false);
  return gone ? null : children;
}
