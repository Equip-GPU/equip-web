'use client';
/**
 * Landing navigation (DESIGN_SYSTEM.md §6.4): fixed bar that becomes solid after 24px of
 * scroll, section links with the active section tracked by IntersectionObserver
 * (aria-current="location"), and the full-screen mobile menu (Escape closes and returns focus).
 */
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Arrow, IconX } from '@/components/primitives/icons';
import { X_URL } from '@/lib/social';
import { WalletButton } from '@/components/app/wallet';

const LINKS = [
  ['private', 'Private AI', 'Private AI'],
  ['value', 'Protocol', 'Protocol'],
  ['gpi', 'GPI', 'GPU Power Index'],
  ['payments', 'Payments', 'Payments'],
  ['compute', 'Compute', 'Compute'],
  ['architecture', 'Architecture', 'Architecture'],
  ['credit', 'Credit', 'GPU on Credit'],
  ['security', 'Security', 'Security'],
  ['token', '$EQUIP', '$EQUIP'],
] as const;

export function LandingNav(): ReactNode {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const burger = useRef<HTMLButtonElement>(null);

  const setMenu = useCallback((v: boolean) => {
    setOpen(v);
    document.documentElement.classList.toggle('lock', v);
  }, []);

  useEffect(() => {
    const onScroll = (): void => setStuck(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const onResize = (): void => { if (window.innerWidth >= 1320) setMenu(false); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); };
  }, [setMenu]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setMenu(false); burger.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setMenu]);

  useEffect(() => () => document.documentElement.classList.remove('lock'), []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    LINKS.forEach(([id]) => { const s = document.getElementById(id); if (s) io.observe(s); });
    return () => io.disconnect();
  }, []);

  const closeOnLink = (e: MouseEvent): void => { if ((e.target as HTMLElement).closest('a,button')) setMenu(false); };

  return (
    <>
      <header className={`nav${stuck || open ? ' is-stuck' : ''}`} id="nav">
        <div className="wrap nav__in">
          <a className="logo" href="#top" aria-label="EQUIP home">
            <svg className="logo__g" aria-hidden="true"><use href="#lg" /></svg>
            <span className="logo__wm" aria-hidden="true"><svg className="wm-stroke"><use href="#wm" /></svg></span>
          </a>
          <nav className="nav__links" aria-label="Primary">
            {LINKS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={active === id ? 'is-active' : undefined} aria-current={active === id ? 'location' : undefined}>{label}</a>
            ))}
            <Link href="/docs">Docs</Link>
          </nav>
          <div className="nav__cta">
            <a className="btn btn--sm btn--ghost btn--icon" href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="EQUIP on X (opens in a new tab)" title="@EquipGPU on X"><IconX /></a>
            <WalletButton className="btn btn--sm btn--plain btn--ghost" />
            <Link className="btn btn--sm btn--primary" href="/marketplace">Launch app <Arrow /></Link>
            <button ref={burger} className="nav__burger" type="button" aria-expanded={open} aria-controls="mnav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!open)}><span></span></button>
          </div>
        </div>
      </header>
      <nav className={`mnav${open ? ' is-open' : ''}`} id="mnav" aria-label="Mobile" onClick={closeOnLink}>
        {LINKS.map(([id, , long]) => <a key={id} className="mnav__l" href={`#${id}`}>{long}</a>)}
        <a className="mnav__l" href="#faq">FAQ</a>
        <Link className="mnav__l" href="/docs">Docs</Link>
        <div className="mnav__foot">
          <Link className="btn btn--primary btn--block" href="/marketplace">Launch app <Arrow /></Link>
          <WalletButton className="btn btn--ghost btn--block btn--plain" />
          <a className="btn btn--ghost btn--block btn--plain mnav__x" href={X_URL} target="_blank" rel="noopener noreferrer"><IconX /> Follow @EquipGPU<span className="sr"> on X (opens in a new tab)</span></a>
        </div>
      </nav>
    </>
  );
}
