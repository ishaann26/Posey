import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  FileBarChart2,
  Pause,
  Play,
  Square,
  Upload,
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
import { usePoseCamera, type CameraFramePayload } from '../hooks/usePoseCamera';
import { ALL_JOINT_KEYS, JOINT_METADATA } from '../cv/angleEngine';
import {
  buildSessionSummary,
  generateRuleBasedInsights,
  STANDARD_2D_LIMITATIONS,
} from '../cv/insightsEngine';
import { analyzePostureFrame } from '../cv/postureAnalyzer';
import { useSport } from '../context/SportContext';
import { useAuth } from '../context/AuthContext';
import { saveUserSession } from '../services/api';
import { SportSelector } from '../components/SportSelector';
import type { AnalysisSession, JointKey, TimeSeriesPoint } from '../types';

type RecState = 'idle' | 'recording' | 'paused' | 'finished';

export function MovementPage() {
  const { sport, settings } = useSport();
  const { isDemo } = useAuth();
  const navigate = useNavigate();

  const [recState, setRecState] = useState<RecState>('idle');
  const [selectedJoints, setSelectedJoints] = useState<JointKey[]>(['leftKnee', 'rightKnee']);
  const [showRaw, setShowRaw] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [series, setSeries] = useState<TimeSeriesPoint[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recStateRef = useRef<RecState>('idle');
  recStateRef.current = recState;
  const startWallRef = useRef<number>(0);
  const pausedAccumRef = useRef<number>(0);
  const pauseStartedRef = useRef<number>(0);
  const lastSampleRef = useRef<number>(0);
  const seriesRef = useRef<TimeSeriesPoint[]>([]);
  const lastObsRef = useRef<ReturnType<typeof analyzePostureFrame>>([]);

  const handleFrame = (frame: CameraFramePayload) => {
    if (recStateRef.current !== 'recording') return;
    if (!frame.personDetected) return;
    if (!settings.recordLowConfidenceFrames && frame.confidence < settings.minConfidence * 0.7) return;

    const now = frame.timestampMs;
    // Record at ~8 Hz for crisp charts without bloating localStorage/SQLite
    if (now - lastSampleRef.current < 120) return;
    lastSampleRef.current = now;

    const tSec = Math.round(((now - startWallRef.current - pausedAccumRef.current) / 1000) * 100) / 100;
    const raw: Partial<Record<JointKey, number>> = {};
    for (const k of ALL_JOINT_KEYS) {
      const a = frame.angles[k].angle;
      if (a !== null) raw[k] = a;
    }

    const pt: TimeSeriesPoint = {
      t: Math.max(0, tSec),
      timestamp: new Date(now).toISOString(),
      confidence: Math.round(frame.confidence * 100) / 100,
      raw,
      smoothed: { ...frame.smoothed },
    };

    seriesRef.current = [...seriesRef.current, pt];
    lastObsRef.current = analyzePostureFrame(frame.landmarks, frame.angles, settings.minConfidence);
    setSeries(seriesRef.current);
    setElapsedSec(pt.t);
  };

  const cam = usePoseCamera({
    mirrored: settings.mirrorDefault,
    showAngleLabels: true,
    minConfidence: settings.minConfidence,
    smoothingAlpha: settings.smoothingAlpha,
    onFrame: handleFrame,
  });

  const startRecording = async () => {
    setError(null);
    if (!cam.isRunning) {
      await cam.startCamera();
    }
    seriesRef.current = [];
    setSeries([]);
    setElapsedSec(0);
    startWallRef.current = Date.now();
    pausedAccumRef.current = 0;
    lastSampleRef.current = 0;
    setRecState('recording');
  };

  const pauseRecording = () => {
    pauseStartedRef.current = Date.now();
    setRecState('paused');
  };

  const resumeRecording = () => {
    pausedAccumRef.current += Date.now() - pauseStartedRef.current;
    setRecState('recording');
  };

  const stopRecording = () => {
    setRecState('finished');
  };

  const toggleJoint = (k: JointKey) => {
    setSelectedJoints((prev) =>
      prev.includes(k) ? prev.filter((item) => item !== k) : [...prev, k].slice(-4),
    );
  };

  const summary = useMemo(() => buildSessionSummary(series), [series]);
  const avgConfidence = useMemo(() => {
    if (series.length === 0) return 0;
    return series.reduce((s, p) => s + p.confidence, 0) / series.length;
  }, [series]);

  const chartData = useMemo(
    () =>
      series.map((pt) => {
        const row: Record<string, number | undefined> = { t: pt.t };
        for (const k of selectedJoints) {
          row[k] = pt.smoothed[k];
          if (showRaw) row[`${k}_raw`] = pt.raw[k];
        }
        return row;
      }),
    [selectedJoints, series, showRaw],
  );

  const handleSaveReport = async () => {
    if (series.length === 0) {
      setError('No movement samples were captured yet. Record a short session first.');
      return;
    }
    setSaving(true);
    setError(null);
    const nowIso = new Date().toISOString();
    const startIso = series[0]?.timestamp || nowIso;
    const endIso = series.at(-1)?.timestamp || nowIso;
    const insights = generateRuleBasedInsights(summary, avgConfidence, series.length);

    const session: AnalysisSession = {
      id: crypto.randomUUID(),
      title: sessionTitle.trim() || `Movement Session · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      session_type: cam.sourceType === 'uploaded_video' ? 'video' : 'movement',
      sport,
      source_type: cam.sourceType,
      started_at: startIso,
      ended_at: endIso,
      duration_sec: Math.max(0.5, elapsedSec),
      avg_confidence: Math.round(avgConfidence * 100) / 100,
      sample_count: series.length,
      summary,
      time_series: series,
      observations: lastObsRef.current,
      insights,
      limitations: STANDARD_2D_LIMITATIONS,
      created_at: nowIso,
    };

    try {
      await saveUserSession(isDemo, session);
      navigate(`/reports?id=${encodeURIComponent(session.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save session report.');
    } finally {
      setSaving(false);
    }
  };

  const lineColors = ['#0066F5', '#0A0D12', '#10B981', '#F59E0B'];

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            03 · Time-Series Biomechanics
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Movement Analysis
          </h1>
          <p className="mt-1 text-sm text-ink-muted max-w-[62ch]">
            Record joint-angle trajectories with real timestamps. Toggle between EMA-smoothed signals and raw landmark values.
          </p>
        </div>
        <SportSelector compact />
      </div>

      {/* Top row: video + controls */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="brackets-frame relative aspect-video overflow-hidden rounded-2xl border border-posey-strong bg-[#07090D]">
            <span className="bracket-tl" aria-hidden="true" />
            <span className="bracket-tr" aria-hidden="true" />
            <span className="bracket-bl" aria-hidden="true" />
            <span className="bracket-br" aria-hidden="true" />
            <video
              ref={cam.videoRef}
              playsInline
              muted
              className={`h-full w-full object-contain ${settings.mirrorDefault ? '-scale-x-100' : ''}`}
            />
            <canvas ref={cam.canvasRef} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />

            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 border border-white/15 px-3 py-1 font-mono-tech text-[11px] text-white">
                <span
                  className={`h-2 w-2 rounded-full ${
                    recState === 'recording'
                      ? 'bg-[#EF4444] animate-live-dot'
                      : recState === 'paused'
                        ? 'bg-[#F59E0B]'
                        : 'bg-white/40'
                  }`}
                />
                {recState.toUpperCase()} · {elapsedSec.toFixed(1)}s
              </span>
              <span className="rounded-full bg-black/75 border border-white/15 px-2.5 py-1 font-mono-tech text-[11px] text-white">
                {series.length} pts
              </span>
            </div>

            {cam.status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
                <Camera className="h-9 w-9 text-[#338CFF]" />
                <p className="font-display mt-3 text-lg font-semibold">Start a Camera or Load Video</p>
                <p className="mt-1 text-xs text-white/65 max-w-sm">
                  Click Start Session to automatically request camera permission and begin recording timestamped joint angles.
                </p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) cam.loadVideoFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-posey bg-[var(--surface)] p-3">
            <div className="flex flex-wrap items-center gap-2">
              {recState === 'idle' || recState === 'finished' ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Start Session
                </button>
              ) : recState === 'recording' ? (
                <>
                  <button
                    type="button"
                    onClick={pauseRecording}
                    className="btn-posey-outline inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium cursor-pointer"
                  >
                    <Pause className="h-4 w-4" />
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={resumeRecording}
                    className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-posey-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Video File
              </button>

              {cam.isRunning && (
                <button
                  type="button"
                  onClick={cam.stopCamera}
                  className="btn-posey-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Cam Off
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Save / Stats panel */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <h2 className="font-display text-base font-semibold text-ink">
              Session Metrics (Live)
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2">
              <div className="rounded-xl border border-posey bg-[var(--surface-elevated)] p-3">
                <p className="text-[11px] text-ink-subtle uppercase">Duration</p>
                <p className="font-mono-tech mt-1 text-xl font-semibold text-ink">
                  {elapsedSec.toFixed(1)}s
                </p>
              </div>
              <div className="rounded-xl border border-posey bg-[var(--surface-elevated)] p-3">
                <p className="text-[11px] text-ink-subtle uppercase">Samples</p>
                <p className="font-mono-tech mt-1 text-xl font-semibold text-ink">
                  {series.length}
                </p>
              </div>
              <div className="rounded-xl border border-posey bg-[var(--surface-elevated)] p-3">
                <p className="text-[11px] text-ink-subtle uppercase">Avg Confidence</p>
                <p className="font-mono-tech mt-1 text-xl font-semibold text-ink">
                  {series.length > 0 ? `${Math.round(avgConfidence * 100)}%` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-posey bg-[var(--surface-elevated)] p-3">
                <p className="text-[11px] text-ink-subtle uppercase">Stability Index</p>
                <p className="font-mono-tech mt-1 text-xl font-semibold text-ink">
                  {summary.overallConsistency !== null ? `${summary.overallConsistency}/100` : '—'}
                </p>
              </div>
            </div>

            {/* Save report form */}
            <div className="mt-4 space-y-2.5 border-t border-posey pt-4">
              <label className="block text-xs font-medium text-ink-muted" htmlFor="session-title">
                Report Title
              </label>
              <input
                id="session-title"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g., Squat Check — Set 1"
                className="w-full rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-[var(--blue)] focus:outline-none"
              />
              <button
                type="button"
                disabled={saving || series.length === 0}
                onClick={handleSaveReport}
                className="btn-posey-primary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <FileBarChart2 className="h-4 w-4" />
                {saving ? 'Generating Report…' : 'Save Session & View Report'}
              </button>
              {error && <p className="text-xs text-[#DC2626]">{error}</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <h3 className="font-display text-sm font-semibold text-ink">Select Joints to Plot (max 4)</h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ALL_JOINT_KEYS.map((k) => {
                const active = selectedJoints.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleJoint(k)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--blue)] bg-[var(--blue)] text-white'
                        : 'border-posey bg-[var(--surface-elevated)] text-ink-muted hover:border-posey-blue'
                    }`}
                  >
                    {JOINT_METADATA[k].label}
                  </button>
                );
              })}
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={showRaw}
                onChange={(e) => setShowRaw(e.target.checked)}
              />
              Overlay raw unsmoothed readings (dashed)
            </label>
          </div>
        </div>
      </div>

      {/* Time-series Recharts progression */}
      <div className="rounded-2xl border border-posey bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Joint-Angle Progression
            </h2>
            <p className="text-xs text-ink-subtle">
              Elapsed time (seconds) vs measured 2D angle (degrees)
            </p>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-posey text-sm text-ink-subtle">
            Press Start Session to record real joint-angle progression over time.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="t"
                  tickFormatter={(v) => `${v}s`}
                  stroke="var(--ink-subtle)"
                  fontSize={11}
                />
                <YAxis
                  domain={[0, 180]}
                  tickFormatter={(v) => `${v}°`}
                  stroke="var(--ink-subtle)"
                  fontSize={11}
                />
                <Tooltip formatter={(value: number) => `${value?.toFixed?.(1) ?? value}°`} labelFormatter={(l) => `t = ${l}s`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {selectedJoints.map((k, idx) => (
                  <React.Fragment key={k}>
                    <Line
                      type="monotone"
                      dataKey={k}
                      name={JOINT_METADATA[k].label}
                      stroke={lineColors[idx % lineColors.length]}
                      strokeWidth={2.2}
                      dot={false}
                      isAnimationActive={false}
                    />
                    {showRaw && (
                      <Line
                        type="linear"
                        dataKey={`${k}_raw`}
                        name={`${JOINT_METADATA[k].label} (raw)`}
                        stroke={lineColors[idx % lineColors.length]}
                        strokeWidth={1}
                        strokeOpacity={0.4}
                        strokeDasharray="4 4"
                        dot={false}
                        isAnimationActive={false}
                      />
                    )}
                  </React.Fragment>
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Per-joint summary stats table */}
      {Object.values(summary.joints).length > 0 && (
        <div className="rounded-2xl border border-posey bg-[var(--surface)] p-5 overflow-x-auto">
          <h2 className="font-display text-lg font-semibold text-ink mb-3">
            Recorded Joint Summary
          </h2>
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-posey text-[11px] uppercase tracking-wider text-ink-subtle">
                <th className="py-2 pr-4">Joint</th>
                <th className="py-2 pr-4">Min</th>
                <th className="py-2 pr-4">Max</th>
                <th className="py-2 pr-4">Average</th>
                <th className="py-2 pr-4">ROM</th>
                <th className="py-2 pr-4">Std Dev</th>
                <th className="py-2">Samples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-mono-tech">
              {Object.values(summary.joints).map((j) =>
                j ? (
                  <tr key={j.key} className="hover:bg-[var(--surface-2)]/60">
                    <td className="py-2.5 pr-4 font-sans font-medium text-ink">{j.label}</td>
                    <td className="py-2.5 pr-4 text-ink-muted">{j.min.toFixed(1)}°</td>
                    <td className="py-2.5 pr-4 text-ink-muted">{j.max.toFixed(1)}°</td>
                    <td className="py-2.5 pr-4 text-ink font-medium">{j.avg.toFixed(1)}°</td>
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
    </div>
  );
}
