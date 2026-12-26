import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart2, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteUserSession, listUserSessions } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SPORT_META, type AnalysisSession } from '../types';

export function HistoryPage() {
  const { isDemo } = useAuth();
  const [sessions, setSessions] = useState<AnalysisSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('all');
  const [pendingDelete, setPendingDelete] = useState<AnalysisSession | null>(null);

  const load = () => {
    setLoading(true);
    listUserSessions(isDemo, false)
      .then(setSessions)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  const filtered = useMemo(
    () =>
      sessions.filter((s) => {
        if (sportFilter !== 'all' && s.sport !== sportFilter) return false;
        if (query.trim() && !s.title.toLowerCase().includes(query.trim().toLowerCase())) return false;
        return true;
      }),
    [query, sessions, sportFilter],
  );

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteUserSession(isDemo, pendingDelete.id);
    setPendingDelete(null);
    load();
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            05 · Session Archive
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Analysis History
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review, filter, open, or permanently delete your saved biomechanics sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions…"
              className="rounded-xl border border-posey bg-[var(--surface)] pl-8 pr-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-[var(--blue)] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by sport"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="rounded-xl border border-posey bg-[var(--surface)] px-3 py-2 text-xs text-ink"
          >
            <option value="all">All Sports</option>
            <option value="general_fitness">General Fitness</option>
            <option value="cricket">Cricket</option>
            <option value="volleyball">Volleyball</option>
            <option value="athletics">Athletics</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Loading history…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-posey bg-[var(--surface)] px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-ink">No matching sessions</p>
          <p className="mt-1 text-xs text-ink-muted">
            Start a Posture Snapshot or Movement Analysis recording to save your first entry.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-posey bg-[var(--surface)]">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-posey text-[11px] uppercase tracking-wider text-ink-subtle">
                <th className="px-5 py-3.5">Session</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Sport</th>
                <th className="px-4 py-3.5">Duration</th>
                <th className="px-4 py-3.5">Confidence</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--surface-2)]/60 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-ink">{s.title}</td>
                  <td className="px-4 py-3.5 font-mono-tech text-[11px] uppercase text-ink-muted">
                    {s.session_type}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-muted">
                    {SPORT_META[s.sport]?.name || s.sport}
                  </td>
                  <td className="px-4 py-3.5 font-mono-tech text-xs text-ink">
                    {s.duration_sec.toFixed(1)}s
                  </td>
                  <td className="px-4 py-3.5 font-mono-tech text-xs text-[var(--blue)]">
                    {Math.round(s.avg_confidence * 100)}%
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-subtle">
                    {new Date(s.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/reports?id=${encodeURIComponent(s.id)}`}
                        className="btn-posey-outline inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                      >
                        <FileBarChart2 className="h-3.5 w-3.5" />
                        Report
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(s)}
                        aria-label={`Delete ${s.title}`}
                        className="inline-flex items-center justify-center rounded-lg border border-posey p-1.5 text-ink-subtle transition-colors hover:border-[#DC2626]/40 hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete analysis session?"
        description={`This permanently removes "${pendingDelete?.title ?? ''}" and its recorded joint-angle series. This action cannot be undone.`}
        confirmLabel="Delete Session"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
