import type {
  InsightItem,
  JointKey,
  JointSummaryStats,
  SessionSummary,
  TimeSeriesPoint,
} from '../types';
import { ALL_JOINT_KEYS, JOINT_METADATA } from './angleEngine';

/**
 * Computes statistical summaries directly from recorded time-series samples.
 */
export function buildSessionSummary(series: TimeSeriesPoint[]): SessionSummary {
  const joints: Partial<Record<JointKey, JointSummaryStats>> = {};

  for (const key of ALL_JOINT_KEYS) {
    const vals: number[] = [];
    for (const pt of series) {
      const v = pt.smoothed[key] ?? pt.raw[key];
      if (typeof v === 'number' && Number.isFinite(v)) vals.push(v);
    }
    if (vals.length === 0) continue;

    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    const variance = vals.reduce((s, v) => s + (v - avg) ** 2, 0) / vals.length;
    const std = Math.sqrt(variance);

    joints[key] = {
      key,
      label: JOINT_METADATA[key].label,
      min: Math.round(min * 10) / 10,
      max: Math.round(max * 10) / 10,
      avg: Math.round(avg * 10) / 10,
      rom: Math.round((max - min) * 10) / 10,
      samples: vals.length,
      consistencyStd: Math.round(std * 10) / 10,
    };
  }

  const pairs: Array<[string, JointKey, JointKey]> = [
    ['Elbow', 'leftElbow', 'rightElbow'],
    ['Shoulder', 'leftShoulder', 'rightShoulder'],
    ['Hip', 'leftHip', 'rightHip'],
    ['Knee', 'leftKnee', 'rightKnee'],
    ['Ankle', 'leftAnkle', 'rightAnkle'],
  ];

  const leftRightDiffs = pairs.map(([label, lk, rk]) => {
    const l = joints[lk]?.avg ?? null;
    const r = joints[rk]?.avg ?? null;
    return {
      label,
      leftAvg: l,
      rightAvg: r,
      diff: l !== null && r !== null ? Math.round(Math.abs(l - r) * 10) / 10 : null,
    };
  });

  const stds = Object.values(joints)
    .filter((j): j is JointSummaryStats => Boolean(j && j.samples >= 5))
    .map((j) => j.consistencyStd);
  const overallConsistency =
    stds.length > 0
      ? Math.max(0, Math.min(100, Math.round(100 - (stds.reduce((s, v) => s + v, 0) / stds.length) * 1.4)))
      : null;

  let peakRomJoint: string | null = null;
  let maxRom = -1;
  for (const j of Object.values(joints)) {
    if (j && j.rom > maxRom) {
      maxRom = j.rom;
      peakRomJoint = `${j.label} (${j.rom.toFixed(1)}°)`;
    }
  }

  const last = series.at(-1);
  const primaryAnglesSnapshot = last ? { ...last.smoothed } : undefined;

  return {
    joints,
    leftRightDiffs,
    overallConsistency,
    peakRomJoint,
    primaryAnglesSnapshot,
  };
}

/**
 * Transparent rule-based AI Feedback Engine.
 * Clearly separates raw measurements from cautious interpretations.
 * Never invents numbers or gives medical diagnoses.
 */
