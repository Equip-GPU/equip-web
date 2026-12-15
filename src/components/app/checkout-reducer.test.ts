import { describe, expect, it } from 'vitest';
import { checkoutReducer, initialDraft } from './checkout-view';

describe('checkout draft reducer (FR-CHK-01, FR-CHK-02)', () => {
  const d0 = initialDraft('ANT');

  it('starts with the prototype defaults', () => {
    expect(d0).toMatchObject({ units: 1, hours: 24, method: 'stocks', token: 'ANT', slippageBps: 100n, error: '' });
  });

  it('keeps GPU count between 1 and the maximum', () => {
    let d = checkoutReducer(d0, { type: 'units', delta: -1, max: 8 });
    expect(d.units).toBe(1);
    for (let i = 0; i < 10; i++) d = checkoutReducer(d, { type: 'units', delta: 1, max: 3 });
    expect(d.units).toBe(3);
  });

  it('applies presets and clears errors', () => {
    const bad = checkoutReducer(d0, { type: 'hours', raw: '0', maxHours: 720 });
    expect(bad.error).toBe('Minimum rental is 1 hour.');
    expect(bad.hours).toBe(24);
    const ok = checkoutReducer(bad, { type: 'preset', hours: 168 });
    expect(ok).toMatchObject({ hours: 168, hoursRaw: '168', error: '' });
  });

  it('accepts custom whole hours and keeps the last valid value on error', () => {
    const d = checkoutReducer(d0, { type: 'hours', raw: '36', maxHours: 720 });
    expect(d.hours).toBe(36);
    const e = checkoutReducer(d, { type: 'hours', raw: '2.5', maxHours: 720 });
    expect(e).toMatchObject({ hours: 36, error: 'Use whole hours. Escrow releases per hour.' });
  });

  it('switches method, token and slippage', () => {
    const d = checkoutReducer(checkoutReducer(checkoutReducer(d0, { type: 'method', method: 'credit' }), { type: 'token', token: 'NVDA' }), { type: 'slip', bps: 200n });
    expect(d).toMatchObject({ method: 'credit', token: 'NVDA', slippageBps: 200n });
  });

  it('resets the GPU count after an order', () => {
    const d = checkoutReducer({ ...d0, units: 4 }, { type: 'ordered' });
    expect(d.units).toBe(1);
  });
});
