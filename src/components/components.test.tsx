import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_SKUS } from '@equip-gpu/shared/fixtures';
import { Accordion } from './primitives/accordion';
import { RangeSlider } from './primitives/range-slider';
import { ModalProvider, useModal } from './overlays/modal';
import { ToastProvider, useToast } from './overlays/toast';
import { SkuRow } from './app/sku-row';
import { InstanceStatusChip } from './app/status-chip';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));

function DialogHarness(): ReactNode {
  const modal = useModal();
  return (
    <>
      <button type="button" onClick={() => modal.open(
        <>
          <h2 id="modal-title">Test dialog</h2>
          <button type="button">First</button>
          <button type="button" data-autofocus>Second</button>
        </>,
      )}>Open</button>
      <button type="button" onClick={() => { modal.open(<h2 id="modal-title">Locked</h2>); modal.lock(true); }}>Open locked</button>
    </>
  );
}

describe('Dialog (DESIGN_SYSTEM.md §6.11)', () => {
  it('moves focus in, traps Tab, closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<ModalProvider><DialogHarness /></ModalProvider>);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Test dialog' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
    expect(document.documentElement).toHaveClass('lock');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(document.getElementById('modal')).not.toBeVisible();
    expect(opener).toHaveFocus();
    expect(document.documentElement).not.toHaveClass('lock');
  });

  it('cannot be closed while locked', async () => {
    const user = userEvent.setup();
    render(<ModalProvider><DialogHarness /></ModalProvider>);
    await user.click(screen.getByRole('button', { name: 'Open locked' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Locked' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Close dialog' })).toBeNull();
  });
});

describe('Accordion', () => {
  it('toggles aria-expanded and the panel state', async () => {
    const user = userEvent.setup();
    render(<Accordion id="acc" idPrefix="t" items={[{ q: 'Question one', a: ['Answer one'] }, { q: 'Question two', a: ['A', 'B'] }]} />);
    const btn = screen.getByRole('button', { name: 'Question one' });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Question one' })).toHaveClass('is-open');
    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('RangeSlider', () => {
  function Harness(): ReactNode {
    const [v, setV] = useState('1030');
    return <><RangeSlider min={0} max={25000} step={10} value={v} onValue={setV} ariaLabel="Portfolio value slider" /><output>{v}</output></>;
  }
  it('mirrors a text value, clamps it and fills the track', () => {
    render(<Harness />);
    const r = screen.getByRole('slider', { name: 'Portfolio value slider' });
    expect(r).toHaveValue('1030');
    expect(r.style.getPropertyValue('--fill')).toBe('4.12%');
  });
  it('clamps out-of-range text values for display', () => {
    render(<RangeSlider min={0} max={100} step={1} value="500" onValue={() => undefined} ariaLabel="x" />);
    expect(screen.getByRole('slider')).toHaveValue('100');
  });
});

describe('SkuRow (FR-MKT-01, FR-MKT-06)', () => {
  it('links available listings to checkout and labels demo availability', () => {
    render(<SkuRow sku={DEMO_SKUS[0]!} variant="app" />);
    expect(screen.getByRole('link', { name: /Configure\s*H100\s+80 GB in EU-North/ })).toHaveAttribute('href', '/checkout/h100-eun');
    expect(screen.getByText('Demo availability')).toBeInTheDocument();
    expect(screen.getByText('$2.50')).toBeInTheDocument();
  });
  it('shows a disabled Waitlist button for sold-out listings', () => {
    render(<SkuRow sku={DEMO_SKUS.find((s) => s.id === 'b200-mec')!} variant="app" />);
    expect(screen.getByRole('button', { name: /Waitlist/ })).toBeDisabled();
  });
});

describe('Status chip', () => {
  it('renders the prototype labels', () => {
    render(<InstanceStatusChip status="stopped" />);
    expect(screen.getByText('Stopped · refunded')).toBeInTheDocument();
  });
});

describe('Toasts', () => {
  function Harness(): ReactNode {
    const toast = useToast();
    return <button type="button" onClick={() => { for (let i = 1; i <= 4; i++) toast(`T${i}`, 'm', 'ok'); }}>Fire</button>;
  }
  it('keeps at most three toasts and auto-dismisses after 4.6 s', async () => {
    vi.useFakeTimers();
    render(<ToastProvider><Harness /></ToastProvider>);
    act(() => { screen.getByRole('button', { name: 'Fire' }).click(); });
    expect(screen.queryByText('T1')).toBeNull();
    expect(screen.getByText('T4')).toBeInTheDocument();
    expect(document.querySelectorAll('.toast')).toHaveLength(3);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(document.querySelectorAll('.toast')).toHaveLength(0);
    vi.useRealTimers();
  });
});
