/**
 * GPU listing row (`.sku`, DESIGN_SYSTEM.md §6.6): a spec-sheet row, not a card. The landing
 * variant sits on the light surface (h3, line button, no glyph); the app variant is dark
 * (h2, ghost button, VRAM glyph). Sold-out SKUs show a disabled Waitlist button (FR-MKT-06).
 * Availability is labelled "Demo availability" while the data source is demo (BR-24).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { availability, formatPrice, skuGlyph, type Sku } from '@equip-gpu/shared';
import { Arrow } from '@/components/primitives/icons';
import { isLiveData } from '@/lib/public-config';
import { isMainnetSite } from '@/lib/site-copy';

function Glyph({ vramGb }: { vramGb: number }): ReactNode {
  const { n, cells } = skuGlyph(vramGb);
  return (
    <div className="sku__glyph" style={{ gridTemplateColumns: `repeat(${n},1fr)` }} aria-hidden="true">
      {cells.map((h, i) => <i key={i} className={h ? 'h' : undefined}></i>)}
    </div>
  );
}

export function SkuRow({ sku, variant }: { sku: Sku; variant: 'landing' | 'app' }): ReactNode {
  const av = availability(sku);
  // Live listings: a sold-out SKU is not a waitlist, and the row states disk and software (2026-12-09).
  const live = sku.source === 'live';
  // Fully rented: EQUIP orders hold the capacity. Out of stock: nothing is held but the provider reports none.
  const availText = live && av.kind === 'none' && sku.total > 0 ? ((sku.reserved ?? 0) > 0 ? 'Fully rented' : 'Out of stock') : av.label;
  // Non-breaking spaces keep "20 GB disk" on one line when the machine line wraps.
  const disk = sku.disk.replace(/\s*container disk$/i, ' disk').replace(/ /g, '\u00a0');
  const H = variant === 'landing' ? 'h3' : 'h2';
  const availLabel = sku.source === 'demo' ? (isLiveData && !isMainnetSite ? 'Simulated availability' : 'Demo availability') : 'Availability';
  // On mainnet a demo preview row has no real listing behind it: send the buyer to the live marketplace.
  const href = sku.source === 'demo' && isMainnetSite ? '/marketplace' : `/checkout/${sku.id}`;
  const action = sku.available > 0
    ? (
      <Link className={`btn btn--sm ${variant === 'landing' ? 'btn--line' : 'btn--ghost'}`} href={href}>
        Configure<span className="sr"> {sku.gpu} {sku.vramGb} GB in {sku.region}</span> <Arrow />
      </Link>
    )
    : (
      <button className={`btn btn--sm btn--plain ${variant === 'landing' ? 'btn--line' : 'btn--ghost'}`} type="button" disabled>
        Waitlist<span className="sr"> for {sku.gpu} in {sku.region}</span>
      </button>
    );
  return (
    <article className="sku" data-sku={sku.id}>
      <div className="sku__id">{variant === 'app' ? <Glyph vramGb={sku.vramGb} /> : null}<div><H>{sku.gpu}<small>{sku.vramGb} GB VRAM</small></H></div></div>
      <div className="sku__price">{formatPrice(sku.pricePerHour)}<small>per GPU-hour</small></div>
      <dl className="sku__specs">
        <div><dt>VRAM</dt><dd>{sku.vramGb} GB</dd></div>
        <div><dt>{live ? 'Cloud' : 'Region'}</dt><dd>{sku.region}</dd></div>
        <div><dt>Machine</dt><dd>{sku.vcpu} vCPU · {sku.ramGb} GB RAM{live ? ` · ${disk}` : ''}{live && sku.software ? <small style={{ display: 'block', marginTop: 4 }}>{sku.software}</small> : null}</dd></div>
        <div><dt>{availLabel}</dt><dd><span className="avail" data-s={av.kind}><span className="avail__bar" style={{ '--v': av.ratio.toFixed(3) }}></span>{sku.available} of {sku.total} <em>{availText}</em></span></dd></div>
      </dl>
      <div className="sku__act">{action}</div>
    </article>
  );
}
