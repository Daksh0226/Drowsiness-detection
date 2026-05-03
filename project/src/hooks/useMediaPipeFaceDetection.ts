import { useEffect, useRef, useState, useCallback } from 'react';
import { FaceMesh } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import { DetectionData } from '../types';
import { EARSmoother } from '../utils/earSmoother';
import { BlinkDetector } from '../utils/blinkDetection';
import { CalibrationManager } from '../utils/calibration';

// MediaPipe Face Mesh eye landmark indices
const LEFT_EYE_LANDMARKS = [362, 385, 387, 263, 373, 380];
const RIGHT_EYE_LANDMARKS = [33, 160, 158, 133, 153, 144];

// Configuration constants
const THRESHOLDS = {
  EAR_THRESHOLD_DEFAULT: 0.25,
  EAR_THRESHOLD_MIN: 0.18,
  EAR_THRESHOLD_MAX: 0.32,
  MAR_THRESHOLD: 0.6,
  PITCH_THRESHOLD_MILD: 15,  // Adjusted for normal driver range
  PITCH_THRESHOLD_SEVERE: 25, // Adjusted for normal driver range
  YAW_THRESHOLD_MILD: 15,     // New: head yaw threshold
  CONFIDENCE_THRESHOLD_HIGH: 0.9,  // Suppress alerts when confidence > 0.9
  CONFIDENCE_THRESHOLD_LOW: 0.85,  // Require confidence < 0.85 for alerts
  WARNING_INTERVAL: 2000,
  EAR_CLOSED_FRAMES_THRESHOLD: 15,
  DROWSY_DURATION_MS: 4500,
  SEVERE_DROWSY_DURATION_MS: 6000,
  HEAD_DOWN_DURATION_MS: 2000,
  PERSISTENCE_FRAMES: 15,  // Require conditions to persist for 15 frames
  CONFIDENCE_ROLLING_WINDOW: 5  // Rolling average over 5 frames
};

