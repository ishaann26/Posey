import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Camera,
  Clock,
  FileBarChart2,
  ScanLine,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { listUserSessions } from '../services/api';
import { SPORT_META, type AnalysisSession } from '../types';
import { SportSelector } from '../components/SportSelector';

export function DashboardPage() {
  const { user, isDemo } = useAuth();
  const [sessions, setSessions] = useState<AnalysisSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listUserSessions(isDemo, false)
      .then((data) => {
        if (active) setSessions(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isDemo]);

  const stats = useMemo(() => {
    const total = sessions.length;
    const avgConf =
      total > 0
        ? Math.round((sessions.reduce((s, x) => s + x.avg_confidence, 0) / total) * 100)
        : null;
    const latest = sessions[0] || null;
    const latestSnap = latest?.summary?.primaryAnglesSnapshot || {};
    const latestKnee = latestSnap.leftKnee ?? latestSnap.rightKnee ?? latest?.summary?.joints?.leftKnee?.avg ?? null;
    const latestElbow = latestSnap.leftElbow ?? latestSnap.rightElbow ?? latest?.summary?.joints?.leftElbow?.avg ?? null;
    return { total, avgConf, latest, latestKnee, latestElbow };
  }, [sessions]);

  const trendData = useMemo(
    () =>
      [...sessions]
        .slice(0, 10)
        .reverse()
        .map((s) => ({
          date: new Date(s.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          confidence: Math.round(s.avg_confidence * 100),
          knee: s.summary?.joints?.leftKnee?.avg ?? s.summary?.joints?.rightKnee?.avg ?? null,
        })),
    [sessions],
  );

  return (
    <div className="space-y-7 animate-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            Overview
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Welcome to POSEY{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Your movement intelligence, all in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/studio"
            className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <Camera className="h-4 w-4" />
            Live Analysis
          </Link>
          <Link
            to="/posture"
            className="btn-posey-outline inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
          >
            <ScanLine className="h-4 w-4" />
            Posture Check
          </Link>
        </div>
      </div>

      {/* KPI Strip — honest empty states when 0 sessions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-ink-subtle">Total Analysis Sessions</p>
          <p className="font-mono-tech mt-2 text-3xl font-bold text-ink">
            {loading ? '—' : stats.total}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle">
            {stats.total === 0 ? 'No sessions recorded yet' : 'Saved across all modes'}
          </p>
        </div>
        <div className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-ink-subtle">Avg Tracking Confidence</p>
          <p className="font-mono-tech mt-2 text-3xl font-bold text-ink">
            {stats.avgConf !== null ? `${stats.avgConf}%` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle">
            {stats.avgConf !== null ? 'Derived from real recorded frames' : 'Awaiting first capture'}
          </p>
        </div>
        <div className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-ink-subtle">Latest Measured Knee</p>
          <p className="font-mono-tech mt-2 text-3xl font-bold text-[var(--blue)]">
            {stats.latestKnee !== null ? `${stats.latestKnee.toFixed(1)}°` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle">
            {stats.latest ? stats.latest.title : 'Record a live or movement session'}
          </p>
        </div>
        <div className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-ink-subtle">Latest Measured Elbow</p>
          <p className="font-mono-tech mt-2 text-3xl font-bold text-ink">
            {stats.latestElbow !== null ? `${stats.latestElbow.toFixed(1)}°` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-ink-subtle">
            {stats.latest ? SPORT_META[stats.latest.sport]?.name : 'No recent reading'}
          </p>
        </div>
      </div>

      {/* Sport context selector */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">Active Sport Context</h2>
        <SportSelector />
      </section>

      {/* Main grid: trend chart + recent activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Tracking Confidence Trend
              </h2>
              <p className="text-xs text-ink-subtle">Across your last 10 recorded sessions</p>
            </div>
          </div>
          {trendData.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-posey px-6 text-center">
              <Activity className="h-8 w-8 text-ink-subtle" />
              <p className="mt-2.5 text-sm font-medium text-ink">No trend data yet</p>
              <p className="mt-1 max-w-xs text-xs text-ink-muted">
                Complete a real Movement Analysis recording to see your actual confidence and angle trends here.
              </p>
              <Link
                to="/movement"
                className="btn-posey-outline mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
              >
                Start Movement Session <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="poseyBlueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--blue)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--blue)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" stroke="var(--ink-subtle)" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="var(--ink-subtle)" fontSize={11} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(val: number) => `${val}%`} />
                  <Area type="monotone" dataKey="confidence" stroke="var(--blue)" fill="url(#poseyBlueFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-posey bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-semibold text-ink">Recent Sessions</h2>
            <Link to="/history" className="text-xs font-medium text-[var(--blue)] hover:underline">
              View all
            </Link>
          </div>
          {sessions.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-posey px-6 text-center">
              <Clock className="h-8 w-8 text-ink-subtle" />
              <p className="mt-2.5 text-sm font-medium text-ink">Your workspace is clean</p>
              <p className="mt-1 max-w-xs text-xs text-ink-muted">
                We never fabricate session stats. Capture a Posture Snapshot or Movement Session to populate your log.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {sessions.slice(0, 5).map((s) => (
                <li key={s.id} className="py-3 first:pt-1 last:pb-1">
                  <Link
                    to={`/reports?id=${encodeURIComponent(s.id)}`}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-1 -mx-2 transition-colors hover:bg-[var(--surface-2)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{s.title}</p>
                      <p className="text-[11px] text-ink-subtle">
                        {SPORT_META[s.sport]?.name} · {s.duration_sec.toFixed(1)}s · {new Date(s.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tech text-xs text-[var(--blue)]">
                        {Math.round(s.avg_confidence * 100)}%
                      </span>
                      <FileBarChart2 className="h-4 w-4 text-ink-subtle" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
