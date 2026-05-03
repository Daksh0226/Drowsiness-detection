// Lightweight MAR (Mouth Aspect Ratio) calculation using MediaPipe FaceMesh landmarks
// Uses inner lip vertical (13-14) and mouth corners horizontal (61-291)

import { FaceLandmarks } from '../types';

export function calculateMAR(landmarks: FaceLandmarks[]): number {
  const idxLeft = 61;
  const idxRight = 291;
  const idxTop = 13;
  const idxBottom = 14;

  const left = landmarks[idxLeft];
  const right = landmarks[idxRight];
  const top = landmarks[idxTop];
  const bottom = landmarks[idxBottom];

  if (!left || !right || !top || !bottom) return 0;

  const dist = (a: FaceLandmarks, b: FaceLandmarks) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  };

  const vertical = dist(top, bottom);
  const horizontal = dist(left, right);
  if (horizontal === 0) return 0;

  const mar = vertical / horizontal;
  // Clamp to a reasonable range for stability
  return Math.max(0, Math.min(1.5, mar));
}