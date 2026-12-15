/** `/risk-disclosure`: Risk Disclosure shell (NC-17), pending legal review. Restates the approved risk copy. */
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LegalShell } from '@/components/docs/legal-shell';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Risk Disclosure', description: 'Risks of using EQUIP: smart-contract, swap, liquidation, interest, provider, regulatory and tax risks. Pending legal review.', path: '/risk-disclosure' });

export default function RiskDisclosurePage(): ReactNode {
  return (
    <LegalShell title="Risk Disclosure">
      <ul className="bul">
        <li><span><strong>Smart-contract risk.</strong> Contracts can contain bugs. No audit has been completed.</span></li>
        <li><span><strong>Swap risk.</strong> The rate you receive can move within your slippage limit; thin liquidity widens it.</span></li>
        <li><span><strong>Liquidation risk.</strong> On credit, a fall in collateral value can lead to liquidation by the lending protocol.</span></li>
        <li><span><strong>Interest.</strong> Borrowed USDG accrues interest at a variable rate you do not control.</span></li>
        <li><span><strong>Provider risk.</strong> Instances can fail or underperform. Refunds cover unused time, not the cost of interrupted work.</span></li>
        <li><span><strong>Regulatory and tax.</strong> Stock tokens are restricted in several jurisdictions, and swapping them may be taxable.</span></li>
      </ul>
      <p>Nothing here is investment, legal or tax advice. Read more in the <Link className="ulink" href="/docs/risks">documentation</Link>.</p>
    </LegalShell>
  );
}
