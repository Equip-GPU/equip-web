/**
 * Marketplace preview (landing section 5, light surface). Rows come from the catalog service;
 * while the catalog is demo data the section says so (FR-LND-05).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import type { Sku } from '@equip-gpu/shared';
import { SkuRow } from '@/components/app/sku-row';

export function MarketPreview({ skus, live = false }: { skus: readonly Sku[]; live?: boolean }): ReactNode {
  return (
    <section className="sec sec--light market before-fins" id="compute" aria-labelledby="market-h">
      <div className="doors" data-doors="" aria-hidden="true">
        <i></i>
        <i></i>
      </div>
      <div className="wrap"><div className="grid market__g">
          <div className="market__l">
            <RevealHeading as="h2" className="h-lg rv" id="market-h">GPU instances at listed hourly prices.</RevealHeading>
            <p className="lead">Instances from curated providers, priced per GPU-hour in USDG. EQUIP is the payment, credit and escrow layer. It does not own the hardware.</p>
            <span className="tag">{live ? 'Current listings' : 'Representative listings on demo data'}</span>
            {' '}
            <Link className="btn btn--dark" href="/marketplace">
              Open marketplace{' '}
              <span className="arr"><svg aria-hidden="true"><use href="#i-arr"></use></svg></span>
            </Link>
          </div>
          <div className="market__r">
            <div className="skulist" id="land-skus" data-sc="">
              {skus.map((s) => <SkuRow key={s.id} sku={s} variant="landing" />)}
            </div>
            <p className="market__foot">{live ? 'Prices and availability come from the marketplace and can change before you pay.' : 'Specifications, regions, availability and prices are illustrative. No provider is named because no provider agreement has been announced.'}</p>
          </div>
        </div></div>
    </section>
  );
}
