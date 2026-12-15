/**
 * EQUIP logo: glyph (`#lg`) plus the stroked wordmark (`#wm`). The wordmark is always drawn
 * from its path, never from a typeface (DESIGN_SYSTEM.md §1.2). Geometry lives in `./mark`.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

export { WORDMARK_PATH } from './mark';

export function LogoMark(): ReactNode {
  return (
    <>
      <svg className="logo__g" aria-hidden="true"><use href="#lg" /></svg>
      <span className="logo__wm" aria-hidden="true"><svg className="wm-stroke"><use href="#wm" /></svg></span>
    </>
  );
}

export function Logo({ href, label }: { href: string; label: string }): ReactNode {
  const inner = <LogoMark />;
  if (href.startsWith('#')) return <a className="logo" href={href} aria-label={label}>{inner}</a>;
  return <Link className="logo" href={href} aria-label={label}>{inner}</Link>;
}
