/**
 * Release-status configuration (FR-LND-04, ARCHITECTURE.md §16.6). Every user-facing statement
 * about build, audit, token or data status reads from here, so copy can never contradict reality.
 *
 * Approved copy exists for `prototype` / `not-audited` / `not-launched` / `mock`. The
 * `testnet` / `not-audited` / `not-launched` / `testnet` combination uses TESTNET CANDIDATE copy
 * (Phase 3, NC-27, pending PM approval): it states that tokens are mock assets on a test network and
 * GPU instances are simulated. `limited-mainnet` / `not-audited` / `not-launched` / `live` uses LIMITED MAINNET
 * copy (Robinhood Chain mainnet 4663, real USDG). Any other combination fails the build until approved.
 */
import { publicConfig } from './public-config';

export interface ReleaseCopy {
  /** Hero spec row "Build status". */
  buildStatus: string;
  /** Security section status tag. */
  auditTag: string;
  auditBody: string;
  /** $EQUIP section status. */
  tokenTag: string;
  tokenBody: string;
  /** Footer brand fine print. */
  footerFine: string;
  /** Footer disclosure about demo data. */
  footerDemoDisclosure: string;
  /** Footer bar version label. */
  versionLabel: string;
  /** Whether marketplace or GPU data is simulated (true in demo and testnet modes). */
  demoData: boolean;
  /** Environment label shown in the app shell (NC-27). */
  environment: 'demo' | 'testnet' | 'mainnet';
}

const PROTOTYPE_COPY: ReleaseCopy = {
  buildStatus: 'Design prototype on demo data',
  auditTag: 'Not yet audited',
  auditBody: 'No audit has been completed. An independent audit of the escrow, router and credit-adapter contracts is planned before any mainnet release.',
  tokenTag: 'Not launched',
  tokenBody: 'There is no $EQUIP contract address, sale, listing or price today. Anything offered under that name right now does not come from EQUIP.',
  footerFine: 'A design prototype running on demo data. Nothing here connects to a wallet or a blockchain.',
  footerDemoDisclosure: 'This is a design prototype. Every listing, price, balance and transaction shown is demo data, and nothing here executes a blockchain transaction.',
  versionLabel: 'Prototype v2.',
  demoData: true,
  environment: 'demo',
};

/** TESTNET CANDIDATE copy (NC-27), pending PM approval. Never claims live supply or real value. */
const TESTNET_COPY: ReleaseCopy = {
  buildStatus: 'Testnet build with mock tokens and simulated GPUs',
  auditTag: 'Not yet audited',
  auditBody: PROTOTYPE_COPY.auditBody,
  tokenTag: 'Not launched',
  tokenBody: PROTOTYPE_COPY.tokenBody,
  footerFine: 'A testnet build. Transactions run on a test network with mock tokens that have no value, and GPU instances are simulated.',
  footerDemoDisclosure: 'This is a testnet build. Payments use mock USDG and mock stock tokens on a test network, swaps use a mock venue, and GPU instances are simulated by a test provider. Nothing here has real value or provides real GPU access.',
  versionLabel: 'Testnet candidate.',
  demoData: true,
  environment: 'testnet',
};

/**
 * LIMITED MAINNET copy (2026-12-05, PM decision PRD.md OQ-69: core contracts on Robinhood Chain mainnet 4663
 * before the independent audit, rentals opened in a later step). Pending PM review of the wording. States only
 * verifiable facts: real USDG, not audited, $EQUIP not launched. Never claims live supply.
 */
const LIMITED_MAINNET_COPY: ReleaseCopy = {
  buildStatus: 'Live on Robinhood Chain mainnet',
  auditTag: 'Not independently audited',
  auditBody: 'The escrow, router and provider registry contracts are deployed on Robinhood Chain mainnet. They passed a security review with fuzz, invariant and mainnet fork tests. No independent audit has been done, and order caps stay small.',
  tokenTag: 'Not launched',
  tokenBody: PROTOTYPE_COPY.tokenBody,
  footerFine: 'Live on Robinhood Chain mainnet. Payments settle in USDG through the EQUIP escrow contract.',
  footerDemoDisclosure: 'EQUIP is live on Robinhood Chain mainnet. Payments use real USDG, order caps stay small, and the contracts have not been independently audited.',
  versionLabel: 'Mainnet.',
  demoData: false,
  environment: 'mainnet',
};

function resolve(): ReleaseCopy {
  const { releaseStatus: r, auditStatus: a, tokenStatus: t, dataMode: d } = publicConfig;
  if (r === 'prototype' && a === 'not-audited' && t === 'not-launched' && d === 'mock') return PROTOTYPE_COPY;
  if (r === 'testnet' && a === 'not-audited' && t === 'not-launched' && d === 'testnet') return TESTNET_COPY;
  if (r === 'limited-mainnet' && a === 'not-audited' && t === 'not-launched' && d === 'live') return LIMITED_MAINNET_COPY;
  throw new Error(
    `No approved status copy for release=${r}, audit=${a}, token=${t}, data=${d}. ` +
    'Add PM-approved copy to src/lib/release-status.ts before enabling this configuration.',
  );
}

export const releaseCopy: ReleaseCopy = resolve();
export const flags = {
  marketplaceIndexable: publicConfig.marketplaceIndexable && !releaseCopy.demoData,
  maintenance: publicConfig.maintenance,
  gpiShare: publicConfig.gpiShare,
} as const;
