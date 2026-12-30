/**
 * Landing footer (section 13): brand, link columns, disclosures (FR-LND-07), footer mark.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { releaseCopy } from '@/lib/release-status';
import { IconX } from '@/components/primitives/icons';
import { X_URL } from '@/lib/social';

export function Footer(): ReactNode {
  return (
    <footer className="foot" id="footer"><div className="wrap">
        <div className="grid foot__g">
          <div className="foot__brand">
            <a className="logo" href="#top" aria-label="EQUIP, back to top">
              <svg className="logo__g" aria-hidden="true"><use href="#lg"></use></svg>
              <span className="logo__wm" aria-hidden="true"><svg className="wm-stroke"><use href="#wm"></use></svg></span>
            </a>
            <p>AI equity in, private AI out.</p>
            <p className="fine">{releaseCopy.footerFine}</p>
            <a className="btn btn--sm btn--ghost btn--plain foot__x" href={X_URL} target="_blank" rel="noopener noreferrer"><IconX /> Follow @EquipGPU<span className="sr"> on X (opens in a new tab)</span></a>
          </div>
          {/* Two short columns (QA point 5, 2026-12-09): the landing sections are already in the header menu. */}
          <nav className="foot__cols" aria-label="Footer">
            <div>
              <h3>Product</h3>
              <Link href="/marketplace">Marketplace</Link>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/docs">Documentation</Link>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <h3>Fees and legal</h3>
              <Link href="/docs/fees">Fees</Link>
              <Link href="/risk-disclosure">Risk disclosure</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </div>
          </nav>
        </div>
        <div className="foot__disc">
          <h3>Disclosures</h3>
          <p>EQUIP does not issue securities and does not provide investment, legal or tax advice. It is not affiliated with any company whose shares are referenced by a stock token.</p>
          <p>Stock tokens are issued by a third party. They are not available to US persons and are restricted in other jurisdictions, including Canada, the United Kingdom and Switzerland.</p>
          <p>Borrowing against collateral involves interest and liquidation risk. Smart contracts can fail. The protocol described here has not been audited.</p>
          <p>{releaseCopy.footerDemoDisclosure}</p>
        </div>
        <svg className="foot__mark wm-stroke" viewBox="-2 -3.5 140 27" aria-hidden="true"><use href="#wm-p"></use></svg>
        <div className="foot__bar">
          <span>© 2026 EQUIP. {releaseCopy.versionLabel}</span>
          {' '}
          <span>Robinhood Chain, chain ID 4663</span>
          {' '}
          <a href={X_URL} target="_blank" rel="noopener noreferrer">X: @EquipGPU<span className="sr"> (opens in a new tab)</span></a>
          {' '}
          <a href="#top">Back to top</a>
        </div>
      </div></footer>
  );
}
