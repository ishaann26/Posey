import type { JointAngleMeasurement, JointAnglesMap, JointKey, PoseLandmark } from '../types';

// Standard MediaPipe Pose 33-landmark indices
export const LM = {
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export const JOINT_METADATA: Record<JointKey, { label: string; group: 'upper' | 'lower' }> = {
  leftElbow: { label: 'Left Elbow', group: 'upper' },
  rightElbow: { label: 'Right Elbow', group: 'upper' },
  leftShoulder: { label: 'Left Shoulder', group: 'upper' },
  rightShoulder: { label: 'Right Shoulder', group: 'upper' },
  neckAlignment: { label: 'Neck Alignment', group: 'upper' },
  leftHip: { label: 'Left Hip', group: 'lower' },
  rightHip: { label: 'Right Hip', group: 'lower' },
  leftKnee: { label: 'Left Knee', group: 'lower' },
  rightKnee: { label: 'Right Knee', group: 'lower' },
  leftAnkle: { label: 'Left Ankle', group: 'lower' },
  rightAnkle: { label: 'Right Ankle', group: 'lower' },
};

export const ALL_JOINT_KEYS = Object.keys(JOINT_METADATA) as JointKey[];

function isValidPoint(p: PoseLandmark | undefined): p is PoseLandmark {
  return Boolean(
    p &&
      Number.isFinite(p.x) &&
      Number.isFinite(p.y),
  );
}

/**
 * Computes angle ABC in degrees (at vertex B) using vectors BA and BC.
 * Accounts for frame aspect ratio so 2D screen angles are geometrically accurate
 * on non-square camera feeds (e.g., 16:9 webcams).
 * Returns null if coordinates are invalid, degenerate, or yield NaN.
 */
export function calculateAngleDeg(
  a: PoseLandmark | undefined,
  b: PoseLandmark | undefined,
  c: PoseLandmark | undefined,
  aspectRatio = 16 / 9,
): number | null {
  if (!isValidPoint(a) || !isValidPoint(b) || !isValidPoint(c)) return null;

  const bax = (a.x - b.x) * aspectRatio;
  const bay = a.y - b.y;
  const bcx = (c.x - b.x) * aspectRatio;
  const bcy = c.y - b.y;

  const magBA = Math.hypot(bax, bay);
  const magBC = Math.hypot(bcx, bcy);
  const EPS = 1e-6;
  if (magBA < EPS || magBC < EPS) return null;

  const cosTheta = Math.max(-1, Math.min(1, (bax * bcx + bay * bcy) / (magBA * magBC)));
  const deg = (Math.acos(cosTheta) * 180) / Math.PI;
  if (!Number.isFinite(deg)) return null;
  return Math.round(deg * 10) / 10;
}

function avgVisibility(...points: (PoseLandmark | undefined)[]): number {
  const vals = points
    .map((p) => (p && typeof p.visibility === 'number' && Number.isFinite(p.visibility) ? p.visibility : 0))
    .filter((v) => v >= 0);
  if (vals.length === 0) return 0;
  const minVal = Math.min(...vals);
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  // Blend min and mean so one occluded point lowers confidence honestly
  return Math.max(0, Math.min(1, minVal * 0.65 + mean * 0.35));
}

function midpoint(a: PoseLandmark | undefined, b: PoseLandmark | undefined): PoseLandmark | undefined {
  if (!isValidPoint(a) || !isValidPoint(b)) return undefined;
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility ?? 0, b.visibility ?? 0),
  };
}

/**
 * Calculates all 11 biomechanical joint angles from MediaPipe's 33 normalized landmarks.
 * Note: Landmarks remain in original image coordinates; mirroring is handled strictly in rendering.
 */
