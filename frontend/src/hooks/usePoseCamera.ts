import { useCallback, useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  AngleSmoother,
  averagePoseConfidence,
  computeJointAngles,
} from '../cv/angleEngine';
import { detectPoseForVideo, getActiveDelegate, getPoseLandmarker } from '../cv/poseEngine';
import { renderSkeleton } from '../cv/skeletonRenderer';
import type { JointAnglesMap, JointKey, PoseLandmark } from '../types';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'loading-model'
  | 'active'
  | 'video-active'
  | 'error';

export interface CameraFramePayload {
  landmarks: PoseLandmark[] | null;
  angles: JointAnglesMap;
  smoothed: Partial<Record<JointKey, number>>;
  confidence: number;
  personDetected: boolean;
  timestampMs: number;
}

interface UsePoseCameraOptions {
  mirrored: boolean;
  showAngleLabels: boolean;
  minConfidence: number;
  smoothingAlpha: number;
  highlightMidlines?: boolean;
  onFrame?: (frame: CameraFramePayload) => void;
}

export function usePoseCamera(options: UsePoseCameraOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const smootherRef = useRef(new AngleSmoother());
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const videoObjectUrlRef = useRef<string | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const fpsFramesRef = useRef<number>(0);
  const fpsLastTimeRef = useRef<number>(performance.now());
  const lastUiPushRef = useRef<number>(0);

  const [status, setStatus] = useState<CameraStatus>('idle');
  const [sourceType, setSourceType] = useState<'webcam' | 'uploaded_video'>('webcam');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [fps, setFps] = useState<number>(0);
  const [personDetected, setPersonDetected] = useState<boolean>(false);
  const [avgConfidence, setAvgConfidence] = useState<number>(0);
  const [delegate, setDelegate] = useState<'GPU' | 'CPU'>('GPU');
  const [angles, setAngles] = useState<JointAnglesMap>(() => computeJointAngles(null));
  const [landmarks, setLandmarks] = useState<PoseLandmark[] | null>(null);
  const [videoFileName, setVideoFileName] = useState<string | null>(null);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === 'videoinput');
      setDevices(cams);
      if (cams.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(cams[0].deviceId);
      }
    } catch {
      // ignore enumeration errors
    }
  }, [selectedDeviceId]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const stopCamera = useCallback(() => {
    stopLoop();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
      if (video.src) {
        video.removeAttribute('src');
        video.load();
      }
    }
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
    clearCanvas();
    smootherRef.current.reset();
    lastVideoTimeRef.current = -1;
    setStatus('idle');
    setPersonDetected(false);
    setAvgConfidence(0);
    setFps(0);
    setLandmarks(null);
    setAngles(computeJointAngles(null));
    setVideoFileName(null);
  }, [clearCanvas, stopLoop]);

  const startLoop = useCallback(() => {
    stopLoop();
    const tick = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !canvas || !landmarker) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && !video.paused && !video.ended) {
        // Keep internal canvas resolution synced to video frame
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          const nowMs = performance.now();
          const result = detectPoseForVideo(landmarker, video, nowMs);
          const detectedLandmarks =
            result && result.landmarks && result.landmarks.length > 0
              ? (result.landmarks[0] as PoseLandmark[])
              : null;

          const opts = optionsRef.current;
          const aspectRatio = video.videoWidth / video.videoHeight;
          const computedAngles = computeJointAngles(detectedLandmarks, {
            minConfidence: opts.minConfidence,
            aspectRatio,
            now: Date.now(),
          });
          const smoothed = smootherRef.current.smooth(computedAngles, opts.smoothingAlpha);
          const conf = averagePoseConfidence(detectedLandmarks);

          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderSkeleton(ctx, canvas.width, canvas.height, detectedLandmarks, {
              mirrored: opts.mirrored,
              showAngleLabels: opts.showAngleLabels,
              minConfidence: opts.minConfidence,
              angles: computedAngles,
              highlightMidlines: opts.highlightMidlines,
            });
          }

          opts.onFrame?.({
            landmarks: detectedLandmarks,
            angles: computedAngles,
            smoothed,
            confidence: conf,
            personDetected: Boolean(detectedLandmarks),
            timestampMs: Date.now(),
          });

          // FPS calculation
          fpsFramesRef.current += 1;
          if (nowMs - fpsLastTimeRef.current >= 500) {
            const currentFps = Math.round((fpsFramesRef.current * 1000) / (nowMs - fpsLastTimeRef.current));
            setFps(currentFps);
            fpsFramesRef.current = 0;
            fpsLastTimeRef.current = nowMs;
          }

          // Throttle React state updates (~12–15 Hz) so canvas stays silky 30–60fps
          if (nowMs - lastUiPushRef.current >= 75) {
            lastUiPushRef.current = nowMs;
            setPersonDetected(Boolean(detectedLandmarks));
            setAvgConfidence(conf);
            setAngles(computedAngles);
            setLandmarks(detectedLandmarks);
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopLoop]);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      stopCamera();
      setErrorMessage(null);
      setSourceType('webcam');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error');
        setErrorMessage('This browser does not support camera access (getUserMedia). Try Chrome, Edge, or Safari over localhost/HTTPS.');
        return;
      }

      try {
        setStatus('requesting');
        const targetId = deviceId ?? selectedDeviceId;
        const constraints: MediaStreamConstraints = {
          audio: false,
          video: targetId
            ? { deviceId: { exact: targetId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        video.loop = false;
        video.muted = true;
        video.playsInline = true;
        await video.play();

        // Handle unexpected camera disconnect
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => {
            setErrorMessage('Camera stream was interrupted or disconnected.');
            stopCamera();
          };
        }

        await refreshDevices();

        setStatus('loading-model');
        const lm = await getPoseLandmarker('VIDEO');
        landmarkerRef.current = lm;
        setDelegate(getActiveDelegate());

        setStatus('active');
        startLoop();
      } catch (err) {
        stopCamera();
        setStatus('error');
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('NotAllowedError') || msg.toLowerCase().includes('permission')) {
          setErrorMessage('Camera permission was denied. Allow camera access in your browser address bar and try again.');
        } else if (msg.includes('NotFoundError') || msg.toLowerCase().includes('requested device not found')) {
          setErrorMessage('No webcam was detected on this device. Connect a camera or upload a prerecorded video to analyze.');
        } else if (msg.includes('NotReadableError') || msg.toLowerCase().includes('in use')) {
          setErrorMessage('Your camera appears to be in use by another application. Close other video apps and retry.');
        } else {
          setErrorMessage(msg || 'Unable to start camera or load pose model.');
        }
      }
    },
    [refreshDevices, selectedDeviceId, startLoop, stopCamera],
  );

  const loadVideoFile = useCallback(
    async (file: File) => {
      stopCamera();
      setErrorMessage(null);
      setSourceType('uploaded_video');
      setVideoFileName(file.name);

      try {
        setStatus('loading-model');
        const url = URL.createObjectURL(file);
        videoObjectUrlRef.current = url;

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = null;
        video.src = url;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        await video.play();

        const lm = await getPoseLandmarker('VIDEO');
        landmarkerRef.current = lm;
        setDelegate(getActiveDelegate());

        setStatus('video-active');
        startLoop();
      } catch (err) {
        stopCamera();
        setStatus('error');
        setErrorMessage(
          `Could not analyze video file: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    [startLoop, stopCamera],
  );

  // Capture a composited snapshot (video frame + live skeleton overlay)
  const captureSnapshot = useCallback((): string | null => {
    const video = videoRef.current;
    const overlay = canvasRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const out = document.createElement('canvas');
    out.width = video.videoWidth;
    out.height = video.videoHeight;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    if (optionsRef.current.mirrored) {
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, out.width, out.height);
    ctx.restore();

    if (overlay) {
      ctx.drawImage(overlay, 0, 0, out.width, out.height);
    }

    return out.toDataURL('image/jpeg', 0.86);
  }, []);

  // Enumerate devices safely on mount
  useEffect(() => {
    refreshDevices();
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    videoRef,
    canvasRef,
    status,
    sourceType,
    errorMessage,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    fps,
    personDetected,
    avgConfidence,
    delegate,
    angles,
    landmarks,
    videoFileName,
    startCamera,
    stopCamera,
    loadVideoFile,
    captureSnapshot,
    isRunning: status === 'active' || status === 'video-active',
  };
}