export function useMediaPipeFaceDetection(
  videoElement: HTMLVideoElement | null,
  isActive: boolean,
  earThreshold: number,
  onDetection: (data: DetectionData) => void
) {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const faceMeshRef = useRef<FaceMesh | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const consecutiveDrowsyFrames = useRef(0);
  const warningStage = useRef(0);
  const lastWarningTime = useRef(0);

  // Time-based counters for realistic drowsiness detection
  const eyesClosedStartTime = useRef<number | null>(null);
  const headDownStartTime = useRef<number | null>(null);
  const yawnStartTime = useRef<number | null>(null);

  // Smoothing and blink detection
  const earSmootherRef = useRef<EARSmoother | null>(null);
  const blinkDetectorRef = useRef<BlinkDetector | null>(null);

  // Confidence rolling average
  const confidenceHistoryRef = useRef<number[]>([]);
  const persistenceCounterRef = useRef(0);

  // Calculate Eye Aspect Ratio
  const calculateEAR = useCallback((eyePoints: any[]) => {
    if (eyePoints.length < 6) return 0.3;

    const [p1, p2, p3, p4, p5, p6] = eyePoints;

    const distance = (pt1: any, pt2: any) => {
      const dx = pt1.x - pt2.x;
      const dy = pt1.y - pt2.y;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const vertical1 = distance(p2, p6);
    const vertical2 = distance(p3, p5);
    const horizontal = distance(p1, p4);

    if (horizontal === 0) return 0.3;

    const ear = (vertical1 + vertical2) / (2.0 * horizontal);
    return Math.max(0.05, Math.min(0.6, ear));
  }, []);

  // Get drowsiness level
  const getDrowsinessLevel = useCallback((avgEAR: number, threshold: number): 'alert' | 'mild' | 'moderate' | 'severe' => {
    if (avgEAR >= threshold) return 'alert';
    if (avgEAR >= threshold * 0.8) return 'mild';
    if (avgEAR >= threshold * 0.6) return 'moderate';
    return 'severe';
  }, []);

  // Calculate confidence
  const calculateConfidence = useCallback((leftEAR: number, rightEAR: number): number => {
    const diff = Math.abs(leftEAR - rightEAR);
    const avg = (leftEAR + rightEAR) / 2;

    if (avg === 0) return 0;

    const similarity = 1 - Math.min(diff / avg, 1);
    const reasonableness = avg > 0.1 && avg < 0.5 ? 1 : 0.5;

    return Math.min(similarity * reasonableness, 1);
  }, []);

  // Process face landmarks (EAR + MAR + Head Pose + Fusion)
  const processLandmarks = useCallback((landmarks: any[]) => {
    try {
      if (!landmarks || landmarks.length < 468) {
        console.warn('Insufficient landmarks received');
        return;
      }

      // Initialize smoothers on first run
      if (!earSmootherRef.current) {
        earSmootherRef.current = new EARSmoother(7);
      }
      if (!blinkDetectorRef.current) {
        blinkDetectorRef.current = new BlinkDetector();
      }

      // Extract eye landmarks
      const leftEyePoints = LEFT_EYE_LANDMARKS.map(idx => landmarks[idx]);
      const rightEyePoints = RIGHT_EYE_LANDMARKS.map(idx => landmarks[idx]);

      if (leftEyePoints.length === 6 && rightEyePoints.length === 6) {
        const rawLeftEAR = calculateEAR(leftEyePoints);
        const rawRightEAR = calculateEAR(rightEyePoints);

        // Apply smoothing to reduce noise
        const smoothed = earSmootherRef.current.addFrame(rawLeftEAR, rawRightEAR);
        const leftEAR = smoothed.smoothedLeftEAR;
        const rightEAR = smoothed.smoothedRightEAR;
        const averageEAR = smoothed.smoothedAverageEAR;

        // Calculate MAR for yawn detection
        const dist = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
        const mar = (() => {
          const left = landmarks[61];
          const right = landmarks[291];
          const top = landmarks[13];
          const bottom = landmarks[14];
          if (!left || !right || !top || !bottom) return 0;
          const vertical = dist(top, bottom);
          const horizontal = dist(left, right);
          return horizontal > 0 ? Math.max(0, Math.min(1.5, vertical / horizontal)) : 0;
        })();

        // Head pose estimation
        const head = (() => {
          const a = landmarks[33];
          const b = landmarks[263];
          const nose = landmarks[1];
          const ml = landmarks[61];
          const mr = landmarks[291];
          if (!a || !b || !nose || !ml || !mr) return { roll: 0, pitch: 0, yaw: 0 };
          const roll = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          const eyesMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const mouthMid = { x: (ml.x + mr.x) / 2, y: (ml.y + mr.y) / 2 };
          const eyeWidth = Math.hypot(b.x - a.x, b.y - a.y);
          const pitch = eyeWidth > 0 ? ((Math.atan2(mouthMid.y - eyesMid.y, eyeWidth) * 180) / Math.PI) * 2 : 0;
          const dLeft = Math.hypot(nose.x - a.x, nose.y - a.y);
          const dRight = Math.hypot(nose.x - b.x, nose.y - b.y);
          const yaw = ((dRight - dLeft) / Math.max(1e-6, dLeft + dRight)) * 40;
          return { roll, pitch, yaw };
        })();

        // Determine effective EAR threshold
        const effectiveThreshold = Math.max(
          THRESHOLDS.EAR_THRESHOLD_MIN,
          Math.min(THRESHOLDS.EAR_THRESHOLD_MAX, earThreshold)
        );



        // Triggers
        const earTrigger = averageEAR < effectiveThreshold;
        const yawnTrigger = mar > THRESHOLDS.MAR_THRESHOLD;
        const headDownMild = Math.abs(head.pitch) > THRESHOLDS.PITCH_THRESHOLD_MILD || Math.abs(head.yaw) > THRESHOLDS.YAW_THRESHOLD_MILD;
        const headDownSevere = Math.abs(head.pitch) > THRESHOLDS.PITCH_THRESHOLD_SEVERE || Math.abs(head.yaw) > THRESHOLDS.YAW_THRESHOLD_MILD;

        // Process blink detection
        const blinkState = blinkDetectorRef.current.processFrame(effectiveThreshold, averageEAR);

        const now = Date.now();

        // Eyes closed timing
        if (earTrigger) {
          if (!eyesClosedStartTime.current) {
            eyesClosedStartTime.current = now;
          }
        } else {
          eyesClosedStartTime.current = null;
          warningStage.current = 0;
          lastWarningTime.current = 0;
        }

        // Head down timing
        if (headDownMild) {
          if (!headDownStartTime.current) {
            headDownStartTime.current = now;
          }
        } else {
          headDownStartTime.current = null;
        }

        // Yawn timing
        if (yawnTrigger) {
          if (!yawnStartTime.current) {
            yawnStartTime.current = now;
          }
        } else {
          yawnStartTime.current = null;
        }

        // Calculate elapsed times
        const eyesClosedDuration = eyesClosedStartTime.current ? now - eyesClosedStartTime.current : 0;
        const headDownDuration = headDownStartTime.current ? now - headDownStartTime.current : 0;
        const yawnDuration = yawnStartTime.current ? now - yawnStartTime.current : 0;

        // Confidence rolling average
        confidenceHistoryRef.current.push(confidence);
        if (confidenceHistoryRef.current.length > THRESHOLDS.CONFIDENCE_ROLLING_WINDOW) {
          confidenceHistoryRef.current.shift();
        }
        const rollingConfidence = confidenceHistoryRef.current.reduce((sum, c) => sum + c, 0) / confidenceHistoryRef.current.length;

        // Multi-condition alert logic
        const allConditionsMet = earTrigger &&
                                rollingConfidence < THRESHOLDS.CONFIDENCE_THRESHOLD_LOW &&
                                headDownMild;

        // Persistence check
        if (allConditionsMet) {
          persistenceCounterRef.current++;
        } else {
          persistenceCounterRef.current = 0;
        }

        const conditionsPersist = persistenceCounterRef.current >= THRESHOLDS.PERSISTENCE_FRAMES;

        // Suppress alerts when confidence is very high (eyes clearly open)
        const suppressAlert = rollingConfidence > THRESHOLDS.CONFIDENCE_THRESHOLD_HIGH;

        // Determine drowsiness level based on enhanced multi-condition logic
        let drowsinessLevel: 'normal' | 'mild_warning' | 'warning_1' | 'warning_2' | 'warning_3' | 'drowsy' | 'severe_drowsiness' = 'normal';
        let isDrowsy = false;
        let triggersCount = 0;

        // Enhanced logic: Only trigger alerts when ALL conditions are met AND persist
        if (suppressAlert) {
          // High confidence - eyes clearly open, no drowsiness
          drowsinessLevel = 'normal';
          isDrowsy = false;
          triggersCount = 0;
        } else if (conditionsPersist && !blinkState.isBlinking && eyesClosedDuration > THRESHOLDS.SEVERE_DROWSY_DURATION_MS && headDownDuration > THRESHOLDS.HEAD_DOWN_DURATION_MS) {
          drowsinessLevel = 'severe_drowsiness';
          isDrowsy = true;
          triggersCount = 3;
        } else if (conditionsPersist && !blinkState.isBlinking && eyesClosedDuration > THRESHOLDS.DROWSY_DURATION_MS) {
          drowsinessLevel = 'drowsy';
          isDrowsy = true;
          triggersCount = 2;
        } else if (conditionsPersist && earTrigger && eyesClosedDuration >= 3000) {
          drowsinessLevel = 'warning_3';
          isDrowsy = false;
          triggersCount = 1;
        } else if (conditionsPersist && earTrigger && eyesClosedDuration >= 2000) {
          drowsinessLevel = 'warning_2';
          isDrowsy = false;
          triggersCount = 1;
        } else if (conditionsPersist && earTrigger && eyesClosedDuration >= 800) {
          drowsinessLevel = 'warning_1';
          isDrowsy = false;
          triggersCount = 1;
        } else if (headDownDuration > THRESHOLDS.HEAD_DOWN_DURATION_MS && !earTrigger) {
          drowsinessLevel = 'mild_warning';
          isDrowsy = false;
          triggersCount = 0;
        } else if (yawnDuration > 1000) {
          drowsinessLevel = 'mild_warning';
          isDrowsy = false;
          triggersCount = 0;
        } else {
          drowsinessLevel = 'normal';
          isDrowsy = false;
          triggersCount = 0;
        }



        const confidence = calculateConfidence(leftEAR, rightEAR);

        // Confidence rolling average
        confidenceHistoryRef.current.push(confidence);
        if (confidenceHistoryRef.current.length > THRESHOLDS.CONFIDENCE_ROLLING_WINDOW) {
          confidenceHistoryRef.current.shift();
        }
        const rollingConfidence = confidenceHistoryRef.current.reduce((sum, c) => sum + c, 0) / confidenceHistoryRef.current.length;

        // Multi-condition alert logic
        const allConditionsMet = earTrigger &&
                                rollingConfidence < THRESHOLDS.CONFIDENCE_THRESHOLD_LOW &&
                                headDownMild;

        // Persistence check
        if (allConditionsMet) {
          persistenceCounterRef.current++;
        } else {
          persistenceCounterRef.current = 0;
        }

        const conditionsPersist = persistenceCounterRef.current >= THRESHOLDS.PERSISTENCE_FRAMES;

        // Suppress alerts when confidence is very high (eyes clearly open)
        const suppressAlert = rollingConfidence > THRESHOLDS.CONFIDENCE_THRESHOLD_HIGH;

        const detectionData: DetectionData = {
          leftEAR,
          rightEAR,
          averageEAR,
          mar,
          yawnDetected: yawnTrigger,
          headRoll: head.roll,
          headPitch: head.pitch,
          headYaw: head.yaw,
          headAlert: headDownMild,
          isDrowsy,
          triggersCount,
          timestamp: Date.now(),
          drowsinessLevel,
          confidence,
          faceDetected: true,
          isBlinking: blinkState.isBlinking,
          blinkCount: blinkState.blinkCount,
          eyesClosedDuration,
          rollingConfidence,
          conditionsPersist,
          suppressAlert
        };

        onDetection(detectionData);

        console.log('🔍 Detection:', {
          leftEAR: leftEAR.toFixed(3),
          rightEAR: rightEAR.toFixed(3),
          averageEAR: averageEAR.toFixed(3),
          threshold: effectiveThreshold.toFixed(3),
          mar: mar.toFixed(3),
          head: { r: head.roll.toFixed(1), p: head.pitch.toFixed(1), y: head.yaw.toFixed(1) },
          triggers: { earTrigger, yawnTrigger, headDownMild, headDownSevere },
          durations: { eyesClosed: eyesClosedDuration, headDown: headDownDuration, yawn: yawnDuration },
          isBlinking: blinkState.isBlinking,
          triggersCount,
          isDrowsy,
          level: drowsinessLevel,
          confidence: confidence.toFixed(2),
        });
      }
    } catch (error) {
      console.error('❌ Landmark processing error:', error);
    }
  }, [earThreshold, onDetection, calculateEAR, calculateConfidence]);

  // Initialize FaceMesh
  const initializeFaceMesh = useCallback(() => {
    try {
      console.log('🚀 Initializing FaceMesh...');

      faceMeshRef.current = new FaceMesh({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        }
      });

      faceMeshRef.current.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      faceMeshRef.current.onResults((results: any) => {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          const landmarks = results.multiFaceLandmarks[0];
          processLandmarks(landmarks);
        } else {
          // No face detected
          const noFaceData: DetectionData = {
            leftEAR: 0,
            rightEAR: 0,
            averageEAR: 0,
            mar: 0,
            yawnDetected: false,
            headRoll: 0,
            headPitch: 0,
            headYaw: 0,
            headAlert: false,
            isDrowsy: false,
            triggersCount: 0,
            timestamp: Date.now(),
            drowsinessLevel: 'normal',
            confidence: 0,
            faceDetected: false
          };
          onDetection(noFaceData);
        }
      });

      setIsModelLoaded(true);
      console.log('✅ FaceMesh initialized successfully');
    } catch (error) {
      console.error('❌ FaceMesh initialization failed:', error);
    }
  }, [onDetection, processLandmarks]);

  // Initialize camera
  const initializeCamera = useCallback(() => {
    if (!videoElement || !faceMeshRef.current) return;

    try {
      console.log('📹 Initializing camera...');

      cameraRef.current = new Camera(videoElement, {
        onFrame: async () => {
          if (faceMeshRef.current && isActive) {
            await faceMeshRef.current.send({ image: videoElement });
          }
        },
        width: 640,
        height: 480
      });

      console.log('✅ Camera initialized successfully');
    } catch (error) {
      console.error('❌ Camera initialization failed:', error);
    }
  }, [videoElement, isActive]);

  // Initialize MediaPipe on mount
  useEffect(() => {
    initializeFaceMesh();
  }, [initializeFaceMesh]);

  // Start/stop detection
  useEffect(() => {
    if (isModelLoaded && isActive && videoElement) {
      console.log('🚀 Starting detection...');

      earSmootherRef.current = new EARSmoother(7);
      blinkDetectorRef.current = new BlinkDetector();

      initializeCamera();

      if (cameraRef.current) {
        cameraRef.current.start();
        setIsDetecting(true);
        console.log('✅ Detection started successfully');
      }
    } else {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      setIsDetecting(false);
      consecutiveDrowsyFrames.current = 0;

      if (earSmootherRef.current) {
        earSmootherRef.current.reset();
      }
      if (blinkDetectorRef.current) {
        blinkDetectorRef.current.reset();
      }

      console.log('⏹️ Detection stopped');
    }

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, [isModelLoaded, isActive, videoElement, initializeCamera]);

  return { isModelLoaded, isDetecting };
}