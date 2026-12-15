/**
 * wagmi 3 configuration (ARCHITECTURE.md §4.6, NC-01). EIP-6963 injected discovery only; the
 * WalletConnect connector is not bundled until a Reown project ID is approved (DEP-17).
 * `ssr: true` keeps hydration deterministic; the wallet state is read after mount.
 */
import { createConfig, http, type Config } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { activeChain } from './chains';

let config: Config | null = null;

export function wagmiConfig(): Config {
  if (config) return config;
  const chain = activeChain();
  config = createConfig({
    chains: [chain],
    connectors: [injected()],
    multiInjectedProviderDiscovery: true,
    transports: { [chain.id]: http(chain.rpcUrls.default.http[0]) },
    ssr: true,
  });
  return config;
}
