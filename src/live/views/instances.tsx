'use client';
/**
 * Testnet instances (Phase 3.12/3.14/3.16; testnet candidate UI NC-07, NC-09, NC-11). Instances
 * from the simulated provider show an honest "no access" state: there is no machine, host or SSH
 * endpoint, and nothing is fabricated. Stop, cancel and dispute build the contract call on the API
 * and the wallet sends it; the new state appears once EQUIP indexes it.
 */
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatUsdg } from '@equip-gpu/shared';
import { useModal } from '@/components/overlays/modal';
import { useToast } from '@/components/overlays/toast';
import { IconInfo, IconWarn } from '@/components/primitives/icons';
import { ApiError, api, newIdempotencyKey } from '../api';
import { ErrorBox, Loading, TxStatus, type TxPhase } from '../common';
import { instanceBucket, shortRef } from '../mappers';
import { useSession } from '../session';
import { sendCall, waitMined, walletErrorText, isUserRejection } from '../tx';
import { LiveGate } from '../ui';
import { wagmiConfig } from '../wagmi';
import { netCopy } from '@/live/net-copy';

type CallDto = Parameters<typeof sendCall>[1];

function AccessPanel({ orderId, providerMode }: { orderId: string; providerMode: 'mock' | 'sandbox' | 'live' }): ReactNode {
  const q = useQuery({ queryKey: ['user', 'access', orderId], queryFn: () => api.access(orderId), enabled: providerMode === 'live', retry: false });
  if (providerMode !== 'live') {
    return <div className="callout" data-access="simulated"><IconInfo /><span><strong>No access for simulated instances.</strong> This instance is run by a test provider that simulates the lifecycle. There is no machine, IP address or SSH endpoint to connect to.</span></div>;
  }
  if (q.isLoading) return <Loading label="Loading access details" rows={1} />;
  if (q.error) {
    const notReady = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 409);
    return notReady ? <p className="micro">Access details appear once the instance is running.</p> : <ErrorBox error={q.error} onRetry={() => void q.refetch()} />;
  }
  const a = q.data!;
  return <AccessDetails command={`ssh -p ${a.port} ${a.username}@${a.host}`} fingerprint={a.sshKeyFingerprint} />;
}

