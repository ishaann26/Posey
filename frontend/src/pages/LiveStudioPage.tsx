import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  FlipHorizontal,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ALL_JOINT_KEYS } from '../cv/angleEngine';
import { usePoseCamera } from '../hooks/usePoseCamera';
import { useSport } from '../context/SportContext';
import { JointAngleCard } from '../components/JointAngleCard';
import { SportSelector } from '../components/SportSelector';
import { SPORT_META } from '../types';

export function LiveStudioPage() {
  const { sport, settings, updateSettings } = useSport();
  const [mirrored, setMirrored] = useState(settings.mirrorDefault);
  const [showAngles, setShowAngles] = useState(settings.showAngleLabels);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [groupFilter, setGroupFilter] = useState<'all' | 'upper' | 'lower'>('all');
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cam = usePoseCamera({
    mirrored,
    showAngleLabels: showAngles,
    minConfidence: settings.minConfidence,
    smoothingAlpha: settings.smoothingAlpha,
  });

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) cam.loadVideoFile(file);
    e.target.value = '';
  };

  const visibleJoints = ALL_JOINT_KEYS.filter((k) => {
    const m = cam.angles[k];
    if (groupFilter === 'all') return true;
    return m.group === groupFilter;
  });

  const sportMeta = SPORT_META[sport];

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
            01 · Real-Time Pose Studio
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
            Live Analysis Studio
          </h1>
          <p className="mt-1 text-sm text-ink-muted max-w-[60ch]">
            Runs MediaPipe 33-landmark Pose Landmarker directly in your browser. Raw camera video is never uploaded.
          </p>
        </div>

        <SportSelector compact />
      </div>

      {/* Main studio grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
        {/* Camera + Canvas Stage */}
        <div className="space-y-3">
          <div
            ref={stageRef}
            className="brackets-frame relative aspect-video w-full overflow-hidden rounded-2xl border border-posey-strong bg-[#07090D]"
          >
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

            {/* Top HUD telemetry bar */}
            <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 border border-white/15 px-3 py-1 font-mono-tech text-[11px] font-medium text-white backdrop-blur-sm">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      cam.status === 'active'
                        ? 'bg-[#22C55E] animate-live-dot'
                        : cam.status === 'video-active'
                          ? 'bg-[#338CFF] animate-live-dot'
                          : cam.status === 'loading-model' || cam.status === 'requesting'
                            ? 'bg-[#F59E0B] animate-live-dot'
                            : 'bg-white/40'
                    }`}
                  />
                  {cam.status === 'active'
                    ? 'CAMERA LIVE'
                    : cam.status === 'video-active'
                      ? 'PRERECORDED VIDEO'
                      : cam.status === 'loading-model'
                        ? 'LOADING POSE MODEL'
                        : cam.status === 'requesting'
                          ? 'REQUESTING PERMISSION'
                          : 'CAMERA OFF'}
                </span>

                {cam.isRunning && (
                  <span className="rounded-full bg-black/75 border border-white/15 px-2.5 py-1 font-mono-tech text-[11px] text-white/90">
                    {cam.fps} FPS · {cam.delegate}
                  </span>
                )}
              </div>

              {cam.isRunning && (
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-black/75 border border-white/15 px-2.5 py-1 font-mono-tech text-[11px] text-white/90">
                    CONF {Math.round(cam.avgConfidence * 100)}%
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 font-mono-tech text-[11px] ${
                      cam.personDetected
                        ? 'bg-[#0066F5]/80 border-[#338CFF] text-white'
                        : 'bg-[#B45309]/80 border-[#FBBF24] text-white'
                    }`}
                  >
                    {cam.personDetected ? '33 LANDMARKS' : 'NO PERSON'}
                  </span>
                </div>
              )}
            </div>

            {/* Idle / Loading / No person overlay */}
            {cam.status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                  <Camera className="h-6 w-6 text-[#338CFF]" />
                </div>
                <h2 className="font-display mt-4 text-xl font-semibold">
                  Ready for Live Biomechanics Tracking
                </h2>
                <p className="mt-2 max-w-md text-sm text-white/65">
                  Stand 2–3 meters back so your shoulders, hips, knees, and ankles stay visible. Processing stays 100% on your device.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => cam.startCamera()}
                    className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    Start Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#338CFF] hover:bg-[#338CFF]/15 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    Analyze Video File
                  </button>
                </div>
              </div>
            )}

            {(cam.status === 'requesting' || cam.status === 'loading-model') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D]/85 p-6 text-center text-white backdrop-blur-sm">
                <span className="h-3 w-3 rounded-full bg-[#338CFF] animate-live-dot" />
                <p className="font-display mt-4 text-lg font-medium">
                  {cam.status === 'requesting'
                    ? 'Waiting for browser camera permission…'
                    : 'Initializing MediaPipe Pose Landmarker…'}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  First load downloads the lightweight pose model (~5 MB) directly into browser cache.
                </p>
              </div>
            )}

            {cam.status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DC2626]/20 border border-[#DC2626]/40 text-[#F87171]">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <p className="font-display mt-3 text-lg font-semibold">Camera Access Issue</p>
                <p className="mt-1.5 max-w-md text-sm text-white/70">{cam.errorMessage}</p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => cam.startCamera()}
                    className="btn-posey-blue rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border border-white/20 px-4 py-2 text-sm font-medium text-white hover:border-[#338CFF] cursor-pointer"
                  >
                    Upload Video Instead
                  </button>
                </div>
              </div>
            )}

            {cam.isRunning && !cam.personDetected && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
                <div className="rounded-xl border border-[#FBBF24]/50 bg-black/80 px-4 py-2 text-xs font-medium text-[#FDE68A] backdrop-blur-sm">
                  No person detected. Please position yourself inside the camera frame.
                </div>
              </div>
            )}
          </div>

          {/* Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-posey bg-[var(--surface)] p-3">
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
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] cursor-pointer"
                >
                  <CameraOff className="h-4 w-4" />
                  Stop {cam.sourceType === 'uploaded_video' ? 'Video' : 'Camera'}
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-posey-outline inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {cam.videoFileName ? 'Swap Video' : 'Test Video'}
              </button>

              {cam.devices.length > 1 && (
                <select
                  aria-label="Select camera"
                  value={cam.selectedDeviceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    cam.setSelectedDeviceId(id);
                    if (cam.status === 'active') cam.startCamera(id);
                  }}
                  className="rounded-xl border border-posey bg-[var(--surface-elevated)] px-3 py-2 text-xs text-ink"
                >
                  {cam.devices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMirrored((m) => !m)}
                aria-pressed={mirrored}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  mirrored
                    ? 'border-[var(--blue-border)] bg-[var(--blue-soft)] text-[var(--blue)]'
                    : 'border-posey bg-[var(--surface-elevated)] text-ink-muted hover:text-ink'
                }`}
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                Mirror
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !showAngles;
                  setShowAngles(next);
                  updateSettings({ showAngleLabels: next });
                }}
                aria-pressed={showAngles}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  showAngles
                    ? 'border-[var(--blue-border)] bg-[var(--blue-soft)] text-[var(--blue)]'
                    : 'border-posey bg-[var(--surface-elevated)] text-ink-muted hover:text-ink'
                }`}
              >
                {showAngles ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                Labels
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen"
                className="btn-posey-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Privacy & sport context line */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-posey bg-[var(--surface)] px-4 py-2.5 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--blue)] shrink-0" />
              Video frames stay locally in browser memory. Camera shuts off immediately when you leave this page.
            </span>
            <span className="font-mono-tech text-[11px] text-ink-subtle">
              Mode: {sportMeta.name} · {sportMeta.availability}
            </span>
          </div>
        </div>

        {/* Live Joint-Angle Telemetry Panel */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Live Joint Angles
                </h2>
                <p className="text-[11px] text-ink-subtle">
                  3-point vector geometry (aspect-ratio corrected)
                </p>
              </div>
              <div className="flex rounded-lg border border-posey bg-[var(--surface-elevated)] p-0.5 text-[11px]">
                {(['all', 'upper', 'lower'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroupFilter(g)}
                    className={`rounded-md px-2 py-1 font-medium capitalize transition-colors cursor-pointer ${
                      groupFilter === g
                        ? 'bg-[var(--blue)] text-white'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              {visibleJoints.map((k) => (
                <div key={k} className={k === 'neckAlignment' ? 'col-span-2' : ''}>
                  <JointAngleCard
                    measurement={cam.angles[k]}
                    minConfidence={settings.minConfidence}
                  />
                </div>
              ))}
            </div>

            {/* Color legend */}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-posey pt-3 text-[11px] text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--blue)]" />
                Normal (≥{Math.round(settings.minConfidence * 100)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
                Low conf.
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                Occluded
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-posey bg-[var(--surface)] p-4">
            <h3 className="font-display text-sm font-semibold text-ink">
              {sportMeta.name} Focus Notes
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
              {sportMeta.metrics.map((m) => (
                <li key={m} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--blue)] shrink-0" />
                  {m}
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-posey pt-2.5 text-[11px] leading-relaxed text-ink-subtle">
              {sportMeta.methodologyNote}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
