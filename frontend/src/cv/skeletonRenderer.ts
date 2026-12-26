import type { JointAnglesMap, PoseLandmark } from '../types';
import { LM } from './angleEngine';

// Full 33-landmark skeletal connection topology (head, torso, arms, legs, heels, feet)
export const POSE_CONNECTIONS: ReadonlyArray<[number, number]> = [
  // Face / head
  [LM.NOSE, LM.LEFT_EYE_INNER],
  [LM.LEFT_EYE_INNER, LM.LEFT_EYE],
  [LM.LEFT_EYE, LM.LEFT_EYE_OUTER],
  [LM.LEFT_EYE_OUTER, LM.LEFT_EAR],
  [LM.NOSE, LM.RIGHT_EYE_INNER],
  [LM.RIGHT_EYE_INNER, LM.RIGHT_EYE],
  [LM.RIGHT_EYE, LM.RIGHT_EYE_OUTER],
  [LM.RIGHT_EYE_OUTER, LM.RIGHT_EAR],
  [LM.MOUTH_LEFT, LM.MOUTH_RIGHT],
  // Torso
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  // Left arm
  [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
  [LM.LEFT_ELBOW, LM.LEFT_WRIST],
  [LM.LEFT_WRIST, LM.LEFT_PINKY],
  [LM.LEFT_WRIST, LM.LEFT_INDEX],
  [LM.LEFT_WRIST, LM.LEFT_THUMB],
  [LM.LEFT_PINKY, LM.LEFT_INDEX],
  // Right arm
  [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
  [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
  [LM.RIGHT_WRIST, LM.RIGHT_PINKY],
  [LM.RIGHT_WRIST, LM.RIGHT_INDEX],
  [LM.RIGHT_WRIST, LM.RIGHT_THUMB],
  [LM.RIGHT_PINKY, LM.RIGHT_INDEX],
  // Left leg & foot
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.LEFT_ANKLE, LM.LEFT_HEEL],
  [LM.LEFT_ANKLE, LM.LEFT_FOOT_INDEX],
  [LM.LEFT_HEEL, LM.LEFT_FOOT_INDEX],
  // Right leg & foot
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  [LM.RIGHT_ANKLE, LM.RIGHT_HEEL],
  [LM.RIGHT_ANKLE, LM.RIGHT_FOOT_INDEX],
  [LM.RIGHT_HEEL, LM.RIGHT_FOOT_INDEX],
];

const SHORT_LABELS: Record<string, string> = {
  leftElbow: 'L.ELB',
  rightElbow: 'R.ELB',
  leftShoulder: 'L.SHD',
  rightShoulder: 'R.SHD',
  neckAlignment: 'NECK',
  leftHip: 'L.HIP',
  rightHip: 'R.HIP',
  leftKnee: 'L.KNEE',
  rightKnee: 'R.KNEE',
  leftAnkle: 'L.ANK',
  rightAnkle: 'R.ANK',
};

export interface RenderOptions {
  mirrored: boolean;
  showAngleLabels: boolean;
  minConfidence: number;
  isDark?: boolean;
  angles?: JointAnglesMap;
  highlightMidlines?: boolean;
}

/**
 * Draws the detected human skeleton over a Canvas aligned to the video element.
 * Color coding:
 *  - Signal Blue (#2B8AFF) for reliable tracking (>= minConfidence)
 *  - Warning Amber (#F59E0B) for marginal confidence
 *  - Subtle Red (#EF4444) when severely occluded
 */
export function renderSkeleton(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: PoseLandmark[] | null | undefined,
  options: RenderOptions,
) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length < 33) return;

  const { mirrored, showAngleLabels, minConfidence, angles, highlightMidlines } = options;

  const toX = (nx: number) => (mirrored ? (1 - nx) * width : nx * width);
  const toY = (ny: number) => ny * height;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Optional posture reference lines (shoulders & hips)
  if (highlightMidlines) {
    const ls = landmarks[LM.LEFT_SHOULDER];
    const rs = landmarks[LM.RIGHT_SHOULDER];
    const lh = landmarks[LM.LEFT_HIP];
    const rh = landmarks[LM.RIGHT_HIP];
    if ((ls.visibility ?? 0) >= minConfidence && (rs.visibility ?? 0) >= minConfidence) {
      const avgY = ((ls.y + rs.y) / 2) * height;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, avgY);
      ctx.lineTo(width, avgY);
      ctx.stroke();
    }
    if ((lh.visibility ?? 0) >= minConfidence && (rh.visibility ?? 0) >= minConfidence) {
      const avgY = ((lh.y + rh.y) / 2) * height;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(51, 140, 255, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, avgY);
      ctx.lineTo(width, avgY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Draw skeletal connections
  for (const [i, j] of POSE_CONNECTIONS) {
    const p1 = landmarks[i];
    const p2 = landmarks[j];
    if (!p1 || !p2) continue;
    const v1 = p1.visibility ?? 0;
    const v2 = p2.visibility ?? 0;
    const pairConf = Math.min(v1, v2);
    if (pairConf < 0.2) continue;

    const isGood = pairConf >= minConfidence;
    const isMarginal = pairConf >= 0.35 && pairConf < minConfidence;

    ctx.beginPath();
    ctx.moveTo(toX(p1.x), toY(p1.y));
    ctx.lineTo(toX(p2.x), toY(p2.y));

    if (isGood) {
      ctx.strokeStyle = 'rgba(51, 140, 255, 0.92)';
      ctx.lineWidth = Math.max(2.2, width * 0.0036);
    } else if (isMarginal) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
      ctx.lineWidth = Math.max(1.8, width * 0.0028);
    } else {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.lineWidth = 1.5;
    }
    ctx.stroke();
  }

  // Draw all 33 landmark nodes
  const baseRadius = Math.max(3.2, width * 0.0052);
  landmarks.forEach((p, idx) => {
    const v = p.visibility ?? 0;
    if (v < 0.2) return;
    const x = toX(p.x);
    const y = toY(p.y);
    const isFace = idx <= 10;
    const r = isFace ? baseRadius * 0.65 : baseRadius;

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (v >= minConfidence) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0066F5';
      ctx.stroke();
    } else if (v >= 0.35) {
      ctx.fillStyle = '#FDE68A';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#D97706';
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FCA5A5';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#DC2626';
      ctx.stroke();
    }
  });

  // Optional live joint-angle badges directly on canvas
  if (showAngleLabels && angles) {
    ctx.font = `600 ${Math.max(10.5, Math.round(width * 0.0145))}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'middle';

    const labelKeys: Array<keyof JointAnglesMap> = [
      'leftElbow',
      'rightElbow',
      'leftShoulder',
      'rightShoulder',
      'leftHip',
      'rightHip',
      'leftKnee',
      'rightKnee',
      'leftAnkle',
      'rightAnkle',
    ];

    for (const k of labelKeys) {
      const m = angles[k];
      if (!m || m.angle === null || !m.vertex) continue;
      const vx = toX(m.vertex.x);
      const vy = toY(m.vertex.y);
      const text = `${SHORT_LABELS[k] ?? k} ${Math.round(m.angle)}°`;
      const metrics = ctx.measureText(text);
      const padX = 6;
      const boxW = metrics.width + padX * 2;
      const boxH = 20;
      const offsetX = k.startsWith('left') ? (mirrored ? 12 : -boxW - 12) : (mirrored ? -boxW - 12 : 12);
      const bx = Math.max(6, Math.min(width - boxW - 6, vx + offsetX));
      const by = Math.max(6, Math.min(height - boxH - 6, vy - boxH / 2));

      ctx.fillStyle = 'rgba(7, 9, 13, 0.78)';
      ctx.strokeStyle = m.confidence >= minConfidence ? 'rgba(51, 140, 255, 0.85)' : 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F5F7FA';
      ctx.fillText(text, bx + padX, by + boxH / 2 + 0.5);
    }
  }

  ctx.restore();
}