/** Minutes since `startedAt`, refreshed every 15 s, so the buyer can see when the first billed hour ends. */
function RunningTime({ startedAt, hours }: { startedAt: string; hours: number }): ReactNode {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  const start = new Date(startedAt);
  const mins = Math.max(0, Math.floor((now - start.getTime()) / 60_000));
  const used = mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`;
  const nextHour = new Date(start.getTime() + (Math.floor(mins / 60) + 1) * 3_600_000);
  const hm = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div data-runtime><dt>Running time</dt><dd>{used} of {hours} h<small>Since {hm(start)}. Billed per started hour; the next hour starts at {hm(nextHour)}.</small></dd></div>
  );
}

/** SSH command with a copy button (clipboard API, textarea fallback for browsers that block it). */
function AccessDetails({ command, fingerprint }: { command: string; fingerprint: string }): ReactNode {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = (): void => {
    const done = (): void => { setCopied(true); setTimeout(() => setCopied(false), 2000); toast('SSH command copied', 'Paste it in your terminal.', 'ok'); };
    const fail = (): void => toast('Copy is not available here', 'Your browser blocked clipboard access. Select the command and copy it manually.', 'warn');
    const legacy = (): void => {
      try {
        const ta = document.createElement('textarea');
        ta.value = command; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (ok) done(); else fail();
      } catch { fail(); }
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(command).then(done, legacy); else legacy();
  };
  return (
    <div className="cred lmono" data-access="live">
      <div className="cred__cmd">
        <code>{command}</code>
        <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={copy} aria-label="Copy SSH command">{copied ? 'Copied' : 'Copy'}</button>
      </div>
      Key fingerprint {fingerprint}. Use the private key that matches the public key you provided; EQUIP never has it.
    </div>
  );
}

function ActionDialog({ title, intro, load, onClose, report }: {
  title: string; intro: ReactNode; onClose: () => void;
  /** Order-level report of the submitted hash (advisory; the indexer is authoritative). */
  report?: { orderId: string; kind: 'stop' | 'cancel' | 'dispute' };
  load: () => Promise<{ call: CallDto; details?: ReactNode; blocked?: string | null }>;
}): ReactNode {
  const qc = useQueryClient();
  const [prepared, setPrepared] = useState<{ call: CallDto; details?: ReactNode; blocked?: string | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tx, setTx] = useState<{ phase: TxPhase; hash: string | null; error: string | null }>({ phase: 'idle', hash: null, error: null });
  return (
    <>
      <p className="micro">{netCopy.txLabel}</p>
      <h2 id="modal-title">{title}</h2>
      <p>{intro}</p>
      {prepared?.details}
      {prepared?.blocked ? <div className="callout callout--warn"><IconWarn /><span>{prepared.blocked}</span></div> : null}
      {err ? <div className="callout callout--bad" role="alert"><IconWarn /><span>{err}</span></div> : null}
      <TxStatus label={title} phase={tx.phase} hash={tx.hash} error={tx.error} />
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={onClose} data-autofocus>Close</button>
        {!prepared ? (
          <button className="btn btn--plain btn--primary" type="button" onClick={async () => {
            setErr(null);
            try { setPrepared(await load()); } catch (e) { setErr(e instanceof Error ? e.message : 'Could not prepare the transaction'); }
          }}>Review</button>
        ) : (
          <button className="btn btn--plain btn--danger" type="button" disabled={!!prepared.blocked || tx.phase === 'awaiting-signature' || tx.phase === 'submitted' || tx.phase === 'mined'} onClick={async () => {
            setTx({ phase: 'awaiting-signature', hash: null, error: null });
            try {
              const hash = await sendCall(wagmiConfig(), prepared.call);
              setTx({ phase: 'submitted', hash, error: null });
              if (report) { try { await api.reportOrderTx(report.orderId, report.kind, hash, newIdempotencyKey()); } catch { /* advisory only */ } }
              const st = await waitMined(wagmiConfig(), hash);
              setTx({ phase: st === 'success' ? 'mined' : 'reverted', hash, error: null });
              void qc.invalidateQueries({ queryKey: ['user'] });
            } catch (e) { setTx(isUserRejection(e) ? { phase: 'cancelled', hash: null, error: null } : { phase: 'failed', hash: null, error: walletErrorText(e) }); }
          }}>Sign and send</button>
        )}
      </div>
    </>
  );
}

function DisputeForm({ orderId, onClose }: { orderId: string; onClose: () => void }): ReactNode {
  const [reason, setReason] = useState('');
  const [ready, setReady] = useState<CallDto | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (ready) {
    return <ActionDialog title="Open dispute" intro="The dispute is recorded. Opening it on-chain freezes releases for this order until it is resolved." onClose={onClose} load={async () => ({ call: ready })} report={{ orderId, kind: 'dispute' }} />;
  }
  return (
    <>
      <p className="micro">Dispute · {shortRef(orderId)}</p>
      <h2 id="modal-title">Open a dispute</h2>
      <p>Describe what went wrong. A dispute freezes further releases to the provider until the dispute resolver decides; refunds can only come from funds not yet released.</p>
      <label className="lfield"><span>Reason</span><textarea value={reason} minLength={10} maxLength={2000} onChange={(e) => setReason(e.target.value)} /></label>
      {err ? <p className="err" role="alert">{err}</p> : null}
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={onClose}>Cancel</button>
        <button className="btn btn--plain btn--primary" type="button" disabled={busy || reason.trim().length < 10} onClick={async () => {
          setBusy(true); setErr(null);
          try { const r = await api.dispute(orderId, { reason: reason.trim() }, newIdempotencyKey()); setReady(r.call); } catch (e) { setErr(e instanceof Error ? e.message : 'Could not open the dispute'); } finally { setBusy(false); }
        }}>Continue</button>
      </div>
    </>
  );
}

export function LiveInstancesView(): ReactNode {
  const session = useSession();
  const modal = useModal();
  const inst = useQuery({ queryKey: ['user', 'instances'], queryFn: api.instances, enabled: session.authenticated, refetchInterval: 15_000 });
  const orders = useQuery({ queryKey: ['user', 'orders'], queryFn: api.orders, enabled: session.authenticated, refetchInterval: 15_000 });
  let body: ReactNode;
  if (session.resolving) body = <Loading label="Loading instances" />;
  else if (!session.authenticated) body = <LiveGate title="Connect your wallet to see your instances." />;
  else if (inst.isLoading || orders.isLoading) body = <Loading label="Loading instances" />;
  else if (inst.error || orders.error) body = <ErrorBox error={inst.error ?? orders.error} onRetry={() => { void inst.refetch(); void orders.refetch(); }} />;
  else {
    const byOrder = new Map((inst.data?.items ?? []).map((i) => [i.orderId, i]));
    const list = orders.data?.items ?? [];
    body = !list.length
      ? <div className="empty"><h2>No orders yet.</h2><p>{netCopy.instancesEmpty}</p><Link className="btn btn--sm btn--plain btn--primary" href="/marketplace">Open marketplace</Link></div>
      : (
        <div className="instlist">
          {list.map((o) => {
            const i = byOrder.get(o.orderId);
            const bucket = i ? instanceBucket(i.status) : null;
            const ended = ['Stopped', 'Completed', 'Cancelled', 'Resolved'].includes(o.status);
            return (
              <article key={o.orderId} className={`inst inst--live${ended ? ' is-stopped' : ''}`} data-order={o.orderId}>
                <div className="inst__id"><span className="micro">{shortRef(o.orderId)} · order #{o.onchainOrderId}</span><h2>{o.units} × {o.gpuModel ?? 'GPU'}<small>{o.regionCode ? `${o.regionCode} · ` : ''}{o.hours} h · {formatUsdg(BigInt(o.amount))} escrowed</small></h2></div>
                <dl className="rows">
                  <div><dt>Escrow</dt><dd>{o.status}<small>finality {o.finality}</small></dd></div>
                  <div><dt>Instance</dt><dd>{i ? `${i.status}${bucket ? ` (${bucket})` : ''}` : 'not requested yet'}<small>{i?.providerMode === 'live' ? 'Real provider' : 'Simulated GPU · no real access'}</small></dd></div>
                  {o.status === 'Active' && o.startedAt ? <RunningTime startedAt={o.startedAt} hours={o.hours} /> : null}
                  <div><dt>Released · refunded</dt><dd>{formatUsdg(BigInt(o.releasedTotal))} · {formatUsdg(BigInt(o.refundedTotal))}</dd></div>
                </dl>
                <div className="lacts">
                  {o.status === 'Active' ? <button className="btn btn--sm btn--plain btn--danger" type="button" onClick={() => modal.open(
                    <ActionDialog title="Stop instance" onClose={modal.close} report={{ orderId: o.orderId, kind: 'stop' }} intro="Stopping bills elapsed time rounded up to the started billing unit and refunds the rest in USDG." load={async () => {
                      const r = await api.stopCall(o.orderId);
                      return { call: r.call, details: <dl className="rows"><div><dt>Billed (projection)</dt><dd>{formatUsdg(BigInt(r.preview.billed))}</dd></div><div className="tot"><dt>Refund (projection)</dt><dd>{formatUsdg(BigInt(r.preview.refund))}</dd></div></dl> };
                    }} />)}>Stop</button> : null}
                  {o.status === 'Pending' ? <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={() => modal.open(
                    <ActionDialog title="Cancel order" onClose={modal.close} report={{ orderId: o.orderId, kind: 'cancel' }} intro="An order that has not started can be cancelled for a full refund once the start timeout has passed." load={async () => {
                      const r = await api.cancelCall(o.orderId);
                      return { call: r.call, blocked: r.eligible ? null : `Cancellation becomes available at ${new Date(r.eligibleAt).toLocaleString()}.` };
                    }} />)}>Cancel</button> : null}
                  {['Active', 'Stopped', 'Completed'].includes(o.status) && o.disputable !== false ? <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={() => modal.open(<DisputeForm orderId={o.orderId} onClose={modal.close} />)}>Dispute</button> : null}
                </div>
                {/* Access only while the instance can still be reached; a stopped or terminated pod has no machine behind it. */}
                {i && !ended && bucket !== 'stopped' && bucket !== 'failed' ? <div className="inst__access"><AccessPanel orderId={o.orderId} providerMode={i.providerMode} /></div> : null}
              </article>
            );
          })}
        </div>
      );
  }
  return (
    <section className="view" id="v-instances" aria-labelledby="view-title">
      <p className="vlead">{netCopy.instancesLead}</p>
      {body}
    </section>
  );
}

export default LiveInstancesView;
