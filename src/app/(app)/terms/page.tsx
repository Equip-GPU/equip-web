/** `/terms`: Terms of Service shell (NC-17), pending legal review. */
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LegalShell } from '@/components/docs/legal-shell';
import { pageMetadata } from '@/lib/seo';
import { siteCopy } from '@/lib/site-copy';

export const metadata: Metadata = pageMetadata({ title: 'Terms of Service', description: 'EQUIP Terms of Service. Pending legal review: not yet published as a binding document.', path: '/terms' });

export default function TermsPage(): ReactNode {
  return (
    <LegalShell title="Terms of Service">
      <p>Until reviewed terms are published, the following statements from the EQUIP disclosures apply to everything shown on this site:</p>
      <ul className="bul">
        <li>EQUIP does not issue securities and does not provide investment, legal or tax advice. It is not affiliated with any company whose shares are referenced by a stock token.</li>
        <li>Stock tokens are issued by a third party. They are not available to US persons and are restricted in other jurisdictions, including Canada, the United Kingdom and Switzerland.</li>
        <li>Borrowing against collateral involves interest and liquidation risk. Smart contracts can fail. The protocol described here has not been audited.</li>
        <li>{siteCopy.termsStatus}</li>
      </ul>
      <p>See also the <Link className="ulink" href="/risk-disclosure">Risk Disclosure</Link> and <Link className="ulink" href="/docs/jurisdictions">who cannot use this</Link>.</p>
    </LegalShell>
  );
}
