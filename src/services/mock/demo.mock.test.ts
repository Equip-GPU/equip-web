import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatToken, formatUsdg, usd } from '@equip-gpu/shared';
import { DemoServices } from './demo.mock';

const order = { skuId: 'h100-eun', units: 1, hours: 24, method: 'usdg' as const, token: 'ANT', slippageBps: 100n };

describe('DemoServices (mock)', () => {
  let t = 1_000_000;
  let s: DemoServices;
  beforeEach(() => {
    vi.useFakeTimers();
    t = 1_000_000;
    s = new DemoServices({ now: () => t, hourMs: 10_000, provisionMs: 3600, autoClock: false });
  });
  afterEach(() => { s.dispose(); vi.useRealTimers(); });

  it('seeds the three prototype orders and their history, all labelled demo', () => {
    const a = s.account.getSnapshot();
    expect(a.instances.map((i) => i.id)).toEqual(['EQP-D-0003', 'EQP-D-0002', 'EQP-D-0001']);
    expect(a.history).toHaveLength(6);
    expect(a.history.every((h) => h.source === 'demo' && h.txHash === null)).toBe(true);
    expect(a.wallet.connected).toBe(false);
  });

  it('refuses to connect without the jurisdiction statement', () => {
    expect(() => s.account.connect(false)).toThrow();
    s.account.connect(true);
    expect(s.account.getSnapshot().wallet.connected).toBe(true);
  });

  it('refuses to create an order before the wallet is connected', () => {
    expect(() => s.account.createOrder(order)).toThrow('Connect the demo wallet first.');
  });

  it('creates a USDG order: balance, availability, history and provisioning', () => {
    s.account.connect(true);
    const listener = vi.fn();
    s.account.subscribe(listener);
    const r = s.account.createOrder(order);
    const a = s.account.getSnapshot();
    expect(r.instance.id).toBe('EQP-D-0004');
    expect(r.instance.status).toBe('provisioning');
    expect(formatUsdg(a.wallet.balances.usdg)).toBe('1,780.00 USDG');
    expect(s.catalog.getSku('h100-eun')?.available).toBe(13);
    expect(a.history.at(-1)).toMatchObject({ type: 'order', amount: -usd('60') });
    expect(listener).toHaveBeenCalled();

    const notices: string[] = [];
    s.account.onNotice((n) => notices.push(n.title));
    vi.advanceTimersByTime(3600);
    expect(s.account.getSnapshot().instances[0]?.status).toBe('active');
    expect(notices).toEqual(['EQP-D-0004 is active']);
  });

  it('spends stock tokens on a stock-token order', () => {
    s.account.connect(true);
    s.account.createOrder({ ...order, method: 'stocks' });
    expect(formatToken(s.account.getSnapshot().wallet.balances.tokens.ANT ?? 0n)).toBe('1.1017');
  });

  it('adds debt on a credit order and can refund to repay it', () => {
    s.account.connect(true);
    const { instance } = s.account.createOrder({ ...order, method: 'credit' });
    expect(formatUsdg(s.account.getSnapshot().credit.debtUsdg)).toBe('480.00 USDG');
    vi.advanceTimersByTime(3600);
    t += 25_000; // 2.5 demo hours later
    const r = s.account.stopInstance(instance.id, 'repay');
    expect(r.destination).toBe('repay');
    expect(formatUsdg(r.refund)).toBe('52.50 USDG'); // 3 hours billed of 24
    expect(formatUsdg(s.account.getSnapshot().credit.debtUsdg)).toBe('427.50 USDG');
    expect(s.account.getSnapshot().history.at(-1)).toMatchObject({ type: 'refund', refundDestination: 'repay' });
  });

  it('sends non-credit refunds to the wallet even if repay is requested', () => {
    s.account.connect(true);
    const { instance } = s.account.createOrder(order);
    vi.advanceTimersByTime(3600);
    const r = s.account.stopInstance(instance.id, 'repay');
    expect(r.destination).toBe('wallet');
    expect(() => s.account.stopInstance(instance.id, 'wallet')).toThrow();
  });

  it('completes instances on the demo clock', () => {
    s.account.connect(true);
    t += 24 * 10_000 * 10;
    s.tick();
    expect(s.account.getSnapshot().instances.filter((i) => i.status === 'completed')).toHaveLength(3);
  });

  it('rejects orders the quote blocks', () => {
    s.account.connect(true);
    expect(() => s.account.createOrder({ ...order, units: 8, hours: 168 })).toThrow('Not enough USDG in the demo wallet for this order.');
  });
});
