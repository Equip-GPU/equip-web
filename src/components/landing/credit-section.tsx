/**
 * GPU on Credit (landing section 7). The console is an illustrative simulation, not the user's
 * account; real parameters come from the lending protocol (FR-CRD-04).
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import type { ReferenceGpu } from '@equip-gpu/shared';
import { CreditConsole } from './credit-console';
import { creditRisk } from '@/lib/credit-risk';

export function CreditSection({ reference }: { reference?: ReferenceGpu }): ReactNode {
  return (
    <section className="sec credit" id="credit" aria-labelledby="credit-h"><div className="wrap">
        <div className="grid sec-top">
          <RevealHeading as="h2" className="h-xl rv" id="credit-h">Borrow for compute, with the risk in plain view.</RevealHeading>
          <p className="lead">Credit is supplied by an external lending protocol. EQUIP reads your position and shows it as it is, including how far your collateral can fall before liquidation.</p>
        </div>
        <CreditConsole reference={reference} />
        <p className="credit__note">{creditRisk.symbols
          ? `Illustrative model: health factor = collateral value × liquidation threshold ÷ debt. Limits shown are those of the ${creditRisk.symbols.join(', ')} markets on Morpho; other stock markets liquidate at a lower threshold. Interest rates and liquidation are set by the lending protocol. Nothing here is financial advice.`
          : 'Illustrative model: health factor = collateral value × liquidation threshold ÷ debt. Real parameters, interest rates and liquidation rules are set by the lending protocol and may differ. Nothing here is financial advice.'}</p>
      </div></section>
  );
}
