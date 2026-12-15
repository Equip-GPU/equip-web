'use client';
/**
 * Range slider (`.rng`, DESIGN_SYSTEM.md §6.3): 32px hit area, 2px track filled to `--fill`.
 * Optionally mirrors a text field: the slider shows the field value clamped to its range, and
 * moving the slider writes back into the field (prototype `data-sync`).
 */
import type { CSSProperties, ReactNode } from 'react';
import { clamp } from '@/components/motion/env';

interface Props {
  id?: string;
  min: number;
  max: number;
  step: number;
  /** Current value; strings come from a mirrored text field. */
  value: string | number;
  onValue: (value: string) => void;
  ariaLabel?: string;
  ariaValueText?: string;
  /** Surface colour behind the thumb ring (`--rng-bg`). */
  surface?: string;
}

export function RangeSlider({ id, min, max, step, value, onValue, ariaLabel, ariaValueText, surface }: Props): ReactNode {
  const n = clamp(parseFloat(String(value)) || 0, min, max);
  const style: CSSProperties = { '--fill': `${clamp(((n - min) / (max - min)) * 100, 0, 100)}%` };
  if (surface) style['--rng-bg'] = surface;
  return (
    <input
      className="rng"
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={n}
      onChange={(e) => onValue(e.target.value)}
      aria-label={ariaLabel}
      aria-valuetext={ariaValueText}
      style={style}
    />
  );
}
