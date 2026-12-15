/**
 * MOCK services: an in-memory reproduction of the prototype's demo state (wallet, credit,
 * catalog, instances, history and the compressed demo clock). Nothing here touches a wallet,
 * a network or a blockchain. State resets on page reload, as in the prototype.
 *
 * Implements the same interfaces as the Phase 3 API/chain services (`@equip-gpu/shared` services).
 */
import {
  maxUnits,
  orderSubtotal,
  quote as computeQuote,
  tokensForUsd,
  usage,
  type AccountService,
  type AccountSnapshot,
  type CatalogService,
  type CreateOrderInput,
  type HistoryEntry,
  type Instance,
  type MarketSnapshot,
  type OrderResult,
  type Quote,
  type RefundDestination,
  type ServiceNotice,
  type Services,
  type Sku,
  type StopResult,
  type WalletAccount,
} from '@equip-gpu/shared';
import {
  DEMO_CREDIT,
  DEMO_HOUR_MS,
  DEMO_PARAMS,
  DEMO_REFERENCE,
  DEMO_REFERENCE_OPTIONS,
  DEMO_SEED_ORDERS,
  DEMO_SKUS,
  DEMO_TOKENS,
  DEMO_WALLET,
} from '@equip-gpu/shared/fixtures';

type Listener = () => void;

class Emitter {
  private listeners = new Set<Listener>();
  subscribe = (l: Listener): (() => void) => { this.listeners.add(l); return () => this.listeners.delete(l); };
  emit(): void { this.listeners.forEach((l) => l()); }
}

const pad4 = (n: number): string => String(n).padStart(4, '0');

export interface DemoOptions {
  /** Clock source, injectable for tests. */
  now?: () => number;
  /** Real milliseconds per simulated hour. */
  hourMs?: number;
  /** Delay before a new order turns active. */
  provisionMs?: number;
  /** Starts the 1-second demo clock. Disabled in unit tests. */
  autoClock?: boolean;
}

export class DemoServices implements Services {
  readonly mode = 'mock' as const;
  readonly catalog: CatalogService;
  readonly account: AccountService;

  private readonly now: () => number;
  private readonly hourMs: number;
  private readonly provisionMs: number;
  private skus: Sku[];
  private wallet: WalletAccount;
  private credit = { ...DEMO_CREDIT };
  private instances: Instance[] = [];
  private history: HistoryEntry[] = [];
  private seq = 4;
  private historySeq = 0;
  private market: MarketSnapshot;
  private accountSnap: AccountSnapshot;
  private readonly marketEvents = new Emitter();
  private readonly accountEvents = new Emitter();
  private readonly notices = new Set<(n: ServiceNotice) => void>();
  private clock: ReturnType<typeof setInterval> | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(opts: DemoOptions = {}) {
    this.now = opts.now ?? Date.now;
    this.hourMs = opts.hourMs ?? DEMO_HOUR_MS;
    this.provisionMs = opts.provisionMs ?? 3600;
    this.skus = DEMO_SKUS.map((s) => ({ ...s }));
    this.wallet = { ...DEMO_WALLET, balances: { tokens: { ...DEMO_WALLET.balances.tokens }, usdg: DEMO_WALLET.balances.usdg } };
    this.seed();
    this.market = this.buildMarket();
    this.accountSnap = this.buildAccount();

    this.catalog = {
      getSnapshot: () => this.market,
      subscribe: this.marketEvents.subscribe,
      getSku: (id) => this.skus.find((s) => s.id === id) ?? null,
    };
    this.account = {
      getSnapshot: () => this.accountSnap,
      subscribe: this.accountEvents.subscribe,
      connect: (ok) => this.connect(ok),
      disconnect: () => this.disconnect(),
      quote: (input) => this.quote(input),
      createOrder: (input) => this.createOrder(input),
      stopInstance: (id, dest) => this.stop(id, dest),
      onNotice: (l) => { this.notices.add(l); return () => this.notices.delete(l); },
    };
    if (opts.autoClock !== false && typeof window !== 'undefined') {
      this.clock = setInterval(() => { if (!document.hidden) this.tick(); }, 1000);
    }
  }

  /** Stops timers. Used by tests and on provider unmount. */
  dispose(): void {
    if (this.clock) clearInterval(this.clock);
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
  }

  /* ---- Snapshots ---------------------------------------------------------------------- */

