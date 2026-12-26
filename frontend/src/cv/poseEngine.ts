import { FilesetResolver, PoseLandmarker, type PoseLandmarkerResult } from '@mediapipe/tasks-vision';

export type RunningMode = 'VIDEO' | 'IMAGE';

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MODEL_URLS = [
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
];

let visionFilesetPromise: Promise<Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>> | null = null;
const landmarkerCache: Partial<Record<RunningMode, PoseLandmarker>> = {};
let activeDelegate: 'GPU' | 'CPU' = 'GPU';

export function getActiveDelegate(): 'GPU' | 'CPU' {
  return activeDelegate;
}

async function getVisionFileset() {
  if (!visionFilesetPromise) {
    visionFilesetPromise = FilesetResolver.forVisionTasks(WASM_CDN).catch((err) => {
      visionFilesetPromise = null;
      throw err;
    });
  }
  return visionFilesetPromise;
}

/**
 * Loads (or reuses) a MediaPipe PoseLandmarker instance configured for real-time tracking.
 * Tries GPU first, then falls back cleanly to CPU if WebGL/GPU initialization fails.
 */
export async function getPoseLandmarker(mode: RunningMode = 'VIDEO'): Promise<PoseLandmarker> {
  if (landmarkerCache[mode]) return landmarkerCache[mode]!;

  const vision = await getVisionFileset();
  let lastError: unknown = null;

  for (const delegate of ['GPU', 'CPU'] as const) {
    try {
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URLS[0],
          delegate,
        },
        runningMode: mode,
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      activeDelegate = delegate;
      landmarkerCache[mode] = landmarker;
      return landmarker;
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    `Failed to initialize MediaPipe Pose Landmarker: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
  );
}

export function detectPoseForVideo(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
): PoseLandmarkerResult | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  try {
    return landmarker.detectForVideo(video, timestampMs);
  } catch {
    return null;
  }
}

export function disposePoseLandmarkers() {
  Object.values(landmarkerCache).forEach((lm) => {
    try {
      lm?.close();
    } catch {
      // ignore
    }
  });
  delete landmarkerCache.VIDEO;
  delete landmarkerCache.IMAGE;
}
