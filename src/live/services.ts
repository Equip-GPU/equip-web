/**
 * Testnet-mode implementations of the shared service interfaces (`Services`). The catalog snapshot
 * comes from the API; protocol presentation parameters, token reference prices and the GPI
 * reference options used by landing calculators remain demo placeholders and are labeled
 * `source: 'demo'`. Account mutations are not available through this synchronous interface: the
 * live views use the async API and wallet flow instead, so these methods fail loudly if called.
 */
import type {
  AccountService, AccountSnapshot, CatalogService, MarketSnapshot, Services, Sku,
} from '@equip-gpu/shared';
import { DEMO_CREDIT, DEMO_PARAMS, DEMO_REFERENCE, DEMO_REFERENCE_OPTIONS, DEMO_TOKENS } from '@equip-gpu/shared/fixtures';
import { api } from './api';
import { skuFromDto } from './mappers';

class Store<T> {
  private listeners = new Set<() => void>();
  private readonly initial: T;
  constructor(protected value: T) { this.initial = value; }
  getSnapshot = (): T => this.value;
  /** The pre-load state. React uses it while hydrating, so a fast API answer cannot mismatch the server HTML (#418). */
  getServerSnapshot = (): T => this.initial;
  subscribe = (l: () => void): (() => void) => { this.listeners.add(l); return () => this.listeners.delete(l); };
  protected set(v: T): void { this.value = v; this.listeners.forEach((l) => l()); }
}

export class ApiCatalogService extends Store<MarketSnapshot> implements CatalogService {
  private loading: Promise<void> | null = null;
  error: string | null = null;

  constructor() {
    super({ skus: [], tokens: DEMO_TOKENS, params: DEMO_PARAMS, reference: DEMO_REFERENCE, referenceOptions: DEMO_REFERENCE_OPTIONS, hourMs: 3_600_000 });
  }

  getSku(id: string): Sku | null {
    return this.value.skus.find((s) => s.id === id) ?? null;
  }

  /** Loads all catalog pages (bounded to 10 pages). Safe to call repeatedly. */
  load(): Promise<void> {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      try {
        const skus: Sku[] = [];
        let cursor: string | undefined;
        for (let i = 0; i < 10; i++) {
          const page = await api.skus(cursor);
          skus.push(...page.items.map(skuFromDto));
          if (!page.nextCursor) break;
          cursor = page.nextCursor;
        }
        this.error = null;
        this.set({ ...this.value, skus });
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Catalog unavailable';
        this.set({ ...this.value });
      } finally {
        this.loading = null;
      }
    })();
    return this.loading;
  }
}

const notInLiveMode = (): never => {
  throw new Error('This action uses the live wallet flow in testnet mode.');
};

/** Account snapshot fed by the live session layer (wallet address and instance count only). */
export class LiveAccountState extends Store<AccountSnapshot> implements AccountService {
  constructor() {
    super({
      wallet: { connected: false, address: '', balances: { tokens: {}, usdg: 0n }, source: 'live' },
      credit: { ...DEMO_CREDIT, collateralUsd: 0n, debtUsdg: 0n },
      instances: [],
      history: [],
    });
  }

  setWallet(address: string | null): void {
    this.set({ ...this.value, wallet: { ...this.value.wallet, connected: !!address, address: address ?? '' } });
  }

  connect = notInLiveMode;
  disconnect = notInLiveMode;
  quote = notInLiveMode;
  createOrder = notInLiveMode;
  stopInstance = notInLiveMode;
  onNotice(): () => void { return () => undefined; }
}

export interface LiveServices extends Services {
  catalog: ApiCatalogService;
  account: LiveAccountState;
}

export function createLiveServices(): LiveServices {
  const catalog = new ApiCatalogService();
  if (typeof window !== 'undefined') void catalog.load();
  return { mode: 'live', catalog, account: new LiveAccountState() };
}
