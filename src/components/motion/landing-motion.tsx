'use client';
/**
 * Landing scroll choreography (port of the prototype `initScenes`). Registers scenes on the
 * server-rendered section markup through the single scroll driver. Every scene writes CSS custom
 * properties only; without script or with reduced motion, CSS falls back to the settled state.
 */
import { useEffect } from 'react';
import { addScene } from './scenes';
import { clamp, hasMotion, setVar, smooth } from './env';

export function LandingMotion(): null {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const live = (el: Element | null): void => {
      if (!el) return;
      const io = new IntersectionObserver((es) => {
        const last = es[es.length - 1];
        if (last) el.classList.toggle('is-live', last.isIntersecting);
      }, { rootMargin: '40px' });
      io.observe(el);
      cleanups.push(() => io.disconnect());
    };
    if ('IntersectionObserver' in window) { live(document.querySelector('.bp--a')); live(document.getElementById('flow')); }
    if (!hasMotion()) return () => cleanups.forEach((c) => c());

    // Fins at the two tone changes.
    document.querySelectorAll<HTMLElement>('[data-fins]').forEach((f) => {
      cleanups.push(addScene(f.parentElement, (r, vh) => setVar(f, '--p', clamp((vh - r.top) / (vh * 0.62), 0, 1).toFixed(3))));
    });
    // Generic entering scenes: --p runs 0 to 1 while the element rises through the lower viewport.
    document.querySelectorAll<HTMLElement>('[data-sc]').forEach((el) => {
      cleanups.push(addScene(el, (r, vh) => setVar(el, '--p', clamp((vh * 1.04 - r.top) / (vh * 0.56), 0, 1).toFixed(3))));
    });
    // Pinned scenes (Private AI, use cases): --p runs 0 to 1 over the length of the pin.
    document.querySelectorAll<HTMLElement>('.priv__pin, .work__pin').forEach((pin) => {
      cleanups.push(addScene(pin, (r, vh) => setVar(pin, '--p', clamp(-r.top / Math.max(1, r.height - vh), 0, 1).toFixed(4))));
    });
    // The prompt stream keeps moving from the moment the panel appears until the room has closed.
    const stream = document.querySelector<HTMLElement>('.priv__stream');
    cleanups.push(addScene(document.getElementById('private'), (r, vh) => setVar(stream, '--s', clamp((vh - r.top) / (vh * 2.4), 0, 1).toFixed(4))));
    // Keyboard focus inside the room while it is still closed: jump to the end of the pin so the target is visible.
    const room = document.getElementById('private-room');
    const onRoomFocus = (): void => {
      const pin = room?.closest<HTMLElement>('.priv__pin');
      const stick = room?.parentElement;
      if (!pin || !stick || getComputedStyle(stick).position !== 'sticky') return;
      const end = pin.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      if (window.scrollY < end - window.innerHeight * 0.25) window.scrollTo({ top: end });
    };
    room?.addEventListener('focusin', onRoomFocus);
    cleanups.push(() => room?.removeEventListener('focusin', onRoomFocus));
    // The three value steps fan out of one deck.
    document.querySelectorAll<HTMLElement>('[data-fan]').forEach((el) => {
      cleanups.push(addScene(el, (r, vh) => setVar(el, '--p', clamp((vh * 0.92 - r.top) / (vh * 0.62), 0, 1).toFixed(3))));
    });
    // Marketplace doors slide apart.
    document.querySelectorAll<HTMLElement>('[data-doors]').forEach((d) => {
      cleanups.push(addScene(d.parentElement, (r, vh) => setVar(d, '--p', clamp((vh - r.top) / (vh * 0.86), 0, 1).toFixed(3))));
    });
    // Procedural plates drift slightly inside their frames.
    document.querySelectorAll<SVGElement>('[data-parallax]').forEach((svg) => {
      cleanups.push(addScene(svg.parentElement, (r, vh) => {
        const p = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        svg.style.transform = `translate3d(0,${(p * -7).toFixed(2)}%,0)`;
      }));
    });
    // $EQUIP lid lifts a little as its section passes.
    const lid = document.getElementById('token-lid') as HTMLElement | null;
    cleanups.push(addScene(document.getElementById('token'), (r, vh) => setVar(lid, '--p', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3))));
    // Closing scene: the FAQ panel lifts away and the closed core opens.
    const closeEl = document.querySelector('.close');
    const cta = document.getElementById('start');
    const ctaStage = document.querySelector<HTMLElement>('.cta__stage');
    const ctaH = document.getElementById('cta-h');
    let ctaHt = cta?.offsetHeight ?? 0;
    const measure = (): void => { ctaHt = cta?.offsetHeight ?? 0; };
    window.addEventListener('resize', measure);
    cleanups.push(() => window.removeEventListener('resize', measure));
    let revealed = false;
    cleanups.push(addScene(closeEl, (r, vh) => {
      const u = clamp((vh - (r.bottom - ctaHt)) / Math.max(1, Math.min(ctaHt, vh)), 0, 1);
      setVar(ctaStage, '--ex', (0.08 + 0.62 * smooth(u)).toFixed(3));
      if (u > 0.45 && !revealed && ctaH) { revealed = true; ctaH.dispatchEvent(new Event('equip:reveal')); }
    }));
    return () => cleanups.forEach((c) => c());
  }, []);
  return null;
}