  private buildMarket(): MarketSnapshot {
    return {
      skus: this.skus.map((s) => ({ ...s })),
      tokens: DEMO_TOKENS,
      params: DEMO_PARAMS,
      reference: DEMO_REFERENCE,
      referenceOptions: DEMO_REFERENCE_OPTIONS,
      hourMs: this.hourMs,
    };
  }

  private buildAccount(): AccountSnapshot {
    return {
      wallet: { ...this.wallet, balances: { tokens: { ...this.wallet.balances.tokens }, usdg: this.wallet.balances.usdg } },
      credit: { ...this.credit },
      instances: this.instances.map((i) => ({ ...i })),
      history: this.history.map((h) => ({ ...h })),
    };
  }

  private changed(market = false): void {
    if (market) { this.market = this.buildMarket(); this.marketEvents.emit(); }
    this.accountSnap = this.buildAccount();
    this.accountEvents.emit();
  }

  private notify(n: ServiceNotice): void { this.notices.forEach((l) => l(n)); }

  /* ---- Seed (prototype "Seed demo activity") ------------------------------------------ */

  private seed(): void {
    const now = this.now();
    for (const [id, skuId, units, hours, agoH, method, token, status] of DEMO_SEED_ORDERS) {
      const s = this.sku(skuId);
      const total = orderSubtotal(s.pricePerHour, units, hours);
      const started = now - agoH * this.hourMs;
      const inst: Instance = {
        id, skuId, gpu: s.gpu, vramGb: s.vramGb, region: s.region, provider: s.provider, units, hours,
        ratePerHour: s.pricePerHour, total, method, token, tokensSpent: token ? this.tokensFor(total, token) : 0n,
        createdAt: started - 4000, startedAt: started, stoppedAt: status === 'completed' ? started + hours * this.hourMs : null,
        status, dispute: 'none', source: 'demo',
      };
      this.instances.push(inst);
      this.pushHistory({ ts: inst.createdAt, type: 'order', ref: id, description: `${units}× ${s.gpu} · ${hours} h · ${s.region}`, method, token, tokens: inst.tokensSpent, amount: -total, live: false, refundDestination: null });
      const u = usage(inst, now, this.hourMs);
      this.pushHistory({ ts: inst.startedAt + 1, type: 'release', ref: id, description: `Released to provider · ${u.used} of ${hours} h`, method, token: null, tokens: 0n, amount: u.paid, live: status === 'active', refundDestination: null });
    }
  }

  private pushHistory(h: Omit<HistoryEntry, 'id' | 'txHash' | 'source'>): void {
    this.history.push({ ...h, id: `h-${++this.historySeq}`, txHash: null, source: 'demo' });
  }

  private sku(id: string): Sku {
    const s = this.skus.find((x) => x.id === id);
    if (!s) throw new Error(`Unknown demo SKU ${id}`);
    return s;
  }

  private tokensFor(total: bigint, symbol: string): bigint {
    const t = DEMO_TOKENS.find((x) => x.symbol === symbol);
    return t ? tokensForUsd(total, t.priceUsd, DEMO_PARAMS.swapSpreadBps) : 0n;
  }

  /* ---- Wallet --------------------------------------------------------------------------- */

  private connect(jurisdictionConfirmed: boolean): void {
    if (!jurisdictionConfirmed) throw new Error('The jurisdiction statement must be confirmed first.');
    this.wallet.connected = true;
    this.changed();
  }

  private disconnect(): void {
    this.wallet.connected = false;
    this.changed();
  }

  /* ---- Orders --------------------------------------------------------------------------- */

  private quote(input: CreateOrderInput): Quote | null {
    const sku = this.skus.find((s) => s.id === input.skuId);
    const token = DEMO_TOKENS.find((t) => t.symbol === input.token) ?? DEMO_TOKENS[0];
    if (!sku || !token) return null;
    const units = Math.min(Math.max(1, input.units), maxUnits(sku, DEMO_PARAMS));
    return computeQuote({ sku, units, hours: input.hours, method: input.method, token, slippageBps: input.slippageBps, params: DEMO_PARAMS, balances: this.wallet.balances, credit: this.credit });
  }

