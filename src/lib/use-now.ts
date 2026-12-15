'use client';
/**
 * Current time as an external store, refreshed every second while subscribed (and paused while
 * the tab is hidden). Keeps render functions pure: views read time through this hook instead of
 * calling Date.now() during render. The server snapshot is 0 (wallet views are client-only).
 */
import { useSyncExternalStore } from 'react';

let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(l: () => void): () => void {
  listeners.add(l);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      if (document.hidden) return;
      now = Date.now();
      listeners.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) { clearInterval(timer); timer = null; }
  };
}

const getSnapshot = (): number => (now === 0 ? (now = Date.now()) : now);
const getServerSnapshot = (): number => 0;

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Reads the clock outside render (event handlers). */
export const readNow = (): number => Date.now();
