import React from 'react';
import { Activity, CircleDot, Flame, Zap } from 'lucide-react';
import { SPORT_META, type SportId } from '../types';
import { useSport } from '../context/SportContext';

const SPORT_ICONS: Record<SportId, React.ComponentType<{ className?: string }>> = {
  general_fitness: Activity,
  cricket: CircleDot,
  volleyball: Flame,
  athletics: Zap,
};

interface SportSelectorProps {
  compact?: boolean;
  onSelect?: (sport: SportId) => void;
}

export function SportSelector({ compact = false, onSelect }: SportSelectorProps) {
  const { sport, setSport } = useSport();
  const sports = Object.values(SPORT_META);

  const handleSelect = (id: SportId) => {
    setSport(id);
    onSelect?.(id);
  };

  if (compact) {
    return (
      <div className="flex flex-wrap lg:flex-nowrap gap-1.5 shrink-0" role="group" aria-label="Select sport context">
        {sports.map((s) => {
          const Icon = SPORT_ICONS[s.id];
          const active = sport === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelect(s.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-180 cursor-pointer ${
                active
                  ? 'border-[var(--blue)] bg-[var(--blue)] text-white shadow-sm'
                  : 'border-posey bg-[var(--surface)] text-ink-muted hover:border-posey-blue hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {s.name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {sports.map((s) => {
        const Icon = SPORT_ICONS[s.id];
        const active = sport === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => handleSelect(s.id)}
            className={`viewfinder-card flex flex-col items-start rounded-2xl border p-4 text-left cursor-pointer ${
              active
                ? 'border-[var(--blue)] bg-[var(--blue-soft)]'
                : 'border-posey bg-[var(--surface)]'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                  active
                    ? 'border-[var(--blue)] bg-[var(--blue)] text-white'
                    : 'border-posey bg-[var(--surface-elevated)] text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-ink-subtle">
                {s.availability}
              </span>
            </div>
            <h3 className="font-display mt-3 text-base font-semibold text-ink">{s.name}</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">{s.tagline}</p>
            <p className="mt-2.5 text-[11px] leading-snug text-ink-subtle">{s.methodologyNote}</p>
          </button>
        );
      })}
    </div>
  );
}
