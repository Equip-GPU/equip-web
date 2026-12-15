/**
 * Validated environment configuration for the web app (ARCHITECTURE.md §4.7, §16.3). Server-only:
 * it is evaluated during the build and on the server. Client code reads `lib/public-config.ts`.
 * Public variables are read with static `process.env.NEXT_PUBLIC_*` references so Next.js can
 * inline them at build time. Invalid values fail the build instead of shipping silently.
 */
import 'server-only';
import { z } from 'zod';
import { parseTokenStatus } from './token-status';

const bool = z.enum(['true', 'false']).default('false').transform((v) => v === 'true');

const optUrl = z.url().optional();

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default('https://equipgpu.com'),
  /**
   * `mock`: in-memory demo data (Phase 1 default). `testnet`: real API, real test EVM (local Anvil
   * 31337 or Robinhood Chain testnet 46630) with mock tokens and simulated GPU supply.
   * `live`: production; blocked by the release-status gate until approved.
   */
  NEXT_PUBLIC_DATA_MODE: z.enum(['mock', 'testnet', 'live']).default('mock'),
  NEXT_PUBLIC_RELEASE_STATUS: z.enum(['prototype', 'testnet', 'limited-mainnet', 'mainnet']).default('prototype'),
  NEXT_PUBLIC_AUDIT_STATUS: z.string().regex(/^(not-audited|audit-in-progress|audited:https:\/\/\S+)$/).default('not-audited'),
  NEXT_PUBLIC_TOKEN_STATUS: z.string().regex(/^(not-launched|launched:0x[0-9a-fA-F]{40})$/).default('not-launched'),
  NEXT_PUBLIC_MARKETPLACE_INDEXABLE: bool,
  NEXT_PUBLIC_MAINTENANCE_MODE: bool,
  NEXT_PUBLIC_GPI_SHARE: bool,
  NEXT_PUBLIC_CHAIN_ID: z.coerce.number().int().positive().default(4663),
  NEXT_PUBLIC_API_URL: optUrl,
  NEXT_PUBLIC_RPC_URL: optUrl,
  NEXT_PUBLIC_EXPLORER_URL: optUrl,
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: z.string().regex(/^[0-9a-f]{32}$/).optional(),
}).superRefine((v, ctx) => {
  try {
    parseTokenStatus(v.NEXT_PUBLIC_TOKEN_STATUS);
  } catch (e) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_TOKEN_STATUS'], message: e instanceof Error ? e.message : 'invalid' });
  }
  if (v.NEXT_PUBLIC_DATA_MODE === 'mock') return;
  if (!v.NEXT_PUBLIC_API_URL) ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_API_URL'], message: 'required outside mock mode' });
  if (v.NEXT_PUBLIC_DATA_MODE === 'testnet' && ![31337, 46630].includes(v.NEXT_PUBLIC_CHAIN_ID)) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_CHAIN_ID'], message: 'testnet mode allows only 31337 (Anvil) or 46630 (Robinhood testnet)' });
  }
  if (v.NEXT_PUBLIC_DATA_MODE === 'live' && v.NEXT_PUBLIC_CHAIN_ID !== 4663) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_CHAIN_ID'], message: 'live mode requires 4663 (Robinhood Chain mainnet)' });
  }
  if (v.NEXT_PUBLIC_DATA_MODE === 'live' && v.NEXT_PUBLIC_API_URL && !v.NEXT_PUBLIC_API_URL.startsWith('https://')) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_API_URL'], message: 'live mode requires an https API origin' });
  }
  if (v.NEXT_PUBLIC_DATA_MODE === 'testnet' && v.NEXT_PUBLIC_CHAIN_ID === 31337 && !v.NEXT_PUBLIC_RPC_URL) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_RPC_URL'], message: 'required for a local Anvil chain' });
  }
});

const ServerEnvSchema = z.object({
  /** Only the production deployment sets this to true. Everything else is noindex (FR-SEO-03). */
  INDEXING_ENABLED: bool,
});

const empty = (v: string | undefined): string | undefined => (v === '' ? undefined : v);

export const publicEnv = PublicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: empty(process.env.NEXT_PUBLIC_SITE_URL),
  NEXT_PUBLIC_DATA_MODE: empty(process.env.NEXT_PUBLIC_DATA_MODE),
  NEXT_PUBLIC_RELEASE_STATUS: empty(process.env.NEXT_PUBLIC_RELEASE_STATUS),
  NEXT_PUBLIC_AUDIT_STATUS: empty(process.env.NEXT_PUBLIC_AUDIT_STATUS),
  NEXT_PUBLIC_TOKEN_STATUS: empty(process.env.NEXT_PUBLIC_TOKEN_STATUS),
  NEXT_PUBLIC_MARKETPLACE_INDEXABLE: empty(process.env.NEXT_PUBLIC_MARKETPLACE_INDEXABLE),
  NEXT_PUBLIC_MAINTENANCE_MODE: empty(process.env.NEXT_PUBLIC_MAINTENANCE_MODE),
  NEXT_PUBLIC_GPI_SHARE: empty(process.env.NEXT_PUBLIC_GPI_SHARE),
  NEXT_PUBLIC_CHAIN_ID: empty(process.env.NEXT_PUBLIC_CHAIN_ID),
  NEXT_PUBLIC_API_URL: empty(process.env.NEXT_PUBLIC_API_URL),
  NEXT_PUBLIC_RPC_URL: empty(process.env.NEXT_PUBLIC_RPC_URL),
  NEXT_PUBLIC_EXPLORER_URL: empty(process.env.NEXT_PUBLIC_EXPLORER_URL),
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: empty(process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID),
});

/** Server-only values. Never import this from a Client Component. */
export function serverEnv(): z.infer<typeof ServerEnvSchema> {
  return ServerEnvSchema.parse({ INDEXING_ENABLED: empty(process.env.INDEXING_ENABLED) });
}

export const SITE_URL = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
