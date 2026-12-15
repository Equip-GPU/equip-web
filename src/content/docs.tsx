/**
 * Documentation content, verbatim from the approved prototype's docs view (`#/docs`).
 * Each section renders on `/docs` (full document) and on its own route `/docs/<id>`.
 * Descriptions are page meta descriptions written from the visible section content.
 */
import type { ReactNode } from 'react';
import { IconWarn } from '@/components/primitives/icons';
import { isMainnetSite, siteCopy } from '@/lib/site-copy';
import { addressUrl, MAINNET_CONTRACTS, TESTNET_CONTRACTS, type Network } from './contracts';

export interface DocSection { id: string; toc: string; title: string; description: string; body: () => ReactNode }

const overview: DocSection = {
  id: 'overview',
  toc: 'Overview',
  title: 'How EQUIP works',
  description: 'How EQUIP works: a GPU marketplace on Robinhood Chain that accepts tokenized AI equities, USDG and collateral-backed credit, with USDG escrow released per hour.',
  body: () => (
    <>
      <p>EQUIP is a GPU marketplace on Robinhood Chain that accepts tokenized AI equities as payment and as collateral. You choose a GPU, a duration and a way to pay. USDG for the order is placed in escrow, a provisioner starts your instance with the provider, and escrow releases payment to the provider for each hour that elapses.</p>
      <p>EQUIP does not run its own lending pool, does not issue stock tokens, and does not own or operate data centres. It is the marketplace, payment and escrow layer.</p>
      <div className="callout callout--warn">
        <IconWarn />
        <span>
          <strong>{siteCopy.docsStatusTitle}</strong>
          {' '}{siteCopy.docsStatusBody}
        </span>
      </div>
    </>
  ),
};

const payments: DocSection = {
  id: 'payments',
  toc: 'Payment paths',
  title: 'Three ways to pay',
  description: 'Three ways to pay for GPU compute on EQUIP: swap AI stock tokens to USDG, pay in USDG directly, or borrow against stock-token collateral.',
  body: () => (
    <>
      <h3>Pay with AI stocks</h3>
      <p>You sign one transaction. A pay router pulls the stock token, swaps it to USDG through a whitelisted route, and creates the escrow order. The swap must return at least the order price or the transaction reverts. Leftover tokens and USDG are returned to you. The tokens you spend are sold.</p>
      <h3>Pay with USDG</h3>
      <p>USDG moves from your wallet straight into escrow. No swap, no slippage.</p>
      <h3>GPU on credit</h3>
      <p>Your stock tokens are collateral in Morpho, an external lending protocol. In step 1 you borrow USDG from Morpho into your own wallet; in step 2 you pay for the order with that USDG, as with a direct payment. The steps are separate transactions: if step 2 fails or you stop, the debt stays. EQUIP never holds your collateral or debt and asks for no authorization over them. Repayment, interest and liquidation are governed by the lending protocol. The EQUIP dashboard shows your health factor and lets you repay the debt and withdraw the collateral from your own wallet.</p>
    </>
  ),
};

const gpi: DocSection = {
  id: 'gpi',
  toc: 'GPU Power Index',
  title: 'Reading value as compute',
  description: 'How the GPU Power Index converts a portfolio value or borrowing capacity into hours on a reference GPU, and why wallet and credit GPI are never added.',
  body: () => (
    <>
      <p>GPI expresses a dollar amount as hours on a reference GPU: an H100 80GB at the cheapest active listing when one is listed, otherwise the cheapest active listing with the most VRAM.</p>
      <pre>{'GPI_wallet = Σ (token balance × token price) ÷ reference price per GPU-hour\nGPI_credit = remaining borrowing capacity (USDG) ÷ reference price per GPU-hour'}</pre>
      <p>Wallet GPI is purchasing power: what you could buy if you swapped tokens. Credit GPI is borrowing capacity: what you could rent with a loan. They are shown separately and never summed. Both are estimates that exclude swap spread, slippage, interest and fees.</p>
    </>
  ),
};

const escrow: DocSection = {
  id: 'escrow',
  toc: 'Escrow & refunds',
  title: 'When money moves',
  description: isMainnetSite
    ? 'When money moves: hourly billing, early stops, automatic refunds, the 24-hour dispute window and payouts in the EQUIP escrow on Robinhood Chain.'
    : 'When money moves: hourly escrow releases, early stops, start timeouts, refunds and disputes in the proposed EQUIP escrow design.',
  body: () => (
    <>
      <ul className="bul">
        <li>Funds are released to the provider for each elapsed period ({siteCopy.escrowPeriod}), counted from the moment the instance is confirmed as started.</li>
        <li>If you stop early, or the instance fails health checks, escrow pays the provider for the time used and refunds the rest in USDG.{isMainnetSite ? ' Every started hour counts as a full hour.' : ''}</li>
        {isMainnetSite ? (
          <li>If the provider rejects the order, or the instance is not reachable within 15 minutes, EQUIP cancels the order automatically and refunds it in full. If an order is never started within the 30-minute start timeout, you can also cancel it yourself for a full refund.</li>
        ) : (
          <li>If the instance is not started within the start timeout, you can cancel for a full refund.</li>
        )}
        <li>For orders paid on credit, the refund returns to your wallet in USDG. You repay the loan yourself, from the dashboard or on the lending protocol.</li>
        <li>You can open a dispute inside the dispute window. Further releases pause. In v1 an admin multisig resolves disputes using provider health logs.</li>
        {isMainnetSite ? <li>Payment for the hours used is final for the provider only after the 24-hour dispute window that follows the end of the order.</li> : null}
      </ul>
    </>
  ),
};

