/**
 * Single passive scroll driver (DESIGN_SYSTEM.md §5.5). Every scene reads its rectangle first,
 * then all scenes write, so a frame never interleaves layout reads with style writes. Scenes off
 * screen (IntersectionObserver, 25% margin) are skipped.
 */
export type SceneFn = (rect: DOMRect, vh: number, scrollY: number) => void;

interface Entry { el: Element; fn: SceneFn; on: boolean }

const list: Entry[] = [];
let queued = false;
let io: IntersectionObserver | null = null;
let bound = false;

function frame(): void {
  queued = false;
  const vh = window.innerHeight;
  const sy = window.scrollY;
  const rects = list.map((e) => (e.on ? e.el.getBoundingClientRect() : null));
  list.forEach((e, i) => { const r = rects[i]; if (r) e.fn(r, vh, sy); });
}

export function requestScenes(): void {
  if (typeof window === 'undefined' || queued) return;
  queued = true;
  requestAnimationFrame(frame);
}

function bind(): void {
  if (bound) return;
  bound = true;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      for (const en of entries) for (const e of list) if (e.el === en.target) e.on = en.isIntersecting;
      requestScenes();
    }, { rootMargin: '25% 0px' });
  }
  window.addEventListener('scroll', requestScenes, { passive: true });
  window.addEventListener('resize', requestScenes);
}

/** Registers a scene; returns the cleanup function. */
export function addScene(el: Element | null, fn: SceneFn): () => void {
  if (!el || typeof window === 'undefined') return () => undefined;
  bind();
  const entry: Entry = { el, fn, on: !io };
  list.push(entry);
  io?.observe(el);
  requestScenes();
  return () => {
    const i = list.indexOf(entry);
    if (i >= 0) list.splice(i, 1);
    if (!list.some((e) => e.el === el)) io?.unobserve(el);
  };
}
