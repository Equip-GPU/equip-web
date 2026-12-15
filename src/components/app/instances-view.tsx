'use client';
/**
 * Instances (FR-INS-01 to FR-INS-03; DESIGN_SYSTEM.md §7.2). List with status chip, billed and
 * released progress, cost and method; detail dialog (addressable with `?order=<id>`); stop dialog
 * with billed hours (rounded up, BR-14), provider payment, refund and, for credit orders, the
 * refund destination (BR-17). Credentials are not delivered in the prototype: the dialog states
 * so and shows a host on the reserved `.invalid` domain, which cannot resolve.
 */
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { PAYMENT_METHOD_LABEL, formatToken, formatUsdg, usage, type Instance, type RefundDestination } from '@equip-gpu/shared';
import { useAccount, useMarket, useServices } from '@/services/context';
import { useModal } from '@/components/overlays/modal';
import { useToast } from '@/components/overlays/toast';
import { IconInfo } from '@/components/primitives/icons';
import { useNow } from '@/lib/use-now';
import { Gate } from './gate';
import { InstanceStatusChip } from './status-chip';
import { paidWith } from './labels';

function StopBody({ inst, hourMs, debt, onStop, onCancel }: { inst: Instance; hourMs: number; debt: bigint; onStop: (d: RefundDestination) => void; onCancel: () => void }): ReactNode {
  const [dest, setDest] = useState<RefundDestination>('repay');
  const u = usage(inst, useNow(), hourMs);
  return (
    <>
      <p className="micro">Stop instance · {inst.id}</p>
      <h2 id="modal-title">Stop this {inst.gpu} and refund the rest?</h2>
      <p>The instance shuts down. Usage is rounded up to the hour, the provider is paid for that time, and the remainder leaves escrow.</p>
      <dl className="rows" style={{ marginTop: 14 }}>
        <div><dt>Hours billed</dt><dd>{u.used} of {inst.hours} h</dd></div>
        <div><dt>Paid to provider</dt><dd>{formatUsdg(u.paid)}</dd></div>
        <div className="tot"><dt>Refund</dt><dd>{formatUsdg(u.refund)}</dd></div>
      </dl>
      {inst.method === 'credit' ? (
        <fieldset style={{ border: 0, padding: 0, margin: '14px 0 0' }}>
          <legend className="micro" style={{ marginBottom: 8 }}>Send the refund to</legend>
          <div className="pm radio2">
            <label className="pm__o"><input type="radio" name="rf" value="repay" checked={dest === 'repay'} onChange={() => setDest('repay')} /><span><b>Repay credit</b><em>Reduce your outstanding debt by {formatUsdg(u.refund < debt ? u.refund : debt)}.</em></span></label>
            <label className="pm__o"><input type="radio" name="rf" value="wallet" checked={dest === 'wallet'} onChange={() => setDest('wallet')} /><span><b>My wallet</b><em>Receive USDG. Your debt stays as it is.</em></span></label>
          </div>
        </fieldset>
      ) : inst.method === 'stocks' ? <p style={{ marginTop: 12 }}>Refunds are paid in USDG, not in the stock token you originally spent.</p> : null}
      <div className="callout" style={{ marginTop: 16 }}><IconInfo /><span><strong>Simulated.</strong> No transaction is sent. Demo balances are adjusted locally.</span></div>
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={onCancel} data-autofocus>Keep running</button>
        <button className="btn btn--plain btn--danger" type="button" id="stop-go" onClick={() => onStop(dest)}>Stop and refund</button>
      </div>
    </>
  );
}

function DetailBody({ inst, hourMs, onStop, onClose }: { inst: Instance; hourMs: number; onStop: () => void; onClose: () => void }): ReactNode {
  const { skus } = useMarket();
  const s = skus.find((x) => x.id === inst.skuId);
  const u = usage(inst, useNow(), hourMs);
  const host = `gpu-${inst.id.slice(-4)}.${inst.region.toLowerCase()}.demo.invalid`;
  const live = inst.status === 'active';
  return (
    <>
      <p className="micro">{inst.id} · simulated</p>
      <h2 id="modal-title">{inst.units}× {inst.gpu} {inst.vramGb} GB</h2>
      <div style={{ marginBottom: 6 }}><InstanceStatusChip status={inst.status} /></div>
      <dl className="rows">
        <div><dt>Region · provider</dt><dd>{inst.region} · {inst.provider}</dd></div>
        {s ? <div><dt>Machine</dt><dd>{s.vcpu} vCPU · {s.ramGb} GB RAM<small>{s.disk} · {s.network}</small></dd></div> : null}
        <div><dt>Payment method</dt><dd>{PAYMENT_METHOD_LABEL[inst.method]}{inst.method === 'stocks' ? <small>≈ {formatToken(inst.tokensSpent)} {inst.token} swapped</small> : null}</dd></div>
        <div><dt>Billed so far</dt><dd>{u.used} of {inst.hours} h<small>rounded up to the hour</small></dd></div>
        <div><dt>Released to provider</dt><dd>{formatUsdg(u.paid)}</dd></div>
        <div><dt>{inst.status === 'stopped' ? 'Refunded' : 'Remaining in escrow'}</dt><dd>{formatUsdg(inst.status === 'completed' ? 0n : u.refund)}</dd></div>
        <div className="tot"><dt>Order total</dt><dd>{formatUsdg(inst.total)}</dd></div>
      </dl>
      <p className="micro" style={{ margin: '18px 0 10px' }}>Access credentials</p>
      <div className="cred">ssh ubuntu@{host}<br />Credentials would be delivered encrypted to your key and decrypted in your browser. Not available in this prototype. The host above does not exist.</div>
      <div className="modal__acts">
        <button className="btn btn--plain btn--ghost" type="button" onClick={onClose} data-autofocus={live ? undefined : ''}>Close</button>
        {live ? <button className="btn btn--plain btn--danger" type="button" onClick={onStop}>Stop instance</button> : null}
      </div>
    </>
  );
}

