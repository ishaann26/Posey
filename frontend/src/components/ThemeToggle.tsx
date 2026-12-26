import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { resolved, toggleScheme } = useTheme();
  const nextLabel = resolved === 'dark' ? 'Switch to Day mode' : 'Switch to Night mode';

  return (
    <button
      type="button"
      onClick={toggleScheme}
      aria-label={nextLabel}
      title={nextLabel}
      className={`group inline-flex items-center gap-2 rounded-full border border-posey bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-ink transition-all duration-200 hover:border-posey-blue hover:bg-[var(--blue-soft)] hover:text-[var(--blue)] cursor-pointer ${
        compact ? 'px-2.5 py-2' : ''
      } ${className}`}
    >
      <span className="inline-flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
        {resolved === 'dark' ? (
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </span>
      {!compact && <span>{resolved === 'dark' ? 'Day' : 'Night'}</span>}
    </button>
  );
}
