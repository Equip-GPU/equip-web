/**
 * Protocol security (landing section 9). Audit status comes from the release-status configuration.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { releaseCopy } from '@/lib/release-status';
import { EscrowSimulator } from './escrow-simulator';

export function SecuritySection(): ReactNode {
  return (
    <section className="sec security" id="security" aria-labelledby="security-h"><div className="wrap">
        <div className="grid sec__top">
          <RevealHeading as="h2" className="h-xl rv" id="security-h">Funds move only as compute is delivered.</RevealHeading>
          <div className="sec__status">
            <span className="tag tag--warn">{releaseCopy.auditTag}</span>
            <p>{releaseCopy.auditBody}</p>
          </div>
        </div>
        <div className="grid sec__g">
          <EscrowSimulator />
          <ol className="pillars" data-sc="">
            <li>
              <h3>Escrowed USDG</h3>
              <p>Payment is locked per order and released to the provider for each hour that has elapsed, never up front.</p>
            </li>
            <li>
              <h3>Transparent payments</h3>
              <p>{releaseCopy.environment === 'mainnet' ? 'Orders, releases and refunds emit on-chain events that anyone can read and reconcile on the block explorer.' : 'Orders, releases and refunds are designed to emit on-chain events that anyone can read and reconcile.'}</p>
            </li>
            <li>
              <h3>Refunds</h3>
              <p>Stop early and the unused hours return in USDG. If the provider cannot start the instance, the order is cancelled automatically with a full refund.</p>
            </li>
            <li>
              <h3>Provider monitoring</h3>
              <p>Health checks from the provider and from EQUIP's own monitor. Repeated failures stop the instance and trigger the refund path.</p>
            </li>
            <li>
              <h3>Dispute resolution</h3>
              <p>Opening a dispute inside the dispute window pauses further releases. In v1, disputes are resolved by an admin multisig using provider health logs. Automated verification is a later phase.</p>
            </li>
          </ol>
        </div>
        {releaseCopy.environment === 'mainnet' ? (
          <div className="planned planned--done">
            <h3 className="planned__h">Protections in place on mainnet.</h3>
            <ul>
              <li>Order caps per transaction and per day</li>
              <li>Per-contract emergency pause</li>
              <li>Admin keys behind multisig and timelock</li>
              <li>Security review with fuzz, invariant and mainnet fork tests</li>
              <li><Link className="ulink" href="/docs/contracts">Contract addresses and review details</Link></li>
            </ul>
          </div>
        ) : (
          <div className="planned">
            <h3 className="planned__h">Planned before mainnet. None of this is complete yet.</h3>
            <ul>
              <li>Independent audit of core contracts</li>
              <li>Public bug bounty</li>
              <li>Order caps per transaction and per day</li>
              <li>Per-contract emergency pause</li>
              <li>Admin keys behind multisig and timelock</li>
            </ul>
          </div>
        )}
      </div></section>
  );
}
