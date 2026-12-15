'use client';
/**
 * Transaction history (FR-HIS-01; DESIGN_SYSTEM.md §6.5 `.tbl`). Orders, hourly releases and
 * refunds with type filter and sortable Date / Amount columns (aria-sort). Below 760px the table
 * becomes labelled card rows (CSS). Every row is simulated: no transaction hash or explorer link
 * is shown until rows come from indexed on-chain events (FR-HIS-02).
 */
import { useState, type ReactNode } from 'react';
import { PAYMENT_METHOD_LABEL, filterHistory, formatDate, type HistoryFilter, type HistorySortKey, type SortDir } from '@equip-gpu/shared';
import { useAccount } from '@/services/context';
import { Gate } from './gate';
import { historyAmount } from './history-amount';

const LABEL = { order: 'Order', release: 'Release', refund: 'Refund' } as const;
const FILTERS: ReadonlyArray<[HistoryFilter, string]> = [['all', 'All'], ['order', 'Orders'], ['release', 'Releases'], ['refund', 'Refunds']];

export function HistoryView(): ReactNode {
  const account = useAccount();
  const [type, setType] = useState<HistoryFilter>('all');
  const [key, setKey] = useState<HistorySortKey>('ts');
  const [dir, setDir] = useState<SortDir>('desc');
  const connected = account.wallet.connected;
  const rows = connected ? filterHistory(account.history, type, key, dir) : [];

  const sortBy = (k: HistorySortKey): void => {
    if (key === k) setDir(dir === 'asc' ? 'desc' : 'asc');
    else { setKey(k); setDir('desc'); }
  };
  const ariaSort = (k: HistorySortKey): 'ascending' | 'descending' | 'none' => (key === k ? (dir === 'asc' ? 'ascending' : 'descending') : 'none');

  let body: ReactNode;
  if (!connected) body = <Gate title="Connect the demo wallet to see your transaction history." />;
  else if (!rows.length) body = <div className="empty"><h2>Nothing here yet.</h2><p>No {type} entries. Simulate an order, or stop a running instance to see a refund.</p></div>;
  else {
    body = (
      <table className="tbl">
        <caption className="sr">Simulated transaction history</caption>
        <thead>
          <tr>
            <th scope="col" aria-sort={ariaSort('ts')}><button type="button" data-sort="ts" onClick={() => sortBy('ts')}>Date</button></th>
            <th scope="col">Type</th>
            <th scope="col">Reference</th>
            <th scope="col">Details</th>
            <th scope="col">Method</th>
            <th scope="col" className="r" aria-sort={ariaSort('amount')}><button type="button" data-sort="usd" onClick={() => sortBy('amount')}>Amount</button></th>
            <th scope="col" className="r">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((h) => (
            <tr key={h.id}>
              <td className="m" data-l="Date">{formatDate(h.ts)}</td>
              <td data-l="Type">{LABEL[h.type]}</td>
              <td className="m" data-l="Reference">{h.ref}</td>
              <td data-l="Details">{h.description}</td>
              <td data-l="Method">{PAYMENT_METHOD_LABEL[h.method]}</td>
              <td className={`m r${h.type === 'refund' ? ' pos' : ''}`} data-l="Amount">{historyAmount(h, false)}</td>
              <td className="r" data-l="Status"><span className="chip chip--warn"><i></i>{h.live ? 'Simulated · live' : 'Simulated'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <section className="view" id="v-history" aria-labelledby="view-title">
      <p className="vlead">Orders, hourly releases to providers and refunds. Every row is simulated; none of these references exist on-chain.</p>
      <div className="mk__bar">
        <div className="seg" role="group" aria-label="Filter by type" id="hist-seg" hidden={!connected}>
          {FILTERS.map(([t, label]) => <button key={t} type="button" data-t={t} aria-pressed={type === t} onClick={() => setType(t)}>{label}</button>)}
        </div>
        <p className="micro" id="hist-count" role="status" aria-live="polite">{connected ? `${rows.length} simulated entr${rows.length === 1 ? 'y' : 'ies'}` : ''}</p>
      </div>
      <div id="hist-wrap">{body}</div>
    </section>
  );
}
