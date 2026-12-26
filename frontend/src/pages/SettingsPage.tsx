import React, { useState } from 'react';
import { Monitor, Moon, RotateCcw, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSport } from '../context/SportContext';
import { useAuth } from '../context/AuthContext';
import { deleteAllUserSessions } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { ThemePreference } from '../types';

export function SettingsPage() {
  const { preference, setPreference, resolved } = useTheme();
  const { settings, updateSettings, resetSettings } = useSport();
  const { isDemo } = useAuth();
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleClearData = async () => {
    await deleteAllUserSessions(isDemo);
    setConfirmClear(false);
    setMessage('All saved sessions have been permanently deleted.');
  };

  const themes: Array<{ id: ThemePreference; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'system', label: 'System', desc: `Follows OS (${resolved})`, icon: Monitor },
    { id: 'light', label: 'Day Mode', desc: 'Crisp white & ink black', icon: Sun },
    { id: 'dark', label: 'Night Mode', desc: 'True black & cobalt blue', icon: Moon },
  ];

  return (
    <div className="space-y-6 animate-enter max-w-3xl">
      <div>
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
          07 · Preferences & Privacy
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Configure appearance, computer-vision thresholds, and local privacy controls.
        </p>
      </div>

      {/* Appearance (3-state selector per modern-web-guidance) */}
      <section className="rounded-2xl border border-posey bg-[var(--surface)] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-ink">Appearance</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {themes.map(({ id, label, desc, icon: Icon }) => {
            const active = preference === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPreference(id)}
                className={`viewfinder-card flex flex-col items-start rounded-xl border p-4 text-left cursor-pointer ${
                  active
                    ? 'border-[var(--blue)] bg-[var(--blue-soft)]'
                    : 'border-posey bg-[var(--surface-elevated)]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[var(--blue)]' : 'text-ink-muted'}`} />
                <span className="font-display mt-3 text-sm font-semibold text-ink">{label}</span>
                <span className="mt-0.5 text-[11px] text-ink-subtle capitalize">{desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Computer Vision Calibration */}
      <section className="rounded-2xl border border-posey bg-[var(--surface)] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-ink">Computer Vision Controls</h2>
          <button
            type="button"
            onClick={resetSettings}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-[var(--blue)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset defaults
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
          <div>
            <p className="font-medium text-ink">Mirror camera feed by default</p>
            <p className="text-xs text-ink-subtle">Feels natural when facing a laptop webcam.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.mirrorDefault}
            onChange={(e) => updateSettings({ mirrorDefault: e.target.checked })}
            className="h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
          <div>
            <p className="font-medium text-ink">Show angle labels on skeleton</p>
            <p className="text-xs text-ink-subtle">Draws live degree badges next to tracked joints.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.showAngleLabels}
            onChange={(e) => updateSettings({ showAngleLabels: e.target.checked })}
            className="h-4 w-4"
          />
        </label>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-ink">Minimum Landmark Confidence</span>
            <span className="font-mono-tech text-[var(--blue)]">{Math.round(settings.minConfidence * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={0.85}
            step={0.05}
            value={settings.minConfidence}
            onChange={(e) => updateSettings({ minConfidence: Number(e.target.value) })}
            className="w-full"
          />
          <p className="mt-1 text-[11px] text-ink-subtle">
            Joints below this visibility score are marked uncertain and omitted from calculations.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-ink">Signal Smoothing (EMA Alpha)</span>
            <span className="font-mono-tech text-[var(--blue)]">{settings.smoothingAlpha.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={0.85}
            step={0.05}
            value={settings.smoothingAlpha}
            onChange={(e) => updateSettings({ smoothingAlpha: Number(e.target.value) })}
            className="w-full"
          />
          <p className="mt-1 text-[11px] text-ink-subtle">
            Lower values produce smoother curves; higher values react faster to rapid motion.
          </p>
        </div>
      </section>

      {/* Privacy & Data Management */}
      <section className="rounded-2xl border border-posey bg-[var(--surface)] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-[var(--blue)]" />
          <h2 className="font-display text-base font-semibold text-ink">Privacy & Data Control</h2>
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          POSEY processes video frames strictly inside your browser using MediaPipe WebAssembly/WebGL. No raw webcam video is ever transmitted to a server. Only derived numerical angle records and optional snapshots you explicitly save are stored.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 px-4 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All Saved Sessions
          </button>
          {message && <span className="text-xs font-medium text-[var(--blue)]">{message}</span>}
        </div>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Delete all saved sessions?"
        description="This permanently erases every analysis session and generated report associated with this workspace."
        confirmLabel="Delete Everything"
        destructive
        onConfirm={handleClearData}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
