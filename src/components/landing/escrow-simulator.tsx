'use client';
/** Escrow release simulator (landing security section): a 24-hour order at the demo reference price. */
import { useState, type ReactNode } from 'react';
import { escrowAt, formatPrice, formatUsdg } from '@equip-gpu/shared';
import { RangeSlider } from '@/components/primitives/range-slider';
import { useMarket } from '@/services/context';

const TOTAL_HOURS = 24;

export function EscrowSimulator(): ReactNode {
  const { reference } = useMarket();
  const [hours, setHours] = useState(9);
  const e = escrowAt(hours, TOTAL_HOURS, reference.pricePerHour);
  return (
    <div className="escsim cut" data-sc="">
      <div className="escsim__head">
        <b>Escrow release simulator</b>
        <span className="tag tag--warn">Demo figures</span>
      </div>
      <h3>A 24-hour {reference.gpu} order, hour by hour.</h3>
      <div className="esc-cells" id="esc-cells" aria-hidden="true">
      {Array.from({ length: TOTAL_HOURS }, (_, i) => <i key={i} className={i < hours ? 'rel' : i === hours ? 'cur' : undefined}></i>)}
    </div>
      <div className="esc-scale" aria-hidden="true">
        <span>Start</span>
        <span>12 h</span>
        <span>24 h</span>
      </div>
      <label className="sr" htmlFor="esc-rng">Hours elapsed</label>
      {' '}
      <RangeSlider id="esc-rng" min={0} max={TOTAL_HOURS} step={1} value={hours} onValue={(v) => setHours(Number(v))} ariaValueText={`${hours} hours elapsed, ${formatUsdg(e.remaining)} still in escrow`} />
      <dl className="esc-out">
        <div>
          <dt>Released to provider</dt>
          <dd id="esc-rel">
      {formatUsdg(e.released)}
      <small>{hours} of {TOTAL_HOURS} hours elapsed</small>
    </dd>
        </div>
        <div>
          <dt>Still in escrow</dt>
          <dd id="esc-rem">
      {formatUsdg(e.remaining)}
      <small>{hours >= TOTAL_HOURS ? 'order complete, nothing to refund' : 'refundable if you stop now'}</small>
    </dd>
        </div>
        <div>
          <dt>Order total</dt>
          <dd>
            {formatUsdg(e.total)}
            <small>{TOTAL_HOURS} h × {formatPrice(reference.pricePerHour)}. The protocol fee is taken from the provider's share</small>
          </dd>
        </div>
      </dl>
    </div>
  );
}