function ContractTable({ n }: { n: Network }): ReactNode {
  return (
    <table className="tbl">
      <thead><tr>
          <th scope="col">Contract</th>
          <th scope="col">Address</th>
          <th scope="col">Role</th>
        </tr></thead>
      <tbody>
        {n.rows.map((r) => (
          <tr key={r.name}>
            <td data-l="Contract">{r.name}</td>
            <td data-l="Address"><a className="ulink" href={addressUrl(n, r.address)} target="_blank" rel="noopener noreferrer" style={{ fontFamily: 'var(--font-mono)', fontSize: '.8125rem', overflowWrap: 'anywhere' }}>{r.address}</a></td>
            <td data-l="Role">{r.role}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const contracts: DocSection = {
  id: 'contracts',
  toc: 'Contracts & security',
  title: 'Contracts and security review',
  description: 'EQUIP contract addresses on Robinhood Chain mainnet and testnet, with explorer links, and the security review behind the mainnet release.',
  body: () => (
    <>
      <p>Every address below links to the block explorer, where the verified source code, roles and transactions can be checked.</p>
      <h3 id="mainnet">{MAINNET_CONTRACTS.label} (chain {MAINNET_CONTRACTS.chainId})</h3>
      <ContractTable n={MAINNET_CONTRACTS} />
      <h3 id="testnet">{TESTNET_CONTRACTS.label} (chain {TESTNET_CONTRACTS.chainId})</h3>
      <p>The full marketplace, escrow, payment router and dashboard ran end to end here before mainnet, with test tokens that have no value.</p>
      <ContractTable n={TESTNET_CONTRACTS} />
      <h3 id="security-review">Security review</h3>
      <p>Before the mainnet release, the escrow, payment router and provider registry went through a security review:</p>
      <ul className="bul">
        <li><span>Line-by-line review of the contracts, the deployment scripts and the governance setup.</span></li>
        <li><span>125 contract tests, including fuzzing with 5,000 runs per property and invariant testing at 512 runs of depth 128.</span></li>
        <li><span>100% line and branch coverage on the escrow, payment router and provider registry.</span></li>
        <li><span>The full order lifecycle, refunds, disputes and the emergency pause rehearsed against the deployed contracts on a fork of Robinhood Chain mainnet.</span></li>
        <li><span>Every finding was fixed or accepted with a documented mitigation. No critical or high-severity issue is open.</span></li>
      </ul>
      <p>The contracts have not been independently audited. Order caps stay small: 150 USDG per order and 300 USDG per wallet per day, enforced on-chain. Admin changes go through a multisig and a 48-hour timelock, and each contract can be paused.</p>
    </>
  ),
};

const fees: DocSection = {
  id: 'fees',
  toc: 'Fees',
  title: 'What it costs',
  description: isMainnetSite
    ? 'EQUIP fees: an 8% marketplace fee set on-chain and deducted from the provider payout, swap costs passed through, and credit interest set by Morpho.'
    : 'Proposed EQUIP fees: marketplace fee deducted from the provider payout, swap costs passed through, and credit interest set by the lending protocol.',
  body: () => (
    <>
      <p>{siteCopy.feesIntro}</p>
      <table className="tbl">
        <thead><tr>
            <th scope="col">Fee</th>
            <th scope="col">{isMainnetSite ? 'Amount' : 'Proposed'}</th>
            <th scope="col">Borne by</th>
          </tr></thead>
        <tbody>
          <tr>
            <td data-l="Fee">Marketplace fee</td>
            <td data-l={isMainnetSite ? 'Amount' : 'Proposed'}>{siteCopy.feeMarketplace}</td>
            <td data-l="Borne by">Deducted from the provider's payout</td>
          </tr>
          <tr>
            <td data-l="Fee">Swap cost</td>
            <td data-l={isMainnetSite ? 'Amount' : 'Proposed'}>DEX spread plus aggregator fee</td>
            <td data-l="Borne by">Passed through to the user</td>
          </tr>
          <tr>
            <td data-l="Fee">Credit cost</td>
            <td data-l={isMainnetSite ? 'Amount' : 'Proposed'}>Interest set by the lending protocol</td>
            <td data-l="Borne by">The borrower. Not EQUIP revenue</td>
          </tr>
        </tbody>
      </table>
      <p>{siteCopy.feesFoot}</p>
    </>
  ),
};

const risks: DocSection = {
  id: 'risks',
  toc: 'Risks',
  title: 'What can go wrong',
  description: 'What can go wrong: smart-contract, swap, liquidation, interest, provider, regulatory and tax risks of using EQUIP.',
  body: () => (
    <>
      <ul className="bul">
        <li><span>
            <strong>Smart-contract risk.</strong>
            {' '}Contracts can contain bugs. No audit has been completed.
          </span></li>
        <li><span>
            <strong>Swap risk.</strong>
            {' '}The rate you receive can move within your slippage limit; thin liquidity widens it.
          </span></li>
        <li><span>
            <strong>Liquidation risk.</strong>
            {' '}On credit, a fall in collateral value can lead to liquidation by the lending protocol.
          </span></li>
        <li><span>
            <strong>Interest.</strong>
            {' '}Borrowed USDG accrues interest at a variable rate you do not control.
          </span></li>
        <li><span>
            <strong>Provider risk.</strong>
            {' '}Instances can fail or underperform. Refunds cover unused time, not the cost of interrupted work.
          </span></li>
        <li><span>
            <strong>Regulatory and tax.</strong>
            {' '}Stock tokens are restricted in several jurisdictions, and swapping them may be taxable.
          </span></li>
      </ul>
      <p>{siteCopy.risksFoot}</p>
    </>
  ),
};

const jurisdictions: DocSection = {
  id: 'jurisdictions',
  toc: 'Restricted jurisdictions',
  title: 'Who cannot use this',
  description: 'Who cannot use EQUIP: stock tokens are not available to US persons and are restricted in other jurisdictions.',
  body: () => (
    <>
      <p>Stock tokens are debt securities issued by a third-party issuer. They are not issued by the companies they reference and confer no shareholder rights. They are not available to US persons and are restricted in other jurisdictions, including Canada, the United Kingdom and Switzerland.</p>
      <p>{siteCopy.jurisdictionsFoot}</p>
    </>
  ),
};

const roadmap: DocSection = {
  id: 'roadmap',
  toc: 'Scope & roadmap',
  title: 'First release, and after',
  description: isMainnetSite ? 'What EQUIP offers on mainnet today, and planned features that are not available yet.' : 'EQUIP first release scope and planned features that are not available yet.',
  body: () => (
    <>
      <h3>{isMainnetSite ? 'Live now' : 'First release (MVP scope)'}</h3>
      <ul className="bul">
        <li>{isMainnetSite ? 'Marketplace with a curated provider (RunPod Secure Cloud)' : 'Marketplace with one or two curated providers'}</li>
        <li>{isMainnetSite ? 'Pay with AI stocks, pay with USDG, GPU on credit through Morpho' : 'Pay with AI stocks, pay with USDG, GPU on credit through one lending protocol'}</li>
        <li>Escrow with staged release and refunds</li>
        <li>Dashboard: GPI, instances, payment history, credit position</li>
      </ul>
      <h3>Planned, not available</h3>
      <ul className="bul">
        <li>Permissionless providers and provider staking</li>
        <li>Compute verification and hardware attestation</li>
        <li>Auto-renewal of rentals from credit</li>
        <li>Agent-managed compute and payments</li>
        <li>Pay-per-request inference API</li>
      </ul>
    </>
  ),
};

const glossary: DocSection = {
  id: 'glossary',
  toc: 'Glossary',
  title: 'Terms',
  description: 'Glossary of EQUIP terms: stock token, USDG, GPI, escrow, health factor and provisioner.',
  body: () => (
    <>
      <table className="tbl">
        <thead><tr>
            <th scope="col">Term</th>
            <th scope="col">Meaning</th>
          </tr></thead>
        <tbody>
          <tr>
            <td data-l="Term">Stock token</td>
            <td data-l="Meaning">An on-chain token referencing a share price, issued by a third party on Robinhood Chain.</td>
          </tr>
          <tr>
            <td data-l="Term">USDG</td>
            <td data-l="Meaning">The dollar stablecoin used as EQUIP's unit of account and settlement.</td>
          </tr>
          <tr>
            <td data-l="Term">GPI</td>
            <td data-l="Meaning">GPU Power Index: GPU-hours purchasable from a portfolio or from credit.</td>
          </tr>
          <tr>
            <td data-l="Term">Escrow</td>
            <td data-l="Meaning">A contract that holds funds until the service has been delivered.</td>
          </tr>
          <tr>
            <td data-l="Term">Health factor</td>
            <td data-l="Meaning">Safety ratio of a loan. Below 1.00 the position can be liquidated.</td>
          </tr>
          <tr>
            <td data-l="Term">Provisioner</td>
            <td data-l="Meaning">The off-chain service that starts and stops GPU instances.</td>
          </tr>
        </tbody>
      </table>
    </>
  ),
};

export const DOCS: readonly DocSection[] = [overview, payments, gpi, escrow, contracts, fees, risks, jurisdictions, roadmap, glossary];

export const docById = (id: string): DocSection | undefined => DOCS.find((d) => d.id === id);
