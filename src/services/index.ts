/**
 * Service factory. `NEXT_PUBLIC_DATA_MODE=mock` (Phase 1 default) returns the in-memory demo
 * services. `testnet` services (API-backed, real test chain, simulated GPU supply) are created by
 * the lazily loaded `LiveProviders`, so demo bundles never include the API client.
 * `live` (limited mainnet) uses the same LiveProviders and never falls back to mock data.
 */
import type { Services } from '@equip-gpu/shared';
import { publicConfig } from '@/lib/public-config';
import { DemoServices } from './mock/demo.mock';

export function createServices(): Services & { dispose?: () => void } {
  if (publicConfig.dataMode === 'mock') {
    // As in the prototype, simulated provisioning is shortened under reduced motion (600 ms vs 3.6 s).
    const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return new DemoServices({ provisionMs: reduced ? 600 : 3600 });
  }
  // testnet and live: API-backed services come from the lazily loaded LiveProviders; never a mock fallback.
  throw new Error('API-backed services are provided by the lazily loaded LiveProviders (src/live/providers.tsx).');
}
