'use client';
/**
 * Demo wallet (prototype "Wallet" block). Simulated only: no wallet, network or signature is
 * involved. The real wallet dialog (NC-01, wagmi connectors) replaces this in Phase 3 behind the
 * same `useWalletDialog` entry point.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { isLiveData } from '@/lib/public-config';
import { formatAmount2, formatToken, formatUsd, tokenValueUsd } from '@equip-gpu/shared';
import { useModal } from '@/components/overlays/modal';
import { useToast } from '@/components/overlays/toast';
import { IconTick } from '@/components/primitives/icons';
import { useAccount, useMarket, useServices } from '@/services/context';

function ConnectBody({ onConnected }: { onConnected: () => void }): ReactNode {
  const { account } = useServices();
  const snap = useAccount();
  const modal = useModal();
  const [ok, setOk] = useState(false);
  return (
    <>
      <p className="micro">Demo wallet</p>
      <h2 id="modal-title">Connect a simulated wallet</h2>
      <p>This prototype never connects to a real wallet or network. A demo account with sample balances stands in so you can try each flow.</p>
      <div className="modal__stack">
        <div className="wopt">
          <span className="wopt__i" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="22" height="22" fill="none"><path d="M14 2 26 8.5 14 15 2 8.5 14 2Z" stroke="#9FC5DF" strokeWidth="1.4" /><path d="M2 14 14 20.5 26 14" stroke="#FBFBF9" strokeWidth="1.4" /><path d="M2 19.5 14 26 26 19.5" stroke="#467AA2" strokeWidth="1.4" /></svg>
          </span>
          <div><b>Demo wallet</b><small>{snap.wallet.address} · sample balances</small></div>
          <span className="chip chip--warn"><i></i>Simulated</span>
        </div>
        <label className="check">
          <input type="checkbox" id="w-juris" data-autofocus checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <i aria-hidden="true"><IconTick /></i>
          <span>I confirm I am not a US person and do not reside in a restricted jurisdiction. In production this statement sits alongside an IP geofence.</span>
        </label>
      </div>
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={modal.close}>Cancel</button>
        <button className="btn btn--plain btn--primary" type="button" id="w-connect" disabled={!ok} onClick={() => { account.connect(true); modal.close(); onConnected(); }}>Connect demo wallet</button>
      </div>
    </>
  );
}

function DetailsBody({ onDisconnect }: { onDisconnect: () => void }): ReactNode {
  const snap = useAccount();
  const market = useMarket();
  const modal = useModal();
  const b = snap.wallet.balances;
  return (
    <>
      <p className="micro">Demo wallet · simulated</p>
      <h2 id="modal-title" className="mono">{snap.wallet.address}</h2>
      <p>Sample balances used by this prototype. They change as you simulate orders and refunds, and reset when the page reloads.</p>
      <dl className="rows" style={{ marginTop: 14 }}>
        {market.tokens.map((t) => (
          <div key={t.symbol}>
            <dt>{t.symbol} <span className="micro">AI stock token</span></dt>
            <dd>{formatToken(b.tokens[t.symbol] ?? 0n)}<small>{formatUsd(tokenValueUsd(b.tokens[t.symbol] ?? 0n, t.priceUsd))} at demo price</small></dd>
          </div>
        ))}
        <div><dt>USDG</dt><dd>{formatAmount2(b.usdg)}</dd></div>
      </dl>
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={onDisconnect}>Disconnect</button>
        <Link className="btn btn--plain btn--primary" href="/dashboard" onClick={modal.close} data-autofocus>Open dashboard</Link>
      </div>
    </>
  );
}

/** Opens the connect dialog, or the details dialog when already connected. */
export function useWalletDialog(): (then?: () => void) => void {
  const modal = useModal();
  const toast = useToast();
  const { account } = useServices();
  return useCallback((then?: () => void) => {
    if (account.getSnapshot().wallet.connected) {
      modal.open(<DetailsBody onDisconnect={() => {
        account.disconnect();
        modal.close();
        toast('Demo wallet disconnected', 'Simulated session ended.', 'info');
      }} />);
      return;
    }
    modal.open(<ConnectBody onConnected={() => {
      toast('Demo wallet connected', 'Simulated balances loaded. No real connection was made.', 'ok');
      then?.();
    }} />);
  }, [account, modal, toast]);
}

/** Testnet/live wallet button (NC-01), loaded only outside mock mode. */
const LiveWalletButton = dynamic(() => import('@/live/ui').then((m) => m.LiveWalletButton), {
  loading: () => <button className="btn btn--sm btn--plain btn--ghost" type="button" disabled>Connect wallet</button>,
});

/** Wallet button: the real wallet flow in testnet mode, otherwise the demo wallet. */
export function WalletButton({ className }: { className: string }): ReactNode {
  return isLiveData ? <LiveWalletButton className={className} /> : <DemoWalletButton className={className} />;
}

/** Demo wallet button: "Connect wallet", or the demo address once connected. */
function DemoWalletButton({ className }: { className: string }): ReactNode {
  const snap = useAccount();
  const open = useWalletDialog();
  const c = snap.wallet.connected;
  return (
    <button
      className={`${className}${c ? ' mono' : ''}`}
      type="button"
      data-wallet-btn=""
      aria-label={c ? `${snap.wallet.address}, demo wallet connected. Open wallet details` : undefined}
      onClick={() => open()}
    >
      {c ? snap.wallet.address : 'Connect wallet'}
    </button>
  );
}
