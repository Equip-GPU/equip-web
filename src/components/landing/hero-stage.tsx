'use client';
/**
 * Hero stage with the interactive EQUIP Compute Core (DESIGN_SYSTEM.md §5.4): five SVG plates
 * projected with CSS variables (no WebGL, no canvas). Behaviours: scroll assembly, lock pulse,
 * pointer parallax (fine pointers only, rAF-throttled), layer highlight from the call-outs,
 * drag or arrow-key rotation around the stack axis (`--rz`; `--g` keeps each call-out on its plate
 * edge) and the "Pause motion" control (WCAG 2.2.2), which also freezes parallax and coasting.
 * Decorative loops run only while `.is-live`.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useLive } from '@/components/motion/hooks';
import { addScene } from '@/components/motion/scenes';
import { clamp, finePointer, hasMotion, isPaused, setVar, smooth } from '@/components/motion/env';

/** Resting angle of the plates (the prototype's rotateZ) and drag sensitivity in degrees per pixel. */
const REST_DEG = -45;
const DEG_PER_PX = -0.35;

export function HeroStage(): ReactNode {
  const stage = useRef<HTMLDivElement>(null);
  const core = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  useLive(core);

  const togglePause = useCallback(() => {
    const p = !document.documentElement.classList.contains('paused');
    document.documentElement.classList.toggle('paused', p);
    if (p && stage.current) { setVar(stage.current, '--px', '0'); setVar(stage.current, '--py', '0'); }
    setPaused(p);
  }, []);

  const onLabelOver = useCallback((e: PointerEvent<HTMLUListElement>) => {
    const li = (e.target as HTMLElement).closest('li');
    if (li?.dataset.l) setHot(li.dataset.l);
  }, []);

  useEffect(() => {
    const st = stage.current;
    const hero = st?.closest<HTMLElement>('#top');
    if (!st || !hero || !hasMotion()) return;
    const cleanups: Array<() => void> = [];

    // Hero: the package assembles as the page scrolls away from it.
    let runway = 0;
    const measure = (): void => { runway = getComputedStyle(hero).position === 'sticky' ? 0.58 : 0; };
    measure();
    window.addEventListener('resize', measure);
    cleanups.push(() => window.removeEventListener('resize', measure));
    cleanups.push(addScene(hero, (_r, vh, sy) => {
      const a = clamp(sy / (vh * (runway || 0.9)), 0, 1);
      const cover = clamp((sy - vh * runway * 0.7) / vh, 0, 1);
      setVar(st, '--ex', (1 - 0.92 * smooth(a)).toFixed(3));
      setVar(hero, '--hp', cover.toFixed(3));
      st.classList.toggle('is-locked', a >= 1 && cover < 0.9);
      hero.classList.toggle('is-off', cover >= 1);
    }));

    // Pointer: layers shift with depth, like tilting the object.
    if (finePointer()) {
      let queued = false; let px = 0; let py = 0; let raf = 0;
      const flush = (): void => { queued = false; if (isPaused()) { px = 0; py = 0; } setVar(st, '--px', px.toFixed(3)); setVar(st, '--py', py.toFixed(3)); };
      const req = (): void => { if (!queued) { queued = true; raf = requestAnimationFrame(flush); } };
      const move = (e: globalThis.PointerEvent): void => {
        if (isPaused()) { px = 0; py = 0; } else { px = (e.clientX / window.innerWidth) * 2 - 1; py = (e.clientY / window.innerHeight) * 2 - 1; }
        req();
      };
      const leave = (): void => { px = 0; py = 0; req(); };
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('pointerleave', leave);
      cleanups.push(() => { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); });
    }
    return () => cleanups.forEach((c) => c());
  }, []);

  // Rotation: drag horizontally (mouse or touch; vertical swipes still scroll) or use the arrow keys.
  useEffect(() => {
    const st = stage.current;
    const g = grip.current;
    if (!st || !g) return;
    let deg = REST_DEG; let vel = 0; let raf = 0;
    let drag: { id: number; x: number; t: number } | null = null;
    const apply = (): void => {
      const r = (deg * Math.PI) / 180;
      setVar(st, '--rz', `${deg.toFixed(2)}deg`);
      // distance from the centre to the plate edge along the screen x axis, in plate widths
      setVar(st, '--g', (0.5 / Math.max(Math.abs(Math.cos(r)), Math.abs(Math.sin(r)))).toFixed(4));
      g.setAttribute('aria-valuenow', String(Math.round((((deg - REST_DEG) % 360) + 360) % 360)));
    };
    const settle = (): void => { st.classList.remove('is-turning'); };
    const coast = (): void => {
      vel *= 0.94; deg += vel; apply();
      if (Math.abs(vel) > 0.05 && !isPaused()) raf = requestAnimationFrame(coast); else settle();
    };
    const down = (e: globalThis.PointerEvent): void => {
      if (e.button !== 0) return;
      cancelAnimationFrame(raf);
      drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; vel = 0;
      g.setPointerCapture(e.pointerId);
      st.classList.add('is-turning');
    };
    const move = (e: globalThis.PointerEvent): void => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = (e.clientX - drag.x) * DEG_PER_PX;
      vel = d * (16 / Math.max(1, e.timeStamp - drag.t));
      deg += d; drag.x = e.clientX; drag.t = e.timeStamp;
      apply();
    };
    const up = (e: globalThis.PointerEvent): void => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      if (hasMotion() && !isPaused() && Math.abs(vel) > 0.05) raf = requestAnimationFrame(coast); else settle();
    };
    const key = (e: KeyboardEvent): void => {
      const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
      if (e.key === 'Home') deg = REST_DEG; else if (step) deg += step; else return;
      e.preventDefault(); cancelAnimationFrame(raf); settle(); apply();
    };
    g.addEventListener('pointerdown', down);
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(raf);
      g.removeEventListener('pointerdown', down);
      g.removeEventListener('pointermove', move);
      g.removeEventListener('pointerup', up);
      g.removeEventListener('pointercancel', up);
      g.removeEventListener('keydown', key);
    };
  }, []);

  return (
    <div className="hero__stage" id="core-stage" ref={stage} data-hot={hot ?? undefined}>
      <svg className="hero__rings" viewBox="0 0 1000 1000" fill="none" aria-hidden="true">
        <circle cx="500" cy="500" r="498" stroke="currentColor" strokeOpacity=".14"></circle>
        <circle cx="500" cy="500" r="352" stroke="currentColor" strokeOpacity=".2"></circle>
      </svg>
      <div className="core" id="core" aria-hidden="true" ref={core}>
        <i className="core__axis"></i>
        <i className="pl pe" data-l="sub" style={{ '--z': "-186", '--i': "0", '--c': "#04080b" }}></i>
        <i className="pl pe" data-l="sub" style={{ '--z': "-178", '--i': "0", '--c': "#12202b" }}></i>
        <svg className="pl" data-l="sub" style={{ '--z': "-170", '--i': "0" }}><use href="#pl-sub"></use></svg>
        <i className="pl pe" data-l="int" style={{ '--z': "-68", '--i': "1", '--s': ".8", '--c': "rgba(70,122,162,.4)", '--r': "3%" }}></i>
        <svg className="pl" data-l="int" style={{ '--z': "-62", '--i': "1" }}><use href="#pl-int"></use></svg>
        <svg className="pl pl--lit" data-l="int" style={{ '--z': "-61", '--i': "1" }}><use href="#pl-int-lit"></use></svg>
        <i className="pz" style={{ '--i': "0", '--x': "-34", '--y': "-30" }}></i>
        <i className="pz" style={{ '--i': "1", '--x': "38", '--y': "22" }}></i>
        <i className="pz" style={{ '--i': "2", '--x': "-8", '--y': "44" }}></i>
        <i className="pz" style={{ '--i': "3", '--x': "46", '--y': "-42" }}></i>
        <i className="pz" style={{ '--i': "4", '--x': "-50", '--y': "16" }}></i>
        <i className="pz" style={{ '--i': "5", '--x': "10", '--y': "-8" }}></i>
        <i className="pl core__wave" style={{ '--z': "30", '--i': "2" }}></i>
        <i className="pl pl--glow" data-l="die" style={{ '--z': "24", '--i': "2", '--s': ".7" }}></i>
        <i className="pl pe" data-l="die" style={{ '--z': "27", '--i': "2", '--s': ".375", '--c': "#05090d", '--r': "4%" }}></i>
        <svg className="pl" data-l="die" style={{ '--z': "36", '--i': "2" }}><use href="#pl-die"></use></svg>
        <i className="pl pe pe--ring" data-l="ring" style={{ '--z': "98", '--i': "3", '--s': ".85", '--c': "#34485a" }}></i>
        <i className="pl pe pe--ring" data-l="ring" style={{ '--z': "105", '--i': "3", '--s': ".85", '--c': "#5a7184" }}></i>
        <svg className="pl" data-l="ring" style={{ '--z': "112", '--i': "3" }}><use href="#pl-ring"></use></svg>
        <i className="pl pe" data-l="lid" style={{ '--z': "201", '--i': "4", '--s': ".675", '--c': "#2c4052", '--r': "6%" }}></i>
        <i className="pl pe" data-l="lid" style={{ '--z': "208", '--i': "4", '--s': ".675", '--c': "#465c70", '--r': "6%" }}></i>
        <i className="pl pe" data-l="lid" style={{ '--z': "215", '--i': "4", '--s': ".675", '--c': "#61788c", '--r': "6%" }}></i>
        <svg className="pl" data-l="lid" style={{ '--z': "222", '--i': "4" }}><use href="#pl-lid"></use></svg>
      </div>
      <div className="core__grip" ref={grip} role="slider" tabIndex={0} aria-label="Rotate the Compute Core" aria-valuemin={0} aria-valuemax={359} aria-valuenow={0} aria-valuetext="Drag or use the arrow keys to rotate"></div>
      <ul className="core__labels" id="core-labels" aria-label="What each layer of the Compute Core stands for" onPointerOver={onLabelOver} onPointerLeave={() => setHot(null)}>
        <li data-l="ring" style={{ '--z': "112", '--s': ".85", '--k': ".0305", '--n': "0" }}>
          <i></i>
          <em></em>
          <b>USDG escrow</b>
          <span>Holds each order, releases per hour</span>
        </li>
        <li data-l="die" style={{ '--z': "36", '--s': ".375", '--k': ".0098", '--n': "1" }}>
          <i></i>
          <em></em>
          <b>GPU power out</b>
          <span>Instances from curated providers</span>
        </li>
        <li data-l="int" style={{ '--z': "-62", '--s': ".8", '--k': "-.0169", '--n': "2" }}>
          <i></i>
          <em></em>
          <b>Swap or borrow</b>
          <span>Stock tokens become USDG</span>
        </li>
        <li data-l="sub" style={{ '--z': "-170", '--s': "1", '--k': "-.0463", '--n': "3" }}>
          <i></i>
          <em></em>
          <b>AI equity in</b>
          <span>Stock tokens or USDG from your wallet</span>
        </li>
      </ul>
      <button className="pausebtn" type="button" id="pause-btn" data-paused={paused || undefined} onClick={togglePause}>
        <i aria-hidden="true"></i>
        <span>{paused ? 'Play motion' : 'Pause motion'}</span>
      </button>
    </div>
  );
}
