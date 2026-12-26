import React from 'react';
import type { JointAngleMeasurement } from '../types';

interface JointAngleCardProps {
  measurement: JointAngleMeasurement;
  minConfidence?: number;
}

export function JointAngleCard({ measurement, minConfidence = 0.5 }: JointAngleCardProps) {
  const hasAngle = measurement.angle !== null;
  const confPct = Math.round(measurement.confidence * 100);
  const status = !hasAngle
    ? 'inactive'
    : measurement.confidence >= minConfidence
      ? 'good'
      : 'marginal';

  return (
    <div className="viewfinder-card rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle truncate">
          {measurement.label}
        </span>
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            status === 'good'
              ? 'bg-[var(--blue)]'
              : status === 'marginal'
                ? 'bg-[var(--warning)]'
                : 'bg-[var(--border-strong)]'
          }`}
          title={`Confidence: ${confPct}%`}
        />
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="font-mono-tech text-xl font-semibold text-ink">
          {hasAngle ? `${measurement.angle!.toFixed(1)}°` : '—'}
        </span>
        <span className="font-mono-tech text-[10px] text-ink-subtle">
          {confPct}% conf
        </span>
      </div>
      {/* Subtle confidence meter */}
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className={`h-full rounded-full transition-all duration-150 ${
            status === 'good'
              ? 'bg-[var(--blue)]'
              : status === 'marginal'
                ? 'bg-[var(--warning)]'
                : 'bg-[var(--border-strong)]'
          }`}
          style={{ width: `${Math.max(0, Math.min(100, confPct))}%` }}
        />
      </div>
    </div>
  );
}
