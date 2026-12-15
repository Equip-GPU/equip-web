'use client';
/**
 * Motion hooks shared by landing islands. Every hook cleans up its observers, listeners and
 * animation frames on unmount.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { clamp, hasMotion, prefersReducedMotion } from './env';

/** Toggles `.is-live` while the element is on screen, so decorative loops never run unseen. */
export function useLive(ref: RefObject<HTMLElement | SVGElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('is-live'); return; }
    const io = new IntersectionObserver((es) => {
      const last = es[es.length - 1];
      if (last) el.classList.toggle('is-live', last.isIntersecting);
    }, { rootMargin: '40px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

/** True once the element is within 800px of the viewport (prototype `lazy()`). */
export function useNearViewport(ref: RefObject<Element | null>, margin = '800px 0px'): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); setNear(true); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near, margin]);
  return near;
}

/**
 * Animated numeric readout (480 ms cubic ease-out, skipped under reduced motion).
 * `target` is a presentation number; formatting happens in `format`.
 */
export function useTween(target: number | null, enabled: boolean, restartKey = 0, countUpOnMount = false): number | null {
  const [value, setValue] = useState<number | null>(countUpOnMount ? 0 : target);
  const from = useRef<number | null>(countUpOnMount ? 0 : target);
  const key = useRef(restartKey);
  useEffect(() => {
    // A changed restart key replays the count-up from zero (entrance animation).
    const start = key.current !== restartKey ? 0 : from.current;
    key.current = restartKey;
    from.current = target;
    if (!enabled || target === null || start === null || start === target || prefersReducedMotion() || !hasMotion()) {
      // Snap without animating; deferred to a frame so the effect does not set state synchronously.
      const raf = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(raf);
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number): void => {
      let k = clamp((t - t0) / 480, 0, 1);
      k = 1 - Math.pow(1 - k, 3);
      setValue(start + (target - start) * k);
      if (k < 1) raf = requestAnimationFrame(step);
      else setValue(target);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, enabled, restartKey]);
  return value;
}

/** Debounced polite announcement for calculator results (700 ms, DESIGN_SYSTEM.md §10). */
export function useAnnouncement(text: string, delay = 700): string {
  const [out, setOut] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setOut(text), delay);
    return () => clearTimeout(t);
  }, [text, delay]);
  return out;
}
