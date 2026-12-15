/**
 * Network-specific copy for the API-backed modes. `testnet` keeps the approved Phase 3 candidate wording
 * (mock tokens, simulated GPUs). `live` is the MAINNET wording (Robinhood Chain 4663, real USDG). The app
 * module carries no audit wording, like the landing page (developer decision 2026-12-09); it never claims an audit. One source, so mainnet never shows testnet text and vice versa.
 */
import { publicConfig } from '@/lib/public-config';

export const isMainnet = publicConfig.dataMode === 'live';

interface NetCopy {
  shellChip: string; shellNote: string; modeTag: string; modeChips: readonly string[]; modeNote: string;
  connectNote: string; signedInNote: string; signedInToast: string; insufficientGas: string; marketplaceLead: string;
  instancesLead: string; instancesEmpty: string; txLabel: string; historyLead: string; historyCaption: string;
  creditDisabled: string; usdg: string; payUsdg: readonly [string, string]; payStock: readonly [string, string];
  payCredit: string; payCreditOn: string; payCreditChecking: string; payCreditOffTag: string; stockSold: string; direct: string; feeNote: string; venueNote: string; confirmed: string;
  checkoutFine: (chain: string) => string;
}

const TESTNET: NetCopy = {
  shellChip: 'Testnet',
  shellNote: 'Test network with mock tokens. GPU instances are simulated and give no real GPU access.',
  modeTag: 'Testnet · mock tokens',
  modeChips: ['Testnet', 'Mock tokens', 'Simulated GPU'],
  modeNote: 'Tokens have no value and instances are simulated: no real GPU access is provided.',
  connectNote: 'This is a testnet build: use a test wallet with test funds only.',
  signedInNote: 'Balances here are test assets with no value.',
  signedInToast: 'Testnet session started. Tokens are mock assets.',
  insufficientGas: 'Your wallet does not have enough test ETH to pay network fees.',
  marketplaceLead: 'GPU instances priced per GPU-hour in test USDG. Listings come from the EQUIP test API; supply is simulated and prices are test fixtures.',
  instancesLead: 'Orders and instances on the test network. Instances are simulated; escrow state comes from the chain.',
  instancesEmpty: 'Configure a GPU in the marketplace to create a testnet order.',
  txLabel: 'Testnet transaction',
  historyLead: 'Orders, escrow releases and refunds on the test network, in mock USDG.',
  historyCaption: 'Testnet transaction history',
  creditDisabled: 'Borrowing is not part of the initial testnet.',
  usdg: 'mock USDG',
  payUsdg: ['USDG (mock)', 'Pay the listed price in mock USDG. No swap.'],
  payStock: ['AI stocks (mock)', 'Swap a mock stock token into USDG in the same transaction.'],
  payCredit: 'Borrowing is not available in this testnet build.',
  payCreditOn: 'Borrow mock USDG against a mock stock token, then pay.',
  payCreditChecking: 'Checking whether credit is available…',
  payCreditOffTag: 'Preview only',
  stockSold: 'Paying with a stock token swaps it to USDG. You will no longer hold the tokens you spend. On this testnet the token and the swap venue are mocks with no value; quotes are not 0x quotes. Refunds are always in USDG.',
  direct: 'Mock USDG moves from your wallet into the escrow contract after an exact approval. Unused time is refunded in USDG.',
  feeNote: ' (testnet fixture value)',
  venueNote: ' · mock venue',
  confirmed: 'Provisioning starts on a simulated GPU provider. No real GPU is created.',
  checkoutFine: (chain: string) => `Testnet only. Payments use mock tokens with no value on ${chain}. GPU instances are simulated and provide no real GPU access.`,
};

const MAINNET: NetCopy = {
  shellChip: 'Mainnet',
  shellNote: 'Live on Robinhood Chain mainnet. Payments use real USDG.',
  modeTag: 'Mainnet',
  modeChips: ['Mainnet', 'Live'],
  modeNote: 'Payments use real USDG.',
  connectNote: 'EQUIP is live on Robinhood Chain mainnet: payments use real USDG.',
  signedInNote: 'Balances are real assets on Robinhood Chain mainnet.',
  signedInToast: 'Session started on Robinhood Chain mainnet.',
  insufficientGas: 'Your wallet does not have enough ETH to pay network fees.',
  marketplaceLead: 'GPU instances priced per GPU-hour in USDG from curated providers. Availability comes from the provider and can change before you pay.',
  instancesLead: 'Orders and instances on Robinhood Chain mainnet. Escrow state comes from the chain.',
  instancesEmpty: 'Configure a GPU in the marketplace to create an order.',
  txLabel: 'Mainnet transaction',
  historyLead: 'Orders, escrow releases and refunds on Robinhood Chain mainnet, in USDG.',
  historyCaption: 'Transaction history',
  creditDisabled: 'Borrowing is not available right now.',
  usdg: 'USDG',
  payUsdg: ['USDG', 'Pay the listed price in USDG. No swap.'],
  payStock: ['AI stocks', 'Pay with your stock tokens. They are sold for USDG when you pay.'],
  payCredit: 'Borrowing is not available right now.',
  payCreditOn: 'Borrow USDG on Morpho against your stock tokens, then pay.',
  payCreditChecking: 'Checking whether credit is available…',
  payCreditOffTag: 'Not available',
  stockSold: 'Paying with a stock token swaps it to USDG. You will no longer hold the tokens you spend. Refunds are always in USDG.',
  direct: 'USDG moves from your wallet into the escrow contract after an exact approval. Unused time is refunded in USDG.',
  feeNote: '',
  venueNote: '',
  confirmed: 'Provisioning starts with the provider.',
  checkoutFine: (chain: string) => `Live on mainnet. Payments use real USDG on ${chain}.`,
};

export const netCopy = isMainnet ? MAINNET : TESTNET;
