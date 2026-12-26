import React, { useState } from 'react';

interface JointNode {
  id: string;
  label: string;
  x: number;
  y: number;
  sampleAngle: string;
  note: string;
}

const JOINTS: JointNode[] = [
  { id: 'head', label: 'Head / Neck Axis', x: 200, y: 74, sampleAngle: '176°', note: 'Ear–shoulder–hip alignment line for upright posture screening.' },
  { id: 'lShoulder', label: 'Left Shoulder', x: 158, y: 128, sampleAngle: '82°', note: 'Hip–shoulder–elbow angle tracks arm elevation and symmetry.' },
  { id: 'rShoulder', label: 'Right Shoulder', x: 242, y: 128, sampleAngle: '84°', note: 'Compared directly against the left shoulder to spot height tilt.' },
  { id: 'lElbow', label: 'Left Elbow', x: 124, y: 196, sampleAngle: '148°', note: 'Three-point vector angle (shoulder–elbow–wrist) updated live.' },
  { id: 'rElbow', label: 'Right Elbow', x: 274, y: 184, sampleAngle: '132°', note: 'Essential cue for bowling action, throwing, and arm-swing tracking.' },
  { id: 'lHip', label: 'Left Hip', x: 172, y: 246, sampleAngle: '169°', note: 'Tracks torso inclination and lower-body hinge depth.' },
  { id: 'rHip', label: 'Right Hip', x: 228, y: 246, sampleAngle: '171°', note: 'Horizontal reference line detects apparent pelvic tilt.' },
  { id: 'lKnee', label: 'Left Knee', x: 162, y: 334, sampleAngle: '166°', note: 'Hip–knee–ankle angle monitors flexion range during squats & jumps.' },
  { id: 'rKnee', label: 'Right Knee', x: 238, y: 334, sampleAngle: '168°', note: 'Side-by-side comparison flags left-right difference ≥ 8°.' },
  { id: 'lAnkle', label: 'Left Ankle', x: 154, y: 416, sampleAngle: '94°', note: 'Knee–ankle–foot index tracks stance stability and dorsiflexion.' },
  { id: 'rAnkle', label: 'Right Ankle', x: 246, y: 416, sampleAngle: '95°', note: 'Requires lower-body framing for reliable ankle readings.' },
];

const EDGES: Array<[number, number, number, number]> = [
  [200, 74, 200, 118],
  [158, 128, 242, 128],
  [158, 128, 172, 246],
  [242, 128, 228, 246],
  [172, 246, 228, 246],
  [158, 128, 124, 196],
  [124, 196, 108, 256],
  [242, 128, 274, 184],
  [274, 184, 298, 140],
  [172, 246, 162, 334],
  [162, 334, 154, 416],
  [154, 416, 134, 428],
  [228, 246, 238, 334],
  [238, 334, 246, 416],
  [246, 416, 268, 428],
];

/**
 * Interactive landing-page schematic demonstrating how POSEY maps 33 landmarks
 * and computes 3-point vector angles. Clearly labeled as an illustrative diagram.
 */
export function HeroPoseDemo() {
  const [active, setActive] = useState<JointNode>(JOINTS[7]);

  return (
    <div className="brackets-frame relative overflow-hidden rounded-3xl border border-posey-strong bg-[var(--surface)] p-5 md:p-6">
      <span className="bracket-tl" aria-hidden="true" />
      <span className="bracket-tr" aria-hidden="true" />
      <span className="bracket-bl" aria-hidden="true" />
      <span className="bracket-br" aria-hidden="true" />

      <div className="flex items-center justify-between gap-2 pb-3 border-b border-posey">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--blue)] animate-live-dot" />
          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-ink-muted">
            Interactive Landmark Schematic
          </span>
        </div>
        <span className="font-mono-tech text-[10px] text-ink-subtle">
          HOVER ANY JOINT
        </span>
      </div>

      <div className="relative mt-2 flex flex-col items-center">
        <svg
          viewBox="0 0 400 460"
          className="w-full max-w-[340px] select-none"
          aria-label="Interactive human skeleton landmark diagram"
        >
          {/* Subtle calibration grid */}
          <defs>
            <pattern id="posey-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="400" height="460" fill="url(#posey-grid)" rx="16" />

          {/* Vertical midline */}
          <line x1="200" y1="30" x2="200" y2="438" stroke="var(--border-strong)" strokeDasharray="4 5" strokeWidth="1" />
          {/* Horizontal shoulder & hip guides */}
          <line x1="88" y1="128" x2="312" y2="128" stroke="var(--blue-border)" strokeDasharray="4 5" strokeWidth="1" />
          <line x1="110" y1="246" x2="290" y2="246" stroke="var(--border-strong)" strokeDasharray="4 5" strokeWidth="1" />

          {/* Subtle stylized silhouette */}
          <circle cx="200" cy="74" r="24" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="1.2" />
          <path
            d="M158 128 Q200 112 242 128 L228 246 Q200 262 172 246 Z"
            fill="var(--surface-2)"
            opacity="0.72"
          />

          {/* Skeleton edges */}
          {EDGES.map(([x1, y1, x2, y2], idx) => (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--blue)"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />
          ))}

          {/* Extremity dots */}
          <circle cx="108" cy="256" r="4" fill="var(--ink)" />
          <circle cx="298" cy="140" r="4" fill="var(--ink)" />
          <circle cx="134" cy="428" r="3.5" fill="var(--ink)" />
          <circle cx="268" cy="428" r="3.5" fill="var(--ink)" />

          {/* Interactive joint nodes */}
          {JOINTS.map((j) => {
            const isSel = active.id === j.id;
            return (
              <g
                key={j.id}
                onMouseEnter={() => setActive(j)}
                onFocus={() => setActive(j)}
                onClick={() => setActive(j)}
                tabIndex={0}
                role="button"
                aria-label={`Inspect ${j.label}`}
                className="cursor-pointer outline-none"
              >
                {isSel && (
                  <circle cx={j.x} cy={j.y} r="17" fill="var(--blue)" opacity="0.16" />
                )}
                <circle
                  cx={j.x}
                  cy={j.y}
                  r={isSel ? 8.5 : 6.2}
                  fill={isSel ? 'var(--blue)' : 'var(--bg)'}
                  stroke={isSel ? '#FFFFFF' : 'var(--blue)'}
                  strokeWidth="2.4"
                  style={{ transition: 'all 180ms ease' }}
                />
              </g>
            );
          })}
        </svg>

        {/* Active joint telemetry bar */}
        <div className="mt-3 w-full rounded-2xl border border-posey bg-[var(--surface-elevated)] p-3.5 transition-all">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-sm font-semibold text-ink">{active.label}</span>
            <span className="font-mono-tech text-lg font-bold text-[var(--blue)]">
              {active.sampleAngle}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{active.note}</p>
        </div>
      </div>

      <p className="mt-3 text-center text-[10.5px] text-ink-subtle">
        Illustrative diagram — real joint angles are computed live from your webcam inside Live Analysis.
      </p>
    </div>
  );
}
