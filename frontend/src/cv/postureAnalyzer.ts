import type { JointAnglesMap, PoseLandmark, PostureObservation } from '../types';
import { LM } from './angleEngine';

/**
 * Generates cautious, evidence-grounded posture observations strictly from live landmarks.
 * Never diagnoses medical conditions or predicts injuries.
 */
export function analyzePostureFrame(
  landmarks: PoseLandmark[] | null | undefined,
  angles: JointAnglesMap,
  minConfidence = 0.5,
): PostureObservation[] {
  if (!landmarks || landmarks.length < 33) {
    return [
      {
        id: 'no-person',
        metric: 'Frame Detection',
        status: 'limited',
        valueText: 'No landmarks',
        observation: 'No person is currently detected in the frame. Stand upright facing the camera with full visibility.',
        confidence: 0,
      },
    ];
  }

  const obs: PostureObservation[] = [];

  const ls = landmarks[LM.LEFT_SHOULDER];
  const rs = landmarks[LM.RIGHT_SHOULDER];
  const lh = landmarks[LM.LEFT_HIP];
  const rh = landmarks[LM.RIGHT_HIP];
  const le = landmarks[LM.LEFT_EAR];
  const re = landmarks[LM.RIGHT_EAR];
  const lk = landmarks[LM.LEFT_KNEE];
  const rk = landmarks[LM.RIGHT_KNEE];

  // 1. Shoulder alignment & left-right height difference
  const shConf = Math.min(ls.visibility ?? 0, rs.visibility ?? 0);
  if (shConf >= minConfidence) {
    const dx = Math.abs(ls.x - rs.x);
    const dy = ls.y - rs.y; // + means left shoulder is lower on screen
    const tiltDeg = dx > 1e-4 ? (Math.atan2(Math.abs(dy), dx) * 180) / Math.PI : 0;
    const heightDiffPct = Math.abs(dy) * 100;

    if (tiltDeg <= 3.5) {
      obs.push({
        id: 'shoulder-align',
        metric: 'Shoulder Alignment',
        status: 'balanced',
        valueText: `${tiltDeg.toFixed(1)}° tilt`,
        observation: 'Your shoulders appear relatively level in the current frame.',
        confidence: shConf,
      });
    } else {
      const higher = dy < 0 ? 'left' : 'right';
      const lower = dy < 0 ? 'right' : 'left';
      obs.push({
        id: 'shoulder-align',
        metric: 'Shoulder Alignment',
        status: 'notice',
        valueText: `${tiltDeg.toFixed(1)}° (${heightDiffPct.toFixed(1)}% ΔY)`,
        observation: `Your ${higher} shoulder appears slightly higher than your ${lower} shoulder in this frame.`,
        confidence: shConf,
      });
    }
  } else {
    obs.push({
      id: 'shoulder-align',
      metric: 'Shoulder Alignment',
      status: 'limited',
      valueText: 'Low conf.',
      observation: 'Both shoulders need to be clearly visible to measure shoulder levelness.',
      confidence: shConf,
    });
  }

  // 2. Head positioning (lateral offset relative to shoulder midpoint)
  const earConf = Math.min(le.visibility ?? 0, re.visibility ?? 0, shConf);
  if (earConf >= minConfidence) {
    const shMidX = (ls.x + rs.x) / 2;
    const earMidX = (le.x + re.x) / 2;
    const shWidth = Math.max(0.05, Math.abs(ls.x - rs.x));
    const offsetRatio = Math.abs(earMidX - shMidX) / shWidth;

    const neckAngle = angles.neckAlignment.angle;
    if (offsetRatio < 0.14 && (neckAngle === null || neckAngle >= 162)) {
      obs.push({
        id: 'head-position',
        metric: 'Head Positioning',
        status: 'balanced',
        valueText: neckAngle !== null ? `${neckAngle.toFixed(1)}° neck` : `${Math.round(offsetRatio * 100)}% offset`,
        observation: 'Your head appears well centered above your shoulder line in this frame.',
        confidence: earConf,
      });
    } else if (neckAngle !== null && neckAngle < 162) {
      obs.push({
        id: 'head-position',
        metric: 'Head Positioning',
        status: 'notice',
        valueText: `${neckAngle.toFixed(1)}° neck`,
        observation: 'Your head position appears angled relative to your torso-shoulder line in this frame. Check from a side view for clearer reading.',
        confidence: earConf,
      });
    } else {
      const side = earMidX > shMidX ? 'to one side' : 'off-center';
      obs.push({
        id: 'head-position',
        metric: 'Head Positioning',
        status: 'notice',
        valueText: `${Math.round(offsetRatio * 100)}% offset`,
        observation: `Your head appears slightly shifted ${side} relative to the midpoint of your shoulders.`,
        confidence: earConf,
      });
    }
  } else {
    obs.push({
      id: 'head-position',
      metric: 'Head Positioning',
      status: 'limited',
      valueText: 'Low conf.',
      observation: 'Keep your head and ears unobstructed to assess head positioning reliably.',
      confidence: earConf,
    });
  }

  // 3. Hip alignment
  const hipConf = Math.min(lh.visibility ?? 0, rh.visibility ?? 0);
  if (hipConf >= minConfidence) {
    const dx = Math.abs(lh.x - rh.x);
    const dy = lh.y - rh.y;
    const tiltDeg = dx > 1e-4 ? (Math.atan2(Math.abs(dy), dx) * 180) / Math.PI : 0;

    if (tiltDeg <= 3.5) {
      obs.push({
        id: 'hip-align',
        metric: 'Hip Alignment',
        status: 'balanced',
        valueText: `${tiltDeg.toFixed(1)}° tilt`,
        observation: 'Your hip alignment appears relatively symmetrical in this frame.',
        confidence: hipConf,
      });
    } else {
      const higher = dy < 0 ? 'left' : 'right';
      obs.push({
        id: 'hip-align',
        metric: 'Hip Alignment',
        status: 'notice',
        valueText: `${tiltDeg.toFixed(1)}° tilt`,
        observation: `Your ${higher} hip landmark appears higher in this camera view. Ensure you are facing the lens square-on.`,
        confidence: hipConf,
      });
    }
  } else {
    obs.push({
      id: 'hip-align',
      metric: 'Hip Alignment',
      status: 'limited',
      valueText: 'Low conf.',
      observation: 'Step back slightly so both hips are clearly inside the frame.',
      confidence: hipConf,
    });
  }

  // 4. Knee positioning & symmetry
  const lkAngle = angles.leftKnee.angle;
  const rkAngle = angles.rightKnee.angle;
  const kneeConf = Math.min(lk.visibility ?? 0, rk.visibility ?? 0);
  if (lkAngle !== null && rkAngle !== null) {
    const diff = Math.abs(lkAngle - rkAngle);
    if (diff <= 6) {
      obs.push({
        id: 'knee-symmetry',
        metric: 'Knee Symmetry',
        status: 'balanced',
        valueText: `L ${lkAngle.toFixed(0)}° / R ${rkAngle.toFixed(0)}°`,
        observation: 'Left and right measured knee angles appear closely matched in this frame.',
        confidence: kneeConf,
      });
    } else {
      obs.push({
        id: 'knee-symmetry',
        metric: 'Knee Symmetry',
        status: 'notice',
        valueText: `${diff.toFixed(1)}° diff`,
        observation: `A ${diff.toFixed(1)}° difference is visible between left (${lkAngle.toFixed(0)}°) and right (${rkAngle.toFixed(0)}°) knee angles.`,
        confidence: kneeConf,
      });
    }
  } else {
    obs.push({
      id: 'knee-symmetry',
      metric: 'Knee Symmetry',
      status: 'limited',
      valueText: 'Partial view',
      observation: 'Step back so both knees and ankles are visible inside the camera frame.',
      confidence: kneeConf,
    });
  }

  // 5. General body symmetry (elbow + shoulder comparison)
  const leA = angles.leftElbow.angle;
  const reA = angles.rightElbow.angle;
  if (leA !== null && reA !== null) {
    const diff = Math.abs(leA - reA);
    obs.push({
      id: 'body-symmetry',
      metric: 'Upper-Limb Symmetry',
      status: diff <= 8 ? 'balanced' : 'notice',
      valueText: `${diff.toFixed(1)}° Δ elbow`,
      observation:
        diff <= 8
          ? 'Both elbow angles appear balanced in the current pose.'
          : `Left (${leA.toFixed(0)}°) and right (${reA.toFixed(0)}°) elbows differ by ${diff.toFixed(1)}° in this frame.`,
      confidence: Math.min(angles.leftElbow.confidence, angles.rightElbow.confidence),
    });
  }

  // 6. General vertical torso alignment
  if (shConf >= minConfidence && hipConf >= minConfidence) {
    const shMidX = (ls.x + rs.x) / 2;
    const shMidY = (ls.y + rs.y) / 2;
    const hipMidX = (lh.x + rh.x) / 2;
    const hipMidY = (lh.y + rh.y) / 2;
    const leanDeg = (Math.atan2(Math.abs(shMidX - hipMidX), Math.max(0.05, Math.abs(hipMidY - shMidY))) * 180) / Math.PI;
    obs.push({
      id: 'torso-align',
      metric: 'General Torso Alignment',
      status: leanDeg <= 5 ? 'balanced' : 'notice',
      valueText: `${leanDeg.toFixed(1)}° from vertical`,
      observation:
        leanDeg <= 5
          ? 'Your torso midline aligns closely with the vertical frame axis.'
          : `Your torso midline shows a ${leanDeg.toFixed(1)}° lean from vertical in the current frame.`,
      confidence: Math.min(shConf, hipConf),
    });
  }

  return obs;
}
