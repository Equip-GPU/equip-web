'use client';
/**
 * Provider tree for testnet/live modes (ARCHITECTURE.md §4.3): wagmi, TanStack Query and the SIWE
 * session, plus the API-backed service set. Loaded lazily by the root providers only when the data
 * mode is not `mock`, so demo builds ship none of this code.
 */
import { useCallback, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import '@/styles/live.css';
import { ServicesValueProvider } from '@/services/context';
import { wagmiConfig } from './wagmi';
import { SessionProvider } from './session';
import { createLiveServices } from './services';

export default function LiveProviders({ children }: { children: ReactNode }): ReactNode {
  const [qc] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: false } },
  }));
  const [services] = useState(createLiveServices);
  const onWallet = useCallback((a: string | null) => services.account.setWallet(a), [services]);
  return (
    <ServicesValueProvider value={services}>
      <WagmiProvider config={wagmiConfig()}>
        <QueryClientProvider client={qc}>
          <SessionProvider onWallet={onWallet}>{children}</SessionProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </ServicesValueProvider>
  );
}
