/**
 * Client-safe public configuration. Values are inlined by Next.js at build time from static
 * `process.env.NEXT_PUBLIC_*` references. Deliberately free of runtime validation libraries to
 * keep the client bundle small; the full Zod validation of the same variables runs on the server
 * at build time in `lib/env.ts`, so an invalid value still fails the build.
 */
const pick = <T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

const num = (v: string | undefined, fallback: number): number => (v && /^[0-9]+$/.test(v) ? Number(v) : fallback);
const url = (v: string | undefined): string | null => (v ? v.replace(/\/$/, '') : null);

export const publicConfig = {
  dataMode: pick(process.env.NEXT_PUBLIC_DATA_MODE, ['mock', 'testnet', 'live'] as const, 'mock'),
  releaseStatus: pick(process.env.NEXT_PUBLIC_RELEASE_STATUS, ['prototype', 'testnet', 'limited-mainnet', 'mainnet'] as const, 'prototype'),
  auditStatus: process.env.NEXT_PUBLIC_AUDIT_STATUS || 'not-audited',
  tokenStatus: process.env.NEXT_PUBLIC_TOKEN_STATUS || 'not-launched',
  marketplaceIndexable: process.env.NEXT_PUBLIC_MARKETPLACE_INDEXABLE === 'true',
  maintenance: process.env.NEXT_PUBLIC_MAINTENANCE_MODE === 'true',
  gpiShare: process.env.NEXT_PUBLIC_GPI_SHARE === 'true',
  chainId: num(process.env.NEXT_PUBLIC_CHAIN_ID, 4663),
  /** API origin for testnet/live modes (no trailing slash). Null in mock mode. */
  apiUrl: url(process.env.NEXT_PUBLIC_API_URL),
  rpcUrl: url(process.env.NEXT_PUBLIC_RPC_URL),
  explorerUrl: url(process.env.NEXT_PUBLIC_EXPLORER_URL),
  walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || null,
} as const;

/** True when the app talks to the real API and a real (test) chain instead of demo services. */
export const isLiveData = publicConfig.dataMode !== 'mock';