export function computeJointAngles(
  landmarks: PoseLandmark[] | null | undefined,
  options: { minConfidence?: number; aspectRatio?: number; now?: number } = {},
): JointAnglesMap {
  const minConf = options.minConfidence ?? 0.5;
  const aspect = Number.isFinite(options.aspectRatio) && (options.aspectRatio ?? 0) > 0 ? options.aspectRatio! : 16 / 9;
  const now = options.now ?? Date.now();

  const build = (
    key: JointKey,
    a: PoseLandmark | undefined,
    b: PoseLandmark | undefined,
    c: PoseLandmark | undefined,
  ): JointAngleMeasurement => {
    const conf = avgVisibility(a, b, c);
    const angle = conf >= minConf ? calculateAngleDeg(a, b, c, aspect) : null;
    return {
      key,
      label: JOINT_METADATA[key].label,
      group: JOINT_METADATA[key].group,
      angle,
      confidence: Math.round(conf * 100) / 100,
      updatedAt: now,
      vertex: isValidPoint(b) ? { x: b.x, y: b.y } : undefined,
    };
  };

  if (!landmarks || landmarks.length < 33) {
    const empty = {} as JointAnglesMap;
    for (const k of ALL_JOINT_KEYS) {
      empty[k] = {
        key: k,
        label: JOINT_METADATA[k].label,
        group: JOINT_METADATA[k].group,
        angle: null,
        confidence: 0,
        updatedAt: now,
      };
    }
    return empty;
  }

  const midShoulder = midpoint(landmarks[LM.LEFT_SHOULDER], landmarks[LM.RIGHT_SHOULDER]);
  const midHip = midpoint(landmarks[LM.LEFT_HIP], landmarks[LM.RIGHT_HIP]);
  const midEar = midpoint(landmarks[LM.LEFT_EAR], landmarks[LM.RIGHT_EAR]);

  // Neck alignment: angle between Hip-Mid -> Shoulder-Mid -> Ear-Mid (near 180° = upright neutral)
  return {
    leftElbow: build('leftElbow', landmarks[LM.LEFT_SHOULDER], landmarks[LM.LEFT_ELBOW], landmarks[LM.LEFT_WRIST]),
    rightElbow: build('rightElbow', landmarks[LM.RIGHT_SHOULDER], landmarks[LM.RIGHT_ELBOW], landmarks[LM.RIGHT_WRIST]),
    leftShoulder: build('leftShoulder', landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_SHOULDER], landmarks[LM.LEFT_ELBOW]),
    rightShoulder: build('rightShoulder', landmarks[LM.RIGHT_HIP], landmarks[LM.RIGHT_SHOULDER], landmarks[LM.RIGHT_ELBOW]),
    neckAlignment: build('neckAlignment', midHip, midShoulder, midEar),
    leftHip: build('leftHip', landmarks[LM.LEFT_SHOULDER], landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_KNEE]),
    rightHip: build('rightHip', landmarks[LM.RIGHT_SHOULDER], landmarks[LM.RIGHT_HIP], landmarks[LM.RIGHT_KNEE]),
    leftKnee: build('leftKnee', landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_KNEE], landmarks[LM.LEFT_ANKLE]),
    rightKnee: build('rightKnee', landmarks[LM.RIGHT_HIP], landmarks[LM.RIGHT_KNEE], landmarks[LM.RIGHT_ANKLE]),
    leftAnkle: build('leftAnkle', landmarks[LM.LEFT_KNEE], landmarks[LM.LEFT_ANKLE], landmarks[LM.LEFT_FOOT_INDEX]),
    rightAnkle: build('rightAnkle', landmarks[LM.RIGHT_KNEE], landmarks[LM.RIGHT_ANKLE], landmarks[LM.RIGHT_FOOT_INDEX]),
  };
}

/**
 * Exponential Moving Average (EMA) smoother to damp landmark jitter
 * while keeping raw readings accessible for scientific transparency.
 */
export class AngleSmoother {
  private prev: Partial<Record<JointKey, number>> = {};

  smooth(angles: JointAnglesMap, alpha = 0.35): Partial<Record<JointKey, number>> {
    const a = Math.max(0.05, Math.min(1, alpha));
    const out: Partial<Record<JointKey, number>> = {};
    for (const key of ALL_JOINT_KEYS) {
      const val = angles[key].angle;
      if (val === null || !Number.isFinite(val)) {
        continue;
      }
      const prev = this.prev[key];
      const next = prev === undefined ? val : prev + a * (val - prev);
      this.prev[key] = next;
      out[key] = Math.round(next * 10) / 10;
    }
    return out;
  }

  reset() {
    this.prev = {};
  }
}

export function averagePoseConfidence(landmarks: PoseLandmark[] | null | undefined): number {
  if (!landmarks || landmarks.length === 0) return 0;
  // Core body landmarks: shoulders, elbows, wrists, hips, knees, ankles
  const core = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  const vals = core
    .map((idx) => landmarks[idx]?.visibility ?? 0)
    .filter((v) => Number.isFinite(v));
  if (vals.length === 0) return 0;
  return vals.reduce((s, v) => s + v, 0) / vals.length;
}