export function generateRuleBasedInsights(
  summary: SessionSummary,
  avgConfidence: number,
  sampleCount: number,
): InsightItem[] {
  const insights: InsightItem[] = [];

  // 1. Data quality check first (scientific transparency)
  if (avgConfidence < 0.6) {
    insights.push({
      id: 'quality-low',
      category: 'data_quality',
      severity: 'attention',
      measurement: `Average tracking confidence: ${Math.round(avgConfidence * 100)}% (${sampleCount} samples).`,
      interpretation: 'Some landmarks were partially occluded, backlit, or too close to the frame edge during recording.',
      recommendation: 'Position the camera with even front lighting and step back so head, hips, and ankles remain fully visible.',
    });
  } else {
    insights.push({
      id: 'quality-good',
      category: 'data_quality',
      severity: 'positive',
      measurement: `Average tracking confidence: ${Math.round(avgConfidence * 100)}% across ${sampleCount} recorded frames.`,
      interpretation: 'Landmark detection was consistently stable for preliminary 2D joint-angle tracking.',
      recommendation: 'Maintain the same camera distance and height in future sessions for reliable comparisons.',
    });
  }

  // 2. Bilateral symmetry observations
  for (const pair of summary.leftRightDiffs) {
    if (pair.leftAvg === null || pair.rightAvg === null || pair.diff === null) continue;
    if (pair.diff >= 8) {
      insights.push({
        id: `sym-${pair.label.toLowerCase()}`,
        category: 'symmetry',
        severity: 'attention',
        measurement: `Mean ${pair.label.toLowerCase()} angles: Left ${pair.leftAvg.toFixed(1)}°, Right ${pair.rightAvg.toFixed(1)}° (difference ${pair.diff.toFixed(1)}°).`,
        interpretation: `A noticeable difference in average ${pair.label.toLowerCase()} angle appeared in this camera view. Perspective angle or asymmetric camera placement can also contribute.`,
        recommendation: `Repeat the movement facing square to the lens (or capture both sides separately) to check whether the pattern persists.`,
      });
    } else if (pair.diff <= 4) {
      insights.push({
        id: `sym-ok-${pair.label.toLowerCase()}`,
        category: 'symmetry',
        severity: 'positive',
        measurement: `Mean ${pair.label.toLowerCase()} angles: Left ${pair.leftAvg.toFixed(1)}°, Right ${pair.rightAvg.toFixed(1)}° (difference ${pair.diff.toFixed(1)}°).`,
        interpretation: `Left and right ${pair.label.toLowerCase()} angles tracked closely across the session.`,
        recommendation: 'Continue logging sessions periodically to verify consistency at higher movement speeds.',
      });
    }
  }

  // 3. Range of motion observation
  const kneeL = summary.joints.leftKnee;
  const kneeR = summary.joints.rightKnee;
  if (kneeL && kneeL.samples >= 5) {
    insights.push({
      id: 'rom-knee-left',
      category: 'rom',
      severity: 'info',
      measurement: `Left knee ranged from ${kneeL.min.toFixed(1)}° to ${kneeL.max.toFixed(1)}° (ROM ${kneeL.rom.toFixed(1)}°).`,
      interpretation:
        kneeL.rom > 25
          ? 'Clear knee flexion-extension motion was captured in the 2D plane.'
          : 'Limited knee flexion change was detected; this is typical for static standing posture checks.',
      recommendation: 'For dynamic lower-body assessments, place the camera at a 90° side profile when practical.',
    });
  } else if (kneeR && kneeR.samples >= 5) {
    insights.push({
      id: 'rom-knee-right',
      category: 'rom',
      severity: 'info',
      measurement: `Right knee ranged from ${kneeR.min.toFixed(1)}° to ${kneeR.max.toFixed(1)}° (ROM ${kneeR.rom.toFixed(1)}°).`,
      interpretation: 'Right knee angular progression was recorded reliably.',
      recommendation: 'Keep both limbs visible to enable left-right symmetry comparisons.',
    });
  }

  // 4. Consistency heuristic
  if (summary.overallConsistency !== null) {
    insights.push({
      id: 'consistency-overall',
      category: 'consistency',
      severity: summary.overallConsistency >= 75 ? 'positive' : 'info',
      measurement: `Signal stability / variation index: ${summary.overallConsistency}/100 (derived from joint-angle standard deviation).`,
      interpretation:
        summary.overallConsistency >= 75
          ? 'Measured joint angles remained relatively steady throughout the recorded interval.'
          : 'Notable angular variation occurred, which reflects dynamic movement or rapid position changes.',
      recommendation: 'Compare this value only across sessions performing the exact same exercise and duration.',
    });
  }

  return insights.slice(0, 6);
}

export const STANDARD_2D_LIMITATIONS: string[] = [
  'Angles are projected onto a single 2D camera plane; camera tilt or perspective can affect readings.',
  'Single-camera pose estimation does not measure true 3D joint rotation, ground reaction forces, or muscle load.',
  'Exact stride length, jump force, and regulatory sport legality cannot be determined from an ordinary webcam.',
  'POSEY provides preliminary educational observations only and does not diagnose medical conditions or predict injuries.',
];