export function InstancesView(): ReactNode {
  const account = useAccount();
  const { hourMs } = useMarket();
  const { account: svc } = useServices();
  const modal = useModal();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const opened = useRef<string | null>(null);
  const now = useNow();

  const setOrderParam = useCallback((id: string | null) => {
    router.replace(id ? `${pathname}?order=${encodeURIComponent(id)}` : pathname, { scroll: false });
  }, [router, pathname]);

  const stopFlow = useCallback((id: string) => {
    const inst = svc.getSnapshot().instances.find((i) => i.id === id);
    if (!inst || inst.status !== 'active') return;
    modal.open(<StopBody inst={inst} hourMs={hourMs} debt={svc.getSnapshot().credit.debtUsdg} onCancel={modal.close} onStop={(dest) => {
      const r = svc.stopInstance(id, dest);
      modal.close();
      toast(`Simulated refund · ${formatUsdg(r.refund)}`, r.destination === 'repay' ? 'Applied to your demo credit position.' : 'Added to the demo wallet as USDG.', 'ok');
    }} />);
  }, [svc, modal, toast, hourMs]);

  const showDetail = useCallback((id: string) => {
    const inst = svc.getSnapshot().instances.find((i) => i.id === id);
    if (!inst) return;
    opened.current = id;
    modal.open(<DetailBody inst={inst} hourMs={hourMs} onClose={modal.close} onStop={() => { modal.close(); stopFlow(id); }} />, {
      wide: true,
      onClose: () => { opened.current = null; setOrderParam(null); },
    });
  }, [svc, modal, hourMs, stopFlow, setOrderParam]);

  // Deep link: /instances?order=<id> opens the detail dialog.
  const order = params.get('order');
  useEffect(() => {
    if (!account.wallet.connected || !order || opened.current === order) return;
    showDetail(order);
  }, [order, account.wallet.connected, showDetail]);

  let body: ReactNode;
  if (!account.wallet.connected) body = <Gate title="Connect the demo wallet to see your instances." />;
  else if (!account.instances.length) {
    body = (
      <div className="empty"><h2>No instances yet.</h2><p>Configure a GPU in the marketplace to create a simulated order.</p><Link className="btn btn--sm btn--plain btn--primary" href="/marketplace">Open marketplace</Link></div>
    );
  } else {
    body = (
      <div className="instlist">
        {account.instances.map((i) => {
          const u = usage(i, now, hourMs);
          const live = i.status === 'active';
          return (
            <article key={i.id} className={`inst${i.status === 'stopped' || i.status === 'completed' ? ' is-stopped' : ''}`} data-inst={i.id}>
              <div className="inst__id"><span className="micro">{i.id}</span><h2>{i.gpu}<small>×{i.units} · {i.region}</small></h2></div>
              <div className="inst__st"><InstanceStatusChip status={i.status} /></div>
              <div className="inst__prog">
                <div className="prog" style={{ '--v': (i.status === 'provisioning' ? 0 : u.used / i.hours).toFixed(3) }}></div>
                <span data-prog="">{i.status === 'provisioning' ? 'Waiting for provisioner…' : `${u.used} of ${i.hours} h billed · ${formatUsdg(u.paid)} released`}</span>
              </div>
              <div className="inst__cost">{formatUsdg(i.total)}<small>{paidWith(i)}</small></div>
              <div className="inst__act">
                <button className="btn btn--sm btn--plain btn--ghost" type="button" onClick={() => setOrderParam(i.id)}>Details</button>
                {live ? <button className="btn btn--sm btn--plain btn--danger" type="button" onClick={() => stopFlow(i.id)}>Stop</button> : null}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <section className="view" id="v-instances" aria-labelledby="view-title">
      <p className="vlead">Running and past instances. Stopping early returns the unused part of your escrow in USDG.</p>
      <div id="inst-wrap">{body}</div>
    </section>
  );
}
