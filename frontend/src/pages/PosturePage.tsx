import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  FlipHorizontal,
  Info,
  Save,
  ScanLine,
  Upload,
  X,
} from 'lucide-react';
import { usePoseCamera } from '../hooks/usePoseCamera';
import { analyzePostureFrame } from '../cv/postureAnalyzer';
import { STANDARD_2D_LIMITATIONS } from '../cv/insightsEngine';
import { useSport } from '../context/SportContext';
import { useAuth } from '../context/AuthContext';
import { saveUserSession } from '../services/api';
import type { AnalysisSession, PostureObservation } from '../types';

export function PosturePage() {
  const { sport, settings } = useSport();
  const { isDemo } = useAuth();
  const [mirrored, setMirrored] = useState(settings.mirrorDefault);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [snapshotObs, setSnapshotObs] = useState<PostureObservation[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cam = usePoseCamera({
    mirrored,
    showAngleLabels: true,
    minConfidence: settings.minConfidence,
    smoothingAlpha: settings.smoothingAlpha,
    highlightMidlines: true,
  });

  const liveObservations = useMemo(
    () => analyzePostureFrame(cam.landmarks, cam.angles, settings.minConfidence),
    [cam.angles, cam.landmarks, settings.minConfidence],
  );

  const handleCapture = () => {
    const img = cam.captureSnapshot();
    if (!img) return;
    setSnapshotUrl(img);
    setSnapshotObs(liveObservations);
    setSaveMessage(null);
  };

  const handleSaveSnapshot = async () => {
    if (!snapshotUrl) return;
    setSaving(true);
    setSaveMessage(null);
    const now = new Date().toISOString();
    const session: AnalysisSession = {
      id: crypto.randomUUID(),
      title: `Posture Snapshot · ${new Date().toLocaleDateString()}`,
      session_type: 'posture',
      sport,
      source_type: cam.sourceType,
      started_at: now,
      ended_at: now,
      duration_sec: 1,
      avg_confidence: cam.avgConfidence || 0,
      sample_count: 1,
      summary: {
        joints: {},
        leftRightDiffs: [],
        overallConsistency: null,
        peakRomJoint: null,
        primaryAnglesSnapshot: {
          leftElbow: cam.angles.leftElbow.angle ?? undefined,
          rightElbow: cam.angles.rightElbow.angle ?? undefined,
          leftKnee: cam.angles.leftKnee.angle ?? undefined,
          rightKnee: cam.angles.rightKnee.angle ?? undefined,
          neckAlignment: cam.angles.neckAlignment.angle ?? undefined,
        },
      },
      time_series: [],
      observations: snapshotObs,
      insights: [],
      limitations: STANDARD_2D_LIMITATIONS,
      snapshot_data: snapshotUrl,
      created_at: now,
    };

    try {
      await saveUserSession(isDemo, session);
      setSaveMessage('Posture snapshot saved to your History & Reports.');
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save snapshot.');
    } finally {
      setSaving(false);
    }
  };

  const downloadSnapshot = () => {
    if (!snapshotUrl) return;
    const a = document.createElement('a');
    a.href = snapshotUrl;
    a.download = `posey-posture-${Date.now()}.jpg`;
    a.click();
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            02 · Alignment Check
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Posture Analysis
          </h1>
          <p className="mt-1 text-sm text-ink-muted max-w-[65ch]">
            Face the camera squarely and keep both shoulders, hips, and knees inside the frame for real-time alignment observations.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-posey bg-[var(--surface)] px-3 py-2 text-xs text-ink-muted">
          <Info className="h-3.5 w-3.5 text-[var(--blue)] shrink-0" />
          Observational only — never a medical diagnosis.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        {/* Camera stage */}
        <div className="space-y-3">
          <div className="brackets-frame relative aspect-video w-full overflow-hidden rounded-2xl border border-posey-strong bg-[#07090D]">
            <span className="bracket-tl" aria-hidden="true" />
            <span className="bracket-tr" aria-hidden="true" />
            <span className="bracket-bl" aria-hidden="true" />
            <span className="bracket-br" aria-hidden="true" />

            <video
              ref={cam.videoRef}
              playsInline
              muted
              className={`h-full w-full object-contain ${mirrored ? '-scale-x-100' : ''}`}
            />
            <canvas
              ref={cam.canvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {cam.status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
                <ScanLine className="h-10 w-10 text-[#338CFF]" />
                <h2 className="font-display mt-3 text-xl font-semibold">
                  Stand Square to the Camera
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-white/65">
                  Horizontal reference guides will align to your shoulder and hip midlines once tracking begins.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5 justify-center">
                  <button
                    type="button"
                    onClick={() => cam.startCamera()}
                    className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    Start Posture Check
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm text-white hover:border-[#338CFF] cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    Analyze Video
                  </button>
                </div>
              </div>
            )}

            {cam.status === 'loading-model' || cam.status === 'requesting' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D]/85 text-white">
                <span className="h-3 w-3 rounded-full bg-[#338CFF] animate-live-dot" />
                <p className="mt-3 text-sm">Loading camera & pose model…</p>
              </div>
            ) : null}

            {cam.status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
                <p className="text-sm text-[#FCA5A5]">{cam.errorMessage}</p>
                <button
                  type="button"
                  onClick={() => cam.startCamera()}
                  className="btn-posey-blue mt-4 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  Retry Camera
                </button>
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
              {!cam.isRunning ? (
                <button
                  type="button"
                  onClick={() => cam.startCamera()}
                  className="btn-posey-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  Start Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cam.stopCamera}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                >
                  <CameraOff className="h-4 w-4" />
                  Stop
                </button>
              )}

              <button
                type="button"
                disabled={!cam.isRunning || !cam.personDetected}
                onClick={handleCapture}
                className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <ScanLine className="h-4 w-4" />
                Capture Posture Snapshot
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMirrored((m) => !m)}
              className="btn-posey-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
            >
              <FlipHorizontal className="h-3.5 w-3.5" />
              Mirror {mirrored ? 'On' : 'Off'}
            </button>
          </div>

          {/* Captured Snapshot Card */}
          {snapshotUrl && (
            <div className="rounded-2xl border border-[var(--blue-border)] bg-[var(--surface)] p-4 animate-enter">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--blue)]" />
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Captured Posture Snapshot
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSnapshotUrl(null)}
                  className="rounded-lg p-1 text-ink-muted hover:text-ink cursor-pointer"
                  aria-label="Close snapshot"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[240px_1fr]">
                <img
                  src={snapshotUrl}
                  alt="Captured posture frame with skeleton overlay"
                  className="w-full rounded-xl border border-posey object-cover"
                />
                <div className="flex flex-col justify-between gap-3">
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {snapshotObs.map((o) => (
                      <li key={o.id}>
                        <strong className="text-ink">{o.metric}:</strong> {o.observation}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSnapshot}
                      className="btn-posey-blue inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'Saving…' : 'Save to History'}
                    </button>
                    <button
                      type="button"
                      onClick={downloadSnapshot}
                      className="btn-posey-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download JPG
                    </button>
                  </div>
                  {saveMessage && (
                    <p className="text-xs font-medium text-[var(--blue)]">{saveMessage}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Alignment Observations */}
        <aside className="space-y-3">
          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-ink">
                Alignment Observations
              </h2>
              <span className="font-mono-tech text-[11px] text-ink-subtle">
                CONF {Math.round(cam.avgConfidence * 100)}%
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {liveObservations.map((obs) => (
                <div
                  key={obs.id}
                  className="viewfinder-card rounded-xl border border-posey bg-[var(--surface-elevated)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{obs.metric}</span>
                    <span
                      className={`font-mono-tech rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        obs.status === 'balanced'
                          ? 'bg-[#15803D]/15 text-[var(--success)]'
                          : obs.status === 'notice'
                            ? 'bg-[#D97706]/15 text-[var(--warning)]'
                            : 'bg-[var(--surface-2)] text-ink-subtle'
                      }`}
                    >
                      {obs.valueText}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {obs.observation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4 text-xs leading-relaxed text-ink-subtle">
            <p className="font-semibold text-ink mb-1">Checklist for best results</p>
            <ul className="space-y-1 list-disc pl-4">
              <li>Face the camera directly with feet shoulder-width apart.</li>
              <li>Ensure your head, hips, knees, and ankles fit inside the frame.</li>
              <li>Keep lighting in front of you rather than behind you.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
