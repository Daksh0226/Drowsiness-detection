// Eye landmark indices for MediaPipe Face Mesh
export const LEFT_EYE_LANDMARKS = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246
];

export const RIGHT_EYE_LANDMARKS = [
  362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382
];

// Get the 6 key points for EAR calculation
export const LEFT_EYE_KEY_POINTS = [33, 160, 158, 133, 153, 144];
export const RIGHT_EYE_KEY_POINTS = [362, 385, 387, 263, 373, 380];

export function calculateEAR(eyePoints: any[]): number {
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
}

export function getDrowsinessLevel(avgEAR: number, threshold: number): 'alert' | 'mild' | 'moderate' | 'severe' {
  if (avgEAR >= threshold) return 'alert';
  if (avgEAR >= threshold * 0.8) return 'mild';
  if (avgEAR >= threshold * 0.6) return 'moderate';
  return 'severe';
}

export function calculateConfidence(leftEAR: number, rightEAR: number): number {
  const diff = Math.abs(leftEAR - rightEAR);
  const avg = (leftEAR + rightEAR) / 2;
  
  // Higher confidence when eyes are similar and values are reasonable
  const similarity = 1 - Math.min(diff / avg, 1);
  const reasonableness = avg > 0.1 && avg < 0.5 ? 1 : 0.5;
  
  return Math.min(similarity * reasonableness, 1);
}