'use client';
/**
 * Application shell (DESIGN_SYSTEM.md §6.4): persistent sidebar at 1024px+, off-canvas drawer
 * with scrim below; sticky top bar with crumb, view title (focus target on route change),
 * "Demo data" tag and the wallet button. Sidebar shows the running-instances badge once the demo
 * wallet is connected.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useAccount } from '@/services/context';
import { isLiveData } from '@/lib/public-config';
import { WalletButton } from './wallet';
import { MaintenanceBanner } from './maintenance-banner';
import { viewFor } from './views';
import { netCopy } from '@/live/net-copy';
import { IconX } from '@/components/primitives/icons';
import { X_URL } from '@/lib/social';

/** NC-27 environment label and NC-03 network banner, loaded only outside mock mode. */
const LiveModeTag = dynamic(() => import('@/live/ui').then((m) => function Tag() { return <m.ModeBanner compact />; }));
const LiveBanners = dynamic(() => import('@/live/ui').then((m) => function Banners() { return <><m.ModeBanner /><m.NetworkBanner /></>; }));

type NavKey = 'marketplace' | 'instances' | 'dashboard' | 'history' | 'docs';

function NavLink({ k, href, active, children }: { k: NavKey; href: string; active: NavKey | null; children: ReactNode }): ReactNode {
  return <Link href={href} data-nav={k} aria-current={active === k ? 'page' : undefined}>{children}</Link>;
}

export function AppShell({ children, maintenance, demo }: { children: ReactNode; maintenance: boolean; demo: boolean }): ReactNode {
  const pathname = usePathname();
  const view = viewFor(pathname);
  const account = useAccount();
  // The drawer belongs to the route it was opened on, so navigating closes it.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const title = useRef<HTMLHeadingElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const first = useRef(true);

  const running = account.instances.filter((i) => i.status === 'active' || i.status === 'provisioning').length;
  const showBadge = account.wallet.connected && running > 0;

  const setSide = useCallback((v: boolean) => {
    setOpenFor(v ? pathname : null);
    if (window.innerWidth < 1024) document.documentElement.classList.toggle('lock', v);
  }, [pathname]);

  // Route change: release the scroll lock and move focus to the view title.
  useEffect(() => {
    document.documentElement.classList.remove('lock');
    if (first.current) { first.current = false; return; }
    if (window.location.hash) return;
    title.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      const modalOpen = document.getElementById('modal')?.hidden === false;
      if (e.key === 'Escape' && !modalOpen) { setSide(false); burger.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setSide]);

  return (
    <div className="app" id="app">
      <aside className={`side${open ? ' is-open' : ''}`} id="side" aria-label="Application navigation" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setSide(false); }}>
        <Link className="logo" href="/" aria-label="EQUIP, back to site">
          <svg className="logo__g" aria-hidden="true"><use href="#lg" /></svg>
          <span className="logo__wm" aria-hidden="true"><svg className="wm-stroke"><use href="#wm" /></svg></span>
        </Link>
        <nav className="side__nav" aria-label="Application">
          <span className="micro">Compute</span>
          <NavLink k="marketplace" href="/marketplace" active={view.nav}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1.3" /><path d="M6 6h6v6H6z" stroke="currentColor" strokeWidth="1.3" /></svg>
            Marketplace
          </NavLink>
          <NavLink k="instances" href="/instances" active={view.nav}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M2.5 4.5h13v4h-13zM2.5 10.5h13v4h-13z" stroke="currentColor" strokeWidth="1.3" /><path d="M5 6.5h1M5 12.5h1" stroke="currentColor" strokeWidth="1.3" /></svg>
            Instances
            <span className="badge" id="nav-inst" hidden={!showBadge}>{running}</span>
          </NavLink>
          <span className="micro" style={{ marginTop: 18 }}>Account</span>
          <NavLink k="dashboard" href="/dashboard" active={view.nav}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M2.5 15.5v-6M7 15.5v-13M11.5 15.5v-9M16 15.5v-4" stroke="currentColor" strokeWidth="1.3" /></svg>
            Dashboard
          </NavLink>
          <NavLink k="history" href="/history" active={view.nav}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 4.5h12M3 9h12M3 13.5h8" stroke="currentColor" strokeWidth="1.3" /></svg>
            History
          </NavLink>
          <span className="micro" style={{ marginTop: 18 }}>Reference</span>
          <NavLink k="docs" href="/docs" active={view.nav}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4 2.5h7l3 3v10H4z" stroke="currentColor" strokeWidth="1.3" /><path d="M11 2.5v3h3M6.5 9h5M6.5 12h5" stroke="currentColor" strokeWidth="1.3" /></svg>
            Docs
          </NavLink>
        </nav>
        <div className="side__foot">
          {isLiveData ? <span className="chip chip--warn"><i></i>{netCopy.shellChip}</span> : demo ? <span className="chip chip--warn"><i></i>Demo data</span> : null}
          {isLiveData
            ? <p>{netCopy.shellNote}</p>
            : demo ? <p>Simulated clock: 10 real seconds ≈ 1 instance-hour. Nothing here touches a blockchain.</p> : null}
          <Link className="side__back" href="/">← Back to site</Link>
        </div>
      </aside>
      <div className="side__scrim" onClick={() => setSide(false)}></div>
      <div className="app__main">
        <header className="top">
          <button ref={burger} className="top__burger" type="button" aria-label="Open navigation" aria-expanded={open} aria-controls="side" onClick={() => setSide(!open)}>
            <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M2 5h14M2 9h14M2 13h14" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
          <div className="top__title">
            <span className="micro" id="view-crumb">{view.crumb}</span>
            <h1 className="h1" id="view-title" tabIndex={-1} ref={title}>{view.title}</h1>
          </div>
          {isLiveData ? <LiveModeTag /> : demo ? <span className="tag tag--warn top__demo">Demo data</span> : null}
          <a className="btn btn--sm btn--ghost btn--icon top__x" href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="EQUIP on X (opens in a new tab)" title="@EquipGPU on X"><IconX /></a>
          <WalletButton className="btn btn--sm btn--plain btn--ghost" />
        </header>
        <main className="views" id="main">
          {maintenance ? <MaintenanceBanner /> : null}
          {isLiveData ? <LiveBanners /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
