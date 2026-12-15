/** Copy for the protocol architecture board, verbatim from the approved prototype (`PATHS`). */
export type PathKey = 'stocks' | 'usdg' | 'credit';
export type NodeKey = 'wallet' | 'lane' | 'escrow' | 'prov';

const GPU_CAP = 'The provider is paid from escrow, hour by hour. You log in over SSH with your own key.';

export interface PathCopy {
  label: string;
  fig: 'tokens' | 'usdg';
  sum: { lead: string; text: string };
  caps: { wallet: string; escrow: string; gpu: string };
  steps: ReadonlyArray<readonly [string, NodeKey]>;
}

export const PATH_ORDER: readonly PathKey[] = ['stocks', 'usdg', 'credit'];
export const PATH_TAB_LABEL: Record<PathKey, string> = { stocks: 'Stock tokens', usdg: 'USDG', credit: 'Credit' };

export const PATHS: Record<PathKey, PathCopy> = {
  stocks: {
    label: 'stock tokens', fig: 'tokens',
    sum: { lead: 'Direct swap.', text: 'The stock tokens you spend are sold for USDG inside the checkout transaction. You no longer hold them, and the USDG goes straight into escrow.' },
    caps: { wallet: 'You pick a stock token and approve it for the amount of the order.', escrow: 'USDG for the full order is locked against your order ID.', gpu: GPU_CAP },
    steps: [
      ['Connect a wallet and confirm your jurisdiction.', 'wallet'],
      ['Choose a GPU and duration, then pick a stock token to pay with.', 'wallet'],
      ['EQUIP requests a swap quote and shows the token amount and your slippage limit.', 'lane'],
      ['You sign one transaction: the router pulls the token, swaps it to USDG and creates the escrow order.', 'escrow'],
      ['The provisioner sees the order and starts the instance with your SSH public key.', 'prov'],
      ['Escrow releases USDG to the provider for every hour the instance runs.', 'escrow'],
    ],
  },
  usdg: {
    label: 'USDG', fig: 'usdg',
    sum: { lead: 'Direct payment.', text: 'USDG moves from your wallet into escrow. Nothing is converted, so there is no swap spread and no slippage.' },
    caps: { wallet: 'You pay with USDG you already hold. Your stock tokens are not touched.', escrow: 'USDG for the full order is locked against your order ID.', gpu: GPU_CAP },
    steps: [
      ['Connect a wallet and confirm your jurisdiction.', 'wallet'],
      ['Choose a GPU and duration, then select USDG.', 'wallet'],
      ['You sign one transaction that moves USDG into escrow for the order.', 'escrow'],
      ['The provisioner starts the instance with your SSH public key.', 'prov'],
      ['Escrow releases hourly. Stop early and the unused remainder is refunded in USDG.', 'escrow'],
    ],
  },
  credit: {
    label: 'credit', fig: 'tokens',
    sum: { lead: 'Collateral-backed borrowing.', text: 'Your stock tokens stay deposited with an external lending protocol, which lends the USDG. You keep the exposure and take on debt, interest and liquidation risk. EQUIP is not the lender.' },
    caps: { wallet: 'Your tokens are deposited as collateral with the lending protocol. They are not sold.', escrow: 'You borrow USDG into your own wallet, then pay escrow with it in a second step.', gpu: GPU_CAP },
    steps: [
      ['Deposit stock tokens as collateral on Morpho, or use a position you already have.', 'wallet'],
      ['Your dashboard shows remaining borrowing capacity and credit GPI.', 'lane'],
      ['Choose a GPU and select Credit. EQUIP gets no authorization over your collateral or debt.', 'lane'],
      ['Step 1: you borrow USDG into your wallet. Step 2: you pay escrow with it. If step 2 fails, the debt stays.', 'escrow'],
      ['The instance starts and escrow releases hourly, as on every other path.', 'prov'],
      ['Repayment, interest and liquidation are handled on Morpho. You repay and withdraw from your own wallet on the dashboard; EQUIP displays your health factor.', 'lane'],
    ],
  },
};
