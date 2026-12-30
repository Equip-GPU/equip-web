/**
 * FAQ content, verbatim from the approved HTML. Single source for the visible accordion and the
 * FAQPage JSON-LD, so structured data always matches visible content (FR-LND-06, FR-SEO-06).
 */
import { siteCopy } from '@/lib/site-copy';
export interface FaqItem { q: string; a: readonly string[] }

export const FAQ: readonly FaqItem[] = [
  {
    "q": "How private is it?",
    "a": [
      "EQUIP does not receive your prompts, outputs, or private SSH keys. Your instance runs on hardware operated by a compute provider, so you are also trusting that provider. Payments settle on-chain and are publicly visible."
    ]
  },
  {
    "q": "What does private inference mean here?",
    "a": [
      "You rent a GPU instance and run an open-weight model on it yourself. EQUIP does not host the model or offer an inference API today."
    ]
  },
  {
    "q": "What can I pay with?",
    "a": [
      "Three options: AI stock tokens, which are swapped to USDG inside the same transaction; USDG directly; or credit borrowed against stock-token collateral through an external lending protocol.",
      "Whichever you choose, the provider is paid in USDG from escrow."
    ]
  },
  {
    "q": "What happens to my stock tokens when I pay with them?",
    "a": [
      "They are swapped, which means sold, for USDG. You no longer hold the tokens you spend, and you give up any future price movement on them.",
      "You set a slippage limit before signing. Any unused tokens or USDG are returned in the same transaction. A swap may be a taxable event; that is your responsibility to check."
    ]
  },
  {
    "q": "Does holding a stock token make me a shareholder?",
    "a": [
      "No. Stock tokens are issued by a third party and do not confer ownership of the underlying shares. EQUIP does not issue them and is not affiliated with the companies they reference."
    ]
  },
  {
    "q": "How does GPU on credit work?",
    "a": [
      "Your stock tokens sit as collateral in Morpho, an external lending protocol. You borrow USDG from it into your own wallet, then pay for the order with that USDG in a separate step. If the payment step fails, the debt stays.",
      "EQUIP does not run a lending pool. Interest, repayment and liquidation are governed entirely by the lending protocol. If your health factor falls below 1.00, your collateral can be liquidated."
    ]
  },
  {
    "q": "What am I actually renting?",
    "a": [
      "A GPU instance from a curated provider, priced per GPU-hour, with root SSH access. You add your SSH public key at checkout; once the order is escrowed, a provisioner starts the instance with that key and the app shows the SSH command. EQUIP never sees your private key.",
      "EQUIP does not own or operate the hardware. It is the payment, credit and escrow layer."
    ]
  },
  {
    "q": "What is the GPU Power Index?",
    "a": [
      "A way to read a dollar amount as GPU-hours. Wallet GPI is the value of your stock tokens divided by the hourly price of a reference GPU. Credit GPI is your remaining borrowing capacity divided by the same price.",
      "Both are estimates. They exclude swap spread, slippage, interest and fees. They are also two different things, so they are never added together."
    ]
  },
  {
    "q": "What if I stop early, or the instance fails?",
    "a": [
      "Escrow works out the hours that have elapsed, pays the provider for those, and returns the rest to you in USDG. For orders paid on credit the refund also returns to your wallet; you repay the loan yourself, from the dashboard or on the lending protocol.",
      "If the provider rejects the order or the instance is not reachable in time, the order is cancelled automatically with a full refund. If you believe you were charged for time that was not delivered, you can open a dispute inside the dispute window."
    ]
  },
  {
    "q": "What are the main risks?",
    "a": [
      "Smart-contract risk: the contracts have not been audited. Swap risk: the price you get can move within your slippage limit. Credit risk: borrowing costs interest and collateral can be liquidated. Provider risk: an instance can fail or underperform. Regulatory risk: stock tokens are restricted in a number of jurisdictions.",
      "Nothing here is investment, legal or tax advice."
    ]
  },
  {
    "q": "Is this live, and who can use it?",
    "a": [
      siteCopy.faqLive,
      "Stock tokens are not available to US persons and are restricted elsewhere, including Canada, the United Kingdom and Switzerland. EQUIP is intended to be geofenced in line with those restrictions."
    ]
  },
  {
    "q": "Is there a $EQUIP token I can buy?",
    "a": [
      "No. $EQUIP has not launched. There is no contract address, sale or listing, and this page links to none.",
      "The plan is to launch only once mainnet operations are stable. Proposed uses are marketplace fee discounts, priority access to scarce GPUs and governance of non-critical parameters. It is not needed to rent compute and carries no promise of returns."
    ]
  }
];
