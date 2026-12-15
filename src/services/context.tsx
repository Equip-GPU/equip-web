'use client';
/**
 * React bindings for the service layer. Components read snapshots through these hooks and never
 * import mock modules directly, so switching to live services needs no UI change.
 */
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { AccountSnapshot, MarketSnapshot, Services } from '@equip-gpu/shared';
import { createServices } from './index';

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ children }: { children: ReactNode }): ReactNode {
  const [services] = useState(createServices);
  useEffect(() => () => (services as { dispose?: () => void }).dispose?.(), [services]);
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

/** Provides an already created service set (used by the testnet provider tree). */
export function ServicesValueProvider({ value, children }: { value: Services; children: ReactNode }): ReactNode {
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error('useServices must be used inside <ServicesProvider>.');
  return s;
}

export function useMarket(): MarketSnapshot {
  const { catalog } = useServices();
  return useSyncExternalStore(catalog.subscribe, catalog.getSnapshot, catalog.getServerSnapshot ?? catalog.getSnapshot);
}

/**
 * Account snapshot. During server rendering and hydration the wallet is always reported as
 * disconnected, so gated views render their gate state deterministically.
 */
let serverAccount: AccountSnapshot | null = null;
export function useAccount(): AccountSnapshot {
  const { account } = useServices();
  const getServer = (): AccountSnapshot => {
    if (!serverAccount) {
      const s = account.getSnapshot();
      serverAccount = { ...s, wallet: { ...s.wallet, connected: false }, instances: [], history: [] };
    }
    return serverAccount;
  };
  return useSyncExternalStore(account.subscribe, account.getSnapshot, getServer);
}
