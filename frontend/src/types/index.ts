export type SportId = 'general_fitness' | 'cricket' | 'volleyball' | 'athletics';

export type JointKey =
  | 'leftElbow'
  | 'rightElbow'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'neckAlignment'
  | 'leftKnee'
  | 'rightKnee'
  | 'leftHip'
  | 'rightHip'
  | 'leftAnkle'
  | 'rightAnkle';

export interface JointAngleMeasurement {
  key: JointKey;
  label: string;
  group: 'upper' | 'lower';
  angle: number | null; // degrees, null if landmarks invalid/low confidence
  confidence: number; // 0..1
  updatedAt: number;
  vertex?: { x: number; y: number }; // normalized 0..1 (unmirrored)
}

export type JointAnglesMap = Record<JointKey, JointAngleMeasurement>;

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PostureObservation {
  id: string;
  metric: string;
  status: 'balanced' | 'notice' | 'limited';
  valueText: string;
  observation: string;
  confidence: number;
}

export interface InsightItem {
  id: string;
  category: 'symmetry' | 'alignment' | 'rom' | 'data_quality' | 'consistency';
  severity: 'info' | 'attention' | 'positive';
  measurement: string;
  interpretation: string;
  recommendation: string;
}

export interface TimeSeriesPoint {
  t: number; // seconds elapsed since session start
  timestamp: string; // ISO
  confidence: number;
  raw: Partial<Record<JointKey, number>>;
  smoothed: Partial<Record<JointKey, number>>;
}

export interface JointSummaryStats {
  key: JointKey;
  label: string;
  min: number;
  max: number;
  avg: number;
  rom: number;
  samples: number;
  consistencyStd: number;
}

export interface SessionSummary {
  joints: Partial<Record<JointKey, JointSummaryStats>>;
  leftRightDiffs: {
    label: string;
    leftAvg: number | null;
    rightAvg: number | null;
    diff: number | null;
  }[];
  overallConsistency: number | null; // 0..100 heuristic
  peakRomJoint: string | null;
  primaryAnglesSnapshot?: Partial<Record<JointKey, number>>;
}

export interface AnalysisSession {
  id: string;
  user_id?: number;
  title: string;
  session_type: 'live' | 'posture' | 'movement' | 'video';
  sport: SportId;
  source_type: 'webcam' | 'uploaded_video' | 'sample_video';
  started_at: string;
  ended_at: string;
  duration_sec: number;
  avg_confidence: number;
  sample_count: number;
  summary: SessionSummary;
  time_series: TimeSeriesPoint[];
  observations: PostureObservation[];
  insights: InsightItem[];
  limitations: string[];
  snapshot_data?: string | null;
  created_at: string;
}

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  age: number | null;
  preferred_sport: SportId;
  playing_level: string;
  avatar_data?: string | null;
  created_at: string;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  mirrorDefault: boolean;
  showAngleLabels: boolean;
  minConfidence: number; // 0.3..0.85
  smoothingAlpha: number; // 0.1..0.8
  autoPrivacyNotice: boolean;
  recordLowConfidenceFrames: boolean;
}

export const SPORT_META: Record<
  SportId,
  {
    id: SportId;
    name: string;
    tagline: string;
    metrics: string[];
    priorityJoints: JointKey[];
    availability: string;
    methodologyNote: string;
  }
> = {
  general_fitness: {
    id: 'general_fitness',
    name: 'General Fitness',
    tagline: 'Standing posture, symmetry & full-body joint tracking',
    metrics: ['Standing alignment', 'Shoulder & hip symmetry', 'Elbow & knee tracking', 'Basic ROM trends'],
    priorityJoints: ['leftKnee', 'rightKnee', 'leftElbow', 'rightElbow', 'leftHip', 'rightHip'],
    availability: 'Full 2D Support',
    methodologyNote: 'Baseline general pose-estimation metrics validated for front- and side-facing 2D camera views.',
  },
  cricket: {
    id: 'cricket',
    name: 'Cricket',
    tagline: 'Bowling posture, arm alignment & lower-body action cues',
    metrics: ['Bowling posture', 'Shoulder positioning', 'Elbow angle tracking', 'Hip & knee flexion'],
    priorityJoints: ['rightElbow', 'leftElbow', 'rightShoulder', 'leftShoulder', 'leftKnee', 'rightKnee'],
    availability: 'Preliminary 2D Cues',
    methodologyNote: '2D sagittal/frontal angle cues only. Does not determine ICC-regulated 3D elbow extension legality.',
  },
  volleyball: {
    id: 'volleyball',
    name: 'Volleyball',
    tagline: 'Jump preparation, knee flexion & landing alignment',
    metrics: ['Jump preparation depth', 'Knee flexion symmetry', 'Shoulder positioning', 'Arm elevation & landing'],
    priorityJoints: ['leftKnee', 'rightKnee', 'leftHip', 'rightHip', 'leftShoulder', 'rightShoulder'],
    availability: 'Preliminary 2D Cues',
    methodologyNote: 'Observes visible joint angles during approach and landing. Ground reaction forces are not measured.',
  },
  athletics: {
    id: 'athletics',
    name: 'Athletics',
    tagline: 'Running posture, knee drive & arm coordination checks',
    metrics: ['Trunk & neck posture', 'Knee flexion range', 'Arm swing coordination', 'Left-right symmetry'],
    priorityJoints: ['leftKnee', 'rightKnee', 'leftHip', 'rightHip', 'leftElbow', 'rightElbow'],
    availability: 'Preliminary 2D Cues',
    methodologyNote: 'Side-profile view recommended. Exact stride length and ground contact force require external sensors.',
  },
};
