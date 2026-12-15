'use client';
/**
 * Documentation table of contents. Links point to the section routes (`/docs/<id>`), so they work
 * without JavaScript. On the full `/docs` page they scroll to the section in place and move focus
 * to its heading, as the prototype does.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { DOCS } from '@/content/docs';
import { prefersReducedMotion } from '@/components/motion/env';

export function DocsToc(): ReactNode {
  const pathname = usePathname();
  const onFull = pathname === '/docs';
  const scrollTo = (e: MouseEvent<HTMLAnchorElement>, id: string): void => {
    if (!onFull) return;
    const t = document.getElementById(`doc-${id}`);
    if (!t) return;
    e.preventDefault();
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 92, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    const h = t.querySelector('h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    history.replaceState(null, '', `#doc-${id}`);
  };
  return (
    <nav className="docs__toc" aria-label="Documentation sections">
      {DOCS.map((d) => (
        <Link key={d.id} href={`/docs/${d.id}`} onClick={(e) => scrollTo(e, d.id)} aria-current={pathname === `/docs/${d.id}` ? 'page' : undefined}>{d.toc}</Link>
      ))}
    </nav>
  );
}
