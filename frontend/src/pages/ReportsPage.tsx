import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Download,
  FileBarChart2,
  Info,
  Sparkles,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { getUserSession, listUserSessions } from '../services/api';
import { exportSessionPdf } from '../services/pdfExport';
import { JOINT_METADATA } from '../cv/angleEngine';
import { SPORT_META, type AnalysisSession, type JointKey } from '../types';
import { BrandLogo } from '../components/BrandLogo';

export function ReportsPage() {
  const { isDemo, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState<AnalysisSession[]>([]);
  const [selected, setSelected] = useState<AnalysisSession | null>(null);
  const [compareSession, setCompareSession] = useState<AnalysisSession | null>(null);
  const [compareId, setCompareId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const activeId = searchParams.get('id') || '';

  useEffect(() => {
    let active = true;
    listUserSessions(isDemo, false)
      .then(async (list) => {
        if (!active) return;
        setSessions(list);
        const targetId = activeId || list[0]?.id;
        if (targetId) {
          const full = await getUserSession(isDemo, targetId);
          if (active) setSelected(full);
        } else {
          setSelected(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeId, isDemo]);

  useEffect(() => {
    let active = true;
    if (!compareId) {
      setCompareSession(null);
      return;
    }
    getUserSession(isDemo, compareId).then((s) => {
      if (active) setCompareSession(s);
    });
    return () => {
      active = false;
    };
  }, [compareId, isDemo]);

  const chartData = useMemo(() => {
    if (!selected?.time_series?.length) return [];
    return selected.time_series.map((pt) => ({
      t: pt.t,
      leftKnee: pt.smoothed.leftKnee ?? pt.raw.leftKnee,
      rightKnee: pt.smoothed.rightKnee ?? pt.raw.rightKnee,
      leftElbow: pt.smoothed.leftElbow ?? pt.raw.leftElbow,
      rightElbow: pt.smoothed.rightElbow ?? pt.raw.rightElbow,
    }));
  }, [selected]);

  const compareKeys: JointKey[] = ['leftElbow', 'rightElbow', 'leftKnee', 'rightKnee', 'leftHip', 'rightHip', 'neckAlignment'];

  if (loading) {
    return <div className="py-16 text-center text-sm text-ink-muted">Loading reports…</div>;
  }

  if (sessions.length === 0 || !selected) {
    return (
      <div className="space-y-6 animate-enter">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            04 · Sports Science Documents
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Performance Reports
          </h1>
        </div>
        <div className="rounded-3xl border border-dashed border-posey bg-[var(--surface)] px-6 py-16 text-center">
          <FileBarChart2 className="mx-auto h-10 w-10 text-ink-subtle" />
          <h2 className="font-display mt-3 text-xl font-semibold text-ink">No saved reports yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            Reports are generated strictly from real recorded sessions. Record a Movement Analysis session or capture a Posture Snapshot to view and export your first PDF report.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/movement" className="btn-posey-blue rounded-xl px-5 py-2.5 text-sm font-semibold">
              Record Movement Session
            </Link>
            <Link to="/posture" className="btn-posey-outline rounded-xl px-5 py-2.5 text-sm font-medium">
              Capture Posture Snapshot
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const jointRows = Object.values(selected.summary.joints || {}).filter(Boolean);

  return (
    <div className="space-y-6 animate-enter">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            04 · Sports Science Documents
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Performance Reports
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select session report"
            value={selected.id}
            onChange={(e) => setSearchParams({ id: e.target.value })}
            className="rounded-xl border border-posey bg-[var(--surface)] px-3 py-2 text-xs font-medium text-ink"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({new Date(s.created_at).toLocaleDateString()})
              </option>
            ))}
          </select>

          {sessions.length > 1 && (
            <select
              aria-label="Compare against another session"
              value={compareId}
              onChange={(e) => setCompareId(e.target.value)}
              className="rounded-xl border border-posey bg-[var(--surface)] px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="">Compare with…</option>
              {sessions
                .filter((s) => s.id !== selected.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => exportSessionPdf(selected, user?.name)}
            className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Formal Report Document */}
      <article className="rounded-3xl border border-posey-strong bg-[var(--surface-elevated)] overflow-hidden">
        <div className="h-1.5 w-full bg-[var(--blue)]" />
        <div className="p-6 md:p-9 space-y-8">
          {/* Document Header */}
          <div className="flex flex-col gap-4 border-b border-posey pb-6 md:flex-row md:items-start md:justify-between">
            <div>
              <BrandLogo variant="horizontal" height={28} />
              <h2 className="font-display mt-4 text-2xl font-bold text-ink">{selected.title}</h2>
              <p className="mt-1 text-xs text-ink-subtle font-mono-tech">
                ID: {selected.id.slice(0, 12)} · {new Date(selected.created_at).toLocaleString()}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs md:text-right">
              <div>
                <span className="text-ink-subtle block">Athlete</span>
                <strong className="text-ink">{user?.name || 'Athlete'}</strong>
              </div>
              <div>
                <span className="text-ink-subtle block">Sport Mode</span>
                <strong className="text-ink">{SPORT_META[selected.sport]?.name || selected.sport}</strong>
              </div>
              <div>
                <span className="text-ink-subtle block">Input Source</span>
                <strong className="text-ink uppercase">{selected.source_type.replace('_', ' ')}</strong>
              </div>
              <div>
                <span className="text-ink-subtle block">Session Type</span>
                <strong className="text-ink uppercase">{selected.session_type}</strong>
              </div>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
              <p className="text-[11px] uppercase tracking-wider text-ink-subtle">Duration</p>
              <p className="font-mono-tech mt-1 text-2xl font-bold text-ink">
                {selected.duration_sec.toFixed(1)}s
              </p>
            </div>
            <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
              <p className="text-[11px] uppercase tracking-wider text-ink-subtle">Confidence</p>
              <p className="font-mono-tech mt-1 text-2xl font-bold text-[var(--blue)]">
                {Math.round(selected.avg_confidence * 100)}%
              </p>
            </div>
            <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
              <p className="text-[11px] uppercase tracking-wider text-ink-subtle">Samples</p>
              <p className="font-mono-tech mt-1 text-2xl font-bold text-ink">
                {selected.sample_count}
              </p>
            </div>
            <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
              <p className="text-[11px] uppercase tracking-wider text-ink-subtle">Stability Index</p>
              <p className="font-mono-tech mt-1 text-2xl font-bold text-ink">
                {selected.summary.overallConsistency !== null
                  ? `${selected.summary.overallConsistency}/100`
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Optional Posture Snapshot */}
          {selected.snapshot_data && (
            <div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--blue)] mb-3">
                Captured Frame
              </h3>
              <img
                src={selected.snapshot_data}
                alt="Captured pose snapshot"
                className="max-h-[420px] rounded-2xl border border-posey object-contain bg-[#07090D]"
              />
            </div>
          )}

          {/* Joint Summary Table */}
          {jointRows.length > 0 && (
            <div className="overflow-x-auto">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--blue)] mb-3">
                Measured Joint-Angle Summary
              </h3>
              <table className="w-full min-w-[580px] text-left text-xs">
                <thead>
                  <tr className="border-b border-posey text-[11px] uppercase text-ink-subtle">
                    <th className="py-2 pr-4">Joint</th>
                    <th className="py-2 pr-4">Min</th>
                    <th className="py-2 pr-4">Max</th>
                    <th className="py-2 pr-4">Avg</th>
                    <th className="py-2 pr-4">ROM</th>
                    <th className="py-2 pr-4">Std Dev</th>
                    <th className="py-2">Samples</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono-tech">
                  {jointRows.map((j) =>
                    j ? (
                      <tr key={j.key}>
                        <td className="py-2.5 pr-4 font-sans font-medium text-ink">{j.label}</td>
                        <td className="py-2.5 pr-4 text-ink-muted">{j.min.toFixed(1)}°</td>
                        <td className="py-2.5 pr-4 text-ink-muted">{j.max.toFixed(1)}°</td>
                        <td className="py-2.5 pr-4 text-ink font-semibold">{j.avg.toFixed(1)}°</td>
                        <td className="py-2.5 pr-4 text-[var(--blue)]">{j.rom.toFixed(1)}°</td>
                        <td className="py-2.5 pr-4 text-ink-muted">{j.consistencyStd.toFixed(1)}°</td>
                        <td className="py-2.5 text-ink-subtle">{j.samples}</td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Progression Chart */}
          {chartData.length > 0 && (
            <div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--blue)] mb-3">
                Joint-Angle Progression
              </h3>
              <div className="h-64 w-full rounded-2xl border border-posey bg-[var(--surface)] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="t" tickFormatter={(v) => `${v}s`} stroke="var(--ink-subtle)" fontSize={11} />
                    <YAxis domain={[0, 180]} tickFormatter={(v) => `${v}°`} stroke="var(--ink-subtle)" fontSize={11} />
                    <Tooltip formatter={(v: number) => `${v?.toFixed?.(1) ?? v}°`} labelFormatter={(l) => `t = ${l}s`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="leftKnee" name="Left Knee" stroke="#0066F5" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="rightKnee" name="Right Knee" stroke="#0A0D12" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="leftElbow" name="Left Elbow" stroke="#10B981" strokeWidth={1.8} dot={false} />
                    <Line type="monotone" dataKey="rightElbow" name="Right Elbow" stroke="#F59E0B" strokeWidth={1.8} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Side-by-side comparison */}
          {compareSession && (
            <div className="rounded-2xl border border-[var(--blue-border)] bg-[var(--blue-soft)]/50 p-5 overflow-x-auto">
              <div className="flex items-center gap-2 mb-3">
                <ArrowLeftRight className="h-4 w-4 text-[var(--blue)]" />
                <h3 className="font-display text-sm font-semibold text-ink">
                  Comparison: {selected.title} vs {compareSession.title}
                </h3>
              </div>
              <table className="w-full min-w-[500px] text-left text-xs">
                <thead>
                  <tr className="border-b border-posey text-[11px] uppercase text-ink-subtle">
                    <th className="py-2 pr-4">Joint (Mean)</th>
                    <th className="py-2 pr-4">Session A</th>
                    <th className="py-2 pr-4">Session B</th>
                    <th className="py-2">Delta (A − B)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono-tech">
                  {compareKeys.map((k) => {
                    const a = selected.summary.joints[k]?.avg ?? selected.summary.primaryAnglesSnapshot?.[k] ?? null;
                    const b = compareSession.summary.joints[k]?.avg ?? compareSession.summary.primaryAnglesSnapshot?.[k] ?? null;
                    const delta = a !== null && b !== null ? a - b : null;
                    return (
                      <tr key={k}>
                        <td className="py-2 pr-4 font-sans font-medium text-ink">{JOINT_METADATA[k].label}</td>
                        <td className="py-2 pr-4 text-ink">{a !== null ? `${a.toFixed(1)}°` : '—'}</td>
                        <td className="py-2 pr-4 text-ink-muted">{b !== null ? `${b.toFixed(1)}°` : '—'}</td>
                        <td className="py-2 text-[var(--blue)]">
                          {delta !== null ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}°` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Observations & Rule-Based Insights */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {selected.observations?.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--blue)] mb-3">
                  Movement Observations
                </h3>
                <div className="space-y-2.5">
                  {selected.observations.map((o) => (
                    <div key={o.id} className="rounded-xl border border-posey bg-[var(--surface)] p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-ink">{o.metric}</strong>
                        <span className="font-mono-tech text-[10px] text-ink-subtle">{o.valueText}</span>
                      </div>
                      <p className="mt-1 text-ink-muted leading-relaxed">{o.observation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selected.insights?.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--blue)] mb-3 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Rule-Based Insights
                </h3>
                <div className="space-y-2.5">
                  {selected.insights.map((ins) => (
                    <div key={ins.id} className="rounded-xl border border-posey bg-[var(--surface)] p-3.5 text-xs space-y-1">
                      <p className="font-mono-tech text-[11px] text-ink">
                        <strong>Measurement:</strong> {ins.measurement}
                      </p>
                      <p className="text-ink-muted">
                        <strong className="text-ink">Interpretation:</strong> {ins.interpretation}
                      </p>
                      <p className="text-[var(--blue)]">
                        <strong>Suggested check:</strong> {ins.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Data Quality Limitations */}
          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-ink mb-2">
              <Info className="h-3.5 w-3.5 text-[var(--blue)]" />
              Data Quality & Methodology Limitations
            </p>
            <ul className="space-y-1 text-[11.5px] leading-relaxed text-ink-subtle list-disc pl-4">
              {selected.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </div>
      </article>
    </div>
  );
}
