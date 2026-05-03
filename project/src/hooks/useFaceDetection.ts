import { useEffect, useRef, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';
import { DetectionData } from '../types';

export function useFaceDetection(
  videoElement: HTMLVideoElement | null,
  isActive: boolean,
  sensitivity: number,
  onDetection: (data: DetectionData) => void
) {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const detectorRef = useRef<faceLandmarksDetection.FaceLandmarksDetector | null>(null);
  const animationRef = useRef<number>();
  const consecutiveDrowsyFrames = useRef(0);

  // Load TensorFlow model
  useEffect(() => {
    let isMounted = true;

    const loadModel = async () => {
      try {
        console.log('🤖 Loading AI model...');
        await tf.ready();
        
        const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
        const detector = await faceLandmarksDetection.createDetector(model, {
          runtime: 'tfjs',
          maxFaces: 1,
          refineLandmarks: true
        });

        if (isMounted) {
          detectorRef.current = detector;
          setIsModelLoaded(true);
          console.log('✅ AI model loaded successfully');
        }
      } catch (error) {
        console.error('❌ Model loading failed:', error);
        if (isMounted) {
          setIsModelLoaded(false);
        }
      }
    };

    loadModel();

    return () => {
      isMounted = false;
    };
  }, []);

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

  // Extract eye landmarks
  const getEyeLandmarks = useCallback((keypoints: any[]) => {
    const LEFT_EYE = [362, 385, 387, 263, 373, 380];
    const RIGHT_EYE = [33, 160, 158, 133, 153, 144];

    const leftEye = LEFT_EYE.map(idx => keypoints[idx]).filter(Boolean);
    const rightEye = RIGHT_EYE.map(idx => keypoints[idx]).filter(Boolean);

    return { leftEye, rightEye };
  }, []);

  // Main detection loop
  const detect = useCallback(async () => {
    if (!detectorRef.current || !videoElement || !isActive) {
      return;
    }

    if (videoElement.readyState < 2) {
      animationRef.current = requestAnimationFrame(detect);
      return;
    }

    try {
      const predictions = await detectorRef.current.estimateFaces(videoElement);
      
      if (predictions.length > 0) {
        const keypoints = predictions[0].keypoints;
        
        if (keypoints && keypoints.length >= 468) {
          const { leftEye, rightEye } = getEyeLandmarks(keypoints);
          
          if (leftEye.length >= 6 && rightEye.length >= 6) {
            const leftEAR = calculateEAR(leftEye);
            const rightEAR = calculateEAR(rightEye);
            const averageEAR = (leftEAR + rightEAR) / 2;
            
            if (!isNaN(leftEAR) && !isNaN(rightEAR)) {
              const isDrowsy = averageEAR < sensitivity;
              
              if (isDrowsy) {
                consecutiveDrowsyFrames.current++;
              } else {
                consecutiveDrowsyFrames.current = 0;
              }
              
              let drowsinessLevel: 'alert' | 'mild' | 'moderate' | 'severe' = 'alert';
              if (isDrowsy) {
                if (averageEAR < sensitivity * 0.6) drowsinessLevel = 'severe';
                else if (averageEAR < sensitivity * 0.8) drowsinessLevel = 'moderate';
                else drowsinessLevel = 'mild';
              }
              
              const detectionData: DetectionData = {
                leftEAR,
                rightEAR,
                averageEAR,
                isDrowsy,
                timestamp: Date.now(),
                drowsinessLevel
              };
              
              onDetection(detectionData);
            }
          }
        }
      } else {
        consecutiveDrowsyFrames.current = 0;
      }
    } catch (error) {
      console.error('❌ Detection error:', error);
    }

    if (isActive) {
      animationRef.current = requestAnimationFrame(detect);
    }
  }, [videoElement, isActive, sensitivity, onDetection, calculateEAR, getEyeLandmarks]);

  // Start/stop detection
  useEffect(() => {
    if (isModelLoaded && isActive && videoElement) {
      setIsDetecting(true);
      consecutiveDrowsyFrames.current = 0;
      console.log('🔍 Starting detection...');
      
      const startDetection = () => {
        if (videoElement.readyState >= 2) {
          detect();
        } else {
          setTimeout(startDetection, 100);
        }
      };
      
      startDetection();
    } else {
      setIsDetecting(false);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isModelLoaded, isActive, videoElement, detect]);

  return { isModelLoaded, isDetecting };
}