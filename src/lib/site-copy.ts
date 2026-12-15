/**
 * Site copy that depends on the release state. `mock` and `testnet` keep the approved prototype wording
 * unchanged; `live` (limited mainnet on Robinhood Chain 4663, OQ-69) states only verifiable facts: core contracts
 * deployed, real USDG, small caps, not independently audited, $EQUIP not launched. Pending PM review.
 */
import { publicConfig } from './public-config';

export const isMainnetSite = publicConfig.dataMode === 'live';

const PROTOTYPE = {
  noscript: 'The landing page works without JavaScript. The calculators and the application prototype need JavaScript enabled.',
  privacyIntro: 'This prototype runs on demo data. It does not connect to a wallet, does not ask for an account and does not set advertising or analytics cookies.',
  termsStatus: 'This is a design prototype. Every listing, price, balance and transaction shown is demo data, and nothing here executes a blockchain transaction.',
  docsStatusTitle: 'Prototype.',
  docsStatusBody: 'This documentation describes an intended design. Parameters are illustrative and nothing has been deployed or audited.',
  escrowPeriod: 'hourly in this prototype',
  feesIntro: 'These are initial proposals and have not been finalised.',
  feeMarketplace: '5 to 10% of order value',
  feesFoot: 'This prototype uses a 7.5% marketplace fee, a 0.30% swap spread and an 8.4% variable borrow rate purely as placeholders.',
  risksFoot: 'Nothing in this prototype is investment, legal or tax advice.',
  jurisdictionsFoot: "EQUIP is intended to geofence access and to require a jurisdiction statement when a wallet connects, following the issuer's current restricted list. The demo wallet modal in this prototype shows where that statement would appear.",
  faqLive: 'Not yet. This is a design prototype running on demo data; nothing on this page signs or broadcasts a transaction.',
  architectureFine: 'Intended architecture. Nothing shown here is deployed or audited, and this prototype does not execute any of these steps.',
  tokenChannels: 'Launch details will be published through official EQUIP channels only. None are linked from this prototype.',
  closingCta: 'Browse the compute, or find your GPU Power Index first. No wallet is needed to look around, and this prototype runs entirely on demo data.',
  gpiCardFine: 'EQUIP is a design prototype. The two figures are different things and are never added together.',
  jsonLdDescription: 'Design prototype of a proposed GPU compute marketplace on Robinhood Chain that accepts tokenized AI equities, USDG and collateral-backed credit.',
  marketplaceMeta: null as string | null,
  checkoutMeta: 'Configure a GPU rental and review the order summary. Simulated checkout on demo data.',
  landingDescription: 'EQUIP is a proposed GPU compute marketplace on Robinhood Chain. Explore GPU rentals paid with tokenized AI equities, USDG payments, collateral-backed credit and your GPU Power Index in this demo prototype.',
  ogDescription: 'AI equity in, GPU power out. A proposed GPU rental marketplace on Robinhood Chain that accepts tokenized AI equities, USDG and collateral-backed credit. Demo prototype.',
  xDescription: 'AI equity in, GPU power out. Explore GPU rentals, USDG payments, GPU on Credit and your GPU Power Index. Demo prototype.',
  gatesNow: 0,
  gates: [
    ['Design prototype', 'What you are using now. Demo data, no contracts.'],
    ['Testnet', 'Marketplace, escrow, payment router and dashboard running end to end.'],
    ['Independent audit', 'Escrow, router and credit adapter reviewed before any mainnet release.'],
    ['Limited mainnet', 'Small order caps and an allowlist of early users.'],
    ['$EQUIP', 'A fixed-supply token on Robinhood Chain, only once limited mainnet is stable.'],
  ] as ReadonlyArray<readonly [title: string, body: string, link?: readonly [href: string, label: string]]>,
};

const MAINNET: typeof PROTOTYPE = {
  noscript: 'The landing page works without JavaScript. The calculators and the application need JavaScript enabled.',
  privacyIntro: 'When you connect a wallet, EQUIP stores your wallet address, a session in an essential cookie, and your jurisdiction statement with a country code. It does not set advertising or analytics cookies.',
  termsStatus: 'EQUIP is live on Robinhood Chain mainnet with small order caps. Payments use real USDG, transactions you sign are final on-chain, and the contracts passed a security review but have not been independently audited.',
  docsStatusTitle: 'Live on mainnet.',
  docsStatusBody: 'The escrow, payment router and provider registry contracts are deployed on Robinhood Chain mainnet with small order caps. They passed a security review and have not been independently audited. Stock-token payment is active through the payment router. Credit borrows USDG on Morpho directly from your wallet; EQUIP holds no collateral and no debt.',
  escrowPeriod: 'hourly',
  feesIntro: 'The marketplace fee is the only EQUIP fee. Paying with a stock token adds the swap price impact, capped by your slippage limit. Borrowing on Morpho adds the variable interest of the market, which goes to Morpho lenders, not to EQUIP.',
  feeMarketplace: '8% of order value, set on-chain',
  feesFoot: 'The marketplace fee can only change through the governance timelock, which has a 48-hour delay.',
  risksFoot: 'Nothing on this site is investment, legal or tax advice.',
  jurisdictionsFoot: "EQUIP requires a jurisdiction statement when a wallet connects and is designed to geofence access, following the issuer's current restricted list.",
  faqLive: 'Partly. The core contracts are live on Robinhood Chain mainnet with small order caps. They passed a security review and have not been independently audited. $EQUIP has not launched.',
  architectureFine: 'The escrow, payment router and provider registry are deployed on Robinhood Chain mainnet, security reviewed and not independently audited. Credit uses Morpho directly from your wallet; EQUIP deploys no credit contract.',
  tokenChannels: 'Launch details will be published through official EQUIP channels only. None are linked from this site.',
  closingCta: 'Browse the compute, or find your GPU Power Index first. No wallet is needed to look around.',
  gpiCardFine: 'The two figures are different things and are never added together.',
  jsonLdDescription: 'GPU compute marketplace on Robinhood Chain with USDG escrow settlement, live on mainnet.',
  marketplaceMeta: 'Rent GPU instances from curated providers, priced per GPU-hour in USDG and settled through an on-chain escrow on Robinhood Chain.',
  checkoutMeta: 'Configure a GPU rental, review the order summary and pay in USDG through the EQUIP escrow on Robinhood Chain.',
  landingDescription: 'EQUIP is a GPU compute marketplace live on Robinhood Chain mainnet. Rent GPU instances priced in USDG, settled through an on-chain escrow, and check your GPU Power Index.',
  ogDescription: 'AI equity in, GPU power out. A GPU rental marketplace on Robinhood Chain with USDG escrow settlement, live on mainnet.',
  xDescription: 'AI equity in, GPU power out. GPU rentals with USDG escrow settlement, live on Robinhood Chain mainnet.',
  gatesNow: 4,
  gates: [
    ['Design prototype', 'Interface and flows designed on demo data.'],
    ['Testnet', 'Marketplace, escrow, payment router and dashboard run end to end on Robinhood Chain testnet.', ['/docs/contracts#testnet', 'Testnet contracts']],
    ['Security review', 'Contracts, deployment scripts and governance reviewed line by line. 125 tests with fuzzing, invariants and 100% coverage, rehearsed on a mainnet fork.', ['/docs/contracts#security-review', 'Review details']],
    ['Mainnet launch', 'Core contracts on Robinhood Chain mainnet with small order caps. Not independently audited.', ['/docs/contracts#mainnet', 'Mainnet contracts']],
    ['Wider release', 'Stock-token payment and credit are live on mainnet. Order caps stay small.'],
    ['$EQUIP', 'A fixed-supply token on Robinhood Chain, only once mainnet operations are stable.'],
  ],
};

export const siteCopy = isMainnetSite ? MAINNET : PROTOTYPE;