  private createOrder(input: CreateOrderInput): OrderResult {
    if (!this.wallet.connected) throw new Error('Connect the demo wallet first.');
    const q = this.quote(input);
    const s = this.sku(input.skuId);
    if (!q || !q.ok) throw new Error(q?.reason || 'This order cannot be simulated.');
    if (q.method === 'stocks') {
      const cur = this.wallet.balances.tokens[q.token] ?? 0n;
      this.wallet.balances.tokens[q.token] = cur > q.tokensIn ? cur - q.tokensIn : 0n;
    } else if (q.method === 'usdg') {
      this.wallet.balances.usdg -= q.subtotal;
    } else {
      this.credit.debtUsdg += q.subtotal;
    }
    s.available = Math.max(0, s.available - q.units);
    const now = this.now();
    const id = `EQP-D-${pad4(this.seq++)}`;
    const inst: Instance = {
      id, skuId: s.id, gpu: s.gpu, vramGb: s.vramGb, region: s.region, provider: s.provider, units: q.units, hours: q.hours,
      ratePerHour: s.pricePerHour, total: q.subtotal, method: q.method, token: q.method === 'stocks' ? q.token : null,
      tokensSpent: q.method === 'stocks' ? q.tokensIn : 0n, createdAt: now, startedAt: now, stoppedAt: null,
      status: 'provisioning', dispute: 'none', source: 'demo',
    };
    this.instances.unshift(inst);
    this.pushHistory({ ts: now, type: 'order', ref: id, description: `${q.units}× ${s.gpu} · ${q.hours} h · ${s.region}`, method: q.method, token: inst.token, tokens: inst.tokensSpent, amount: -q.subtotal, live: false, refundDestination: null });
    const t = setTimeout(() => { this.timers.delete(t); this.activate(id); }, this.provisionMs);
    this.timers.add(t);
    this.changed(true);
    return { instance: { ...inst } };
  }

  /** Provisioning completes on the demo clock (prototype: 3.6 s after the order). */
  activate(id: string): void {
    const inst = this.instances.find((i) => i.id === id);
    if (!inst || inst.status !== 'provisioning') return;
    inst.status = 'active';
    inst.startedAt = this.now();
    this.pushHistory({ ts: inst.startedAt + 1, type: 'release', ref: id, description: `Released to provider · 1 of ${inst.hours} h`, method: inst.method, token: null, tokens: 0n, amount: inst.ratePerHour * BigInt(inst.units), live: true, refundDestination: null });
    this.changed();
    this.notify({ title: `${id} is active`, message: 'Simulated instance started. Escrow releases hourly on the demo clock.', tone: 'ok' });
  }

  private stop(id: string, destination: RefundDestination): StopResult {
    const i = this.instances.find((x) => x.id === id);
    if (!i || i.status !== 'active') throw new Error('Only active instances can be stopped.');
    const now = this.now();
    const fin = usage(i, now, this.hourMs);
    const dest: RefundDestination = i.method === 'credit' && destination === 'repay' ? 'repay' : 'wallet';
    i.status = 'stopped';
    i.stoppedAt = now;
    if (dest === 'repay') {
      const pay = fin.refund < this.credit.debtUsdg ? fin.refund : this.credit.debtUsdg;
      this.credit.debtUsdg -= pay;
      if (fin.refund > pay) this.wallet.balances.usdg += fin.refund - pay;
    } else {
      this.wallet.balances.usdg += fin.refund;
    }
    const s = this.sku(i.skuId);
    s.available = Math.min(s.total, s.available + i.units);
    for (const h of this.history) {
      if (h.ref === i.id && h.type === 'release') { h.amount = fin.paid; h.description = `Released to provider · ${fin.used} of ${i.hours} h`; h.live = false; }
    }
    this.pushHistory({ ts: now, type: 'refund', ref: i.id, description: `Stopped early · ${i.hours - fin.used} unused h${dest === 'repay' ? ' · applied to credit' : ''}`, method: i.method, token: null, tokens: 0n, amount: fin.refund, live: false, refundDestination: dest });
    this.changed(true);
    return { instance: { ...i }, refund: fin.refund, destination: dest };
  }

  /* ---- Demo clock: hourly release on a compressed timescale ---------------------------- */

  tick(): void {
    const now = this.now();
    let changed = false;
    for (const i of this.instances) {
      if (i.status !== 'active') continue;
      const u = usage(i, now, this.hourMs);
      if (u.done) {
        i.status = 'completed';
        i.stoppedAt = i.startedAt + i.hours * this.hourMs;
        changed = true;
        if (this.wallet.connected) this.notify({ title: `${i.id} completed`, message: 'The full rental period elapsed on the demo clock.', tone: 'ok' });
      }
      for (const h of this.history) {
        if (h.ref === i.id && h.type === 'release') {
          if (h.amount !== u.paid) changed = true;
          h.amount = u.paid;
          h.description = `Released to provider · ${u.used} of ${i.hours} h`;
          h.live = i.status === 'active';
        }
      }
    }
    if (changed) this.changed();
  }
}
