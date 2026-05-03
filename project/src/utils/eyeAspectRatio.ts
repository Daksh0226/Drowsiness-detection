import { Point } from '../types';

export function calculateEyeAspectRatio(eyeLandmarks: Point[]): number {
  if (eyeLandmarks.length < 6) {
    console.warn('Insufficient eye landmarks for EAR calculation');
    return 0.3; // Default open eye value
  }

  // Eye aspect ratio formula: (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
  // Where p1, p2, p3, p4, p5, p6 are the 6 landmarks of the eye
  const [p1, p2, p3, p4, p5, p6] = eyeLandmarks;

  // Validate that all points exist and have valid coordinates
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) {
    console.warn('Invalid eye landmark points');
    return 0.3; // Default open eye value
  }

  const vertical1 = euclideanDistance(p2, p6);
  const vertical2 = euclideanDistance(p3, p5);
  const horizontal = euclideanDistance(p1, p4);

  // Prevent division by zero
  if (horizontal === 0 || horizontal < 0.001) {
    console.warn('Horizontal distance too small, cannot calculate EAR');
    return 0.3; // Default open eye value
  }

  const ear = (vertical1 + vertical2) / (2.0 * horizontal);
  
  // Clamp EAR values to realistic range
  const clampedEAR = Math.max(0.05, Math.min(0.6, ear));
  
  // Log for debugging
  console.log(`EAR calculated: ${clampedEAR.toFixed(3)}, vertical1: ${vertical1.toFixed(2)}, vertical2: ${vertical2.toFixed(2)}, horizontal: ${horizontal.toFixed(2)}`);
  
  return clampedEAR;
}

function euclideanDistance(point1: Point, point2: Point): number {
  if (!point1 || !point2 || 
      typeof point1.x !== 'number' || typeof point1.y !== 'number' ||
      typeof point2.x !== 'number' || typeof point2.y !== 'number') {
    return 0;
  }

  const dx = point1.x - point2.x;
  const dy = point1.y - point2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isDrowsy(leftEAR: number, rightEAR: number, threshold: number = 0.25): boolean {
  if (isNaN(leftEAR) || isNaN(rightEAR) || leftEAR <= 0 || rightEAR <= 0) {
    return false;
  }
  
  const averageEAR = (leftEAR + rightEAR) / 2;
  
  // Enhanced drowsiness detection with multiple criteria
  const isDrowsyByAverage = averageEAR < threshold;
  const isDrowsyByIndividual = leftEAR < threshold || rightEAR < threshold;
  const isVeryDrowsy = averageEAR < (threshold * 0.8); // Very drowsy threshold
  
  // Log detection for debugging
  console.log(`Drowsiness check - Left: ${leftEAR.toFixed(3)}, Right: ${rightEAR.toFixed(3)}, Avg: ${averageEAR.toFixed(3)}, Threshold: ${threshold.toFixed(3)}, Drowsy: ${isDrowsyByAverage || isVeryDrowsy}`);
  
  return isDrowsyByAverage || isVeryDrowsy;
}

export function getEyeLandmarksFromPrediction(keypoints: any[]): { leftEye: Point[]; rightEye: Point[] } {
  // MediaPipe face landmarks indices for eyes (468-point model)
  // Using more comprehensive eye landmark points for better accuracy
  const LEFT_EYE_INDICES = [
    // Outer corner, top points, inner corner, bottom points
    362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382
  ];
  
  const RIGHT_EYE_INDICES = [
    // Outer corner, top points, inner corner, bottom points  
    33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246
  ];

  // Get the 6 most important points for EAR calculation
  const getMainEyePoints = (indices: number[]) => {
    const mainIndices = indices.slice(0, 6); // Take first 6 points
    return mainIndices.map(index => {
      const point = keypoints[index];
      if (!point) {
        console.warn(`Missing keypoint at index ${index}`);
        return { x: 0, y: 0 };
      }
      return {
        x: point.x || 0,
        y: point.y || 0
      };
    }).filter(point => point.x !== 0 || point.y !== 0);
  };

  const leftEye = getMainEyePoints(LEFT_EYE_INDICES);
  const rightEye = getMainEyePoints(RIGHT_EYE_INDICES);

  // Ensure we have enough points
  if (leftEye.length < 6) {
    console.warn(`Insufficient left eye landmarks: ${leftEye.length}`);
  }
  if (rightEye.length < 6) {
    console.warn(`Insufficient right eye landmarks: ${rightEye.length}`);
  }

  return { leftEye, rightEye };
}

// Enhanced drowsiness classification
export function classifyDrowsinessLevel(averageEAR: number, threshold: number): 'alert' | 'mild' | 'moderate' | 'severe' {
  if (averageEAR >= threshold) return 'alert';
  if (averageEAR >= threshold * 0.8) return 'mild';
  if (averageEAR >= threshold * 0.6) return 'moderate';
  return 'severe';
}

// Calculate drowsiness confidence score
export function calculateDrowsinessConfidence(leftEAR: number, rightEAR: number, threshold: number): number {
  const averageEAR = (leftEAR + rightEAR) / 2;
  const deviation = Math.abs(threshold - averageEAR);
  const maxDeviation = threshold;
  
  // Confidence is higher when EAR is further from threshold
  const confidence = Math.min(1.0, deviation / maxDeviation);
  return confidence;
}