import { Point } from '../types';

export function calculateEAR(eyePoints: Point[]): number {
  if (eyePoints.length < 6) {
    console.warn('Insufficient eye landmarks for EAR calculation');
    return 0.3; // Default open eye value
  }

  // Standard EAR calculation using 6 eye landmarks
  const [p1, p2, p3, p4, p5, p6] = eyePoints;
  
  // Validate points
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) {
    console.warn('Invalid eye landmark points');
    return 0.3;
  }
  
  const vertical1 = distance(p2, p6);
  const vertical2 = distance(p3, p5);
  const horizontal = distance(p1, p4);
  
  // Prevent division by zero
  if (horizontal === 0 || horizontal < 0.001) {
    console.warn('Horizontal distance too small');
    return 0.3;
  }
  
  const ear = (vertical1 + vertical2) / (2.0 * horizontal);
  
  // Clamp to realistic range
  const clampedEAR = Math.max(0.05, Math.min(0.6, ear));
  
  console.log(`EAR calculated: ${clampedEAR.toFixed(3)}, v1: ${vertical1.toFixed(2)}, v2: ${vertical2.toFixed(2)}, h: ${horizontal.toFixed(2)}`);
  
  return clampedEAR;
}

function distance(p1: Point, p2: Point): number {
  if (!p1 || !p2 || 
      typeof p1.x !== 'number' || typeof p1.y !== 'number' ||
      typeof p2.x !== 'number' || typeof p2.y !== 'number') {
    return 0;
  }

  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function getEyeLandmarks(keypoints: any[]): { leftEye: Point[]; rightEye: Point[] } {
  // MediaPipe face mesh eye landmark indices (468-point model)
  // Using comprehensive eye landmark points for better accuracy
  const LEFT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
  const RIGHT_EYE_INDICES = [33, 160, 158, 133, 153, 144];
  
  const leftEye = LEFT_EYE_INDICES.map(idx => {
    const point = keypoints[idx];
    if (!point) {
      console.warn(`Missing left eye keypoint at index ${idx}`);
      return { x: 0, y: 0 };
    }
    return {
      x: point.x || 0,
      y: point.y || 0
    };
  }).filter(point => point.x !== 0 || point.y !== 0);
  
  const rightEye = RIGHT_EYE_INDICES.map(idx => {
    const point = keypoints[idx];
    if (!point) {
      console.warn(`Missing right eye keypoint at index ${idx}`);
      return { x: 0, y: 0 };
    }
    return {
      x: point.x || 0,
      y: point.y || 0
    };
  }).filter(point => point.x !== 0 || point.y !== 0);
  
  console.log(`Eye landmarks extracted - Left: ${leftEye.length}, Right: ${rightEye.length}`);
  
  return { leftEye, rightEye };
}

export function isDrowsy(leftEAR: number, rightEAR: number, threshold: number): boolean {
  if (isNaN(leftEAR) || isNaN(rightEAR) || leftEAR <= 0 || rightEAR <= 0) {
    return false;
  }
  
  const avgEAR = (leftEAR + rightEAR) / 2;
  const isDrowsyResult = avgEAR < threshold;
  
  console.log(`Drowsiness check - Left: ${leftEAR.toFixed(3)}, Right: ${rightEAR.toFixed(3)}, Avg: ${avgEAR.toFixed(3)}, Threshold: ${threshold.toFixed(3)}, Drowsy: ${isDrowsyResult}`);
  
  return isDrowsyResult;
}

export function getDrowsinessLevel(avgEAR: number, threshold: number): 'alert' | 'mild' | 'moderate' | 'severe' {
  if (avgEAR >= threshold) return 'alert';
  if (avgEAR >= threshold * 0.8) return 'mild';
  if (avgEAR >= threshold * 0.6) return 'moderate';
  return 'severe';
}