/**
 * Motion environment flags. The inline head script sets `js`, `motion`, `paused` and the intro
 * classes on <html> before first paint (DESIGN_SYSTEM.md §5.2); components only read them.
 */
export const html = (): HTMLElement => document.documentElement;
export const hasMotion = (): boolean => typeof document !== 'undefined' && html().classList.contains('motion');
export const isPaused = (): boolean => typeof document !== 'undefined' && html().classList.contains('paused');
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const smooth = (k: number): number => k * k * (3 - 2 * k);

/** Writes a CSS custom property only when its value changed (prototype `setVar`). */
const cache = new WeakMap<HTMLElement, Map<string, string>>();
export function setVar(el: HTMLElement | null, name: string, value: string): void {
  if (!el) return;
  let m = cache.get(el);
  if (!m) { m = new Map(); cache.set(el, m); }
  if (m.get(name) === value) return;
  m.set(name, value);
  el.style.setProperty(name, value);
}
