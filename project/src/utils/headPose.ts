// Approximate head pose (roll, pitch, yaw) using selected 2D FaceMesh landmarks
// This is a heuristic approximation for real-time, lightweight estimation.
// Roll: angle between eye corner line and horizontal
// Pitch: relative vertical displacement between eyes and mouth (proxy)
// Yaw: asymmetry between distances from nose tip to left/right eye corners

import { FaceLandmarks } from '../types';

export interface HeadPose {
  roll: number;  // degrees
  pitch: number; // degrees
  yaw: number;   // degrees
}

// Utility to convert radians to degrees
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export function estimateHeadPose(landmarks: FaceLandmarks[]): HeadPose | null {
  // Indices
  const LEFT_EYE_OUTER = 33;   // right eye outer (note: mirrored) but we'll treat as left/right by geometry
  const RIGHT_EYE_OUTER = 263; // left eye outer index in FaceMesh
  const NOSE_TIP = 1;          // or 4/1 depending on model; 1 is good nose tip proxy
  const MOUTH_LEFT = 61;
  const MOUTH_RIGHT = 291;

  const a = landmarks[LEFT_EYE_OUTER];
  const b = landmarks[RIGHT_EYE_OUTER];
  const nose = landmarks[NOSE_TIP];
  const ml = landmarks[MOUTH_LEFT];
  const mr = landmarks[MOUTH_RIGHT];

  if (!a || !b || !nose || !ml || !mr) return null;

  // Roll: angle of the line connecting outer eye corners
  const rollRad = Math.atan2(b.y - a.y, b.x - a.x);
  const roll = toDeg(rollRad);

  // Pitch: ratio of vertical distances (eyes mid to mouth mid) vs eye width
  const eyesMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const mouthMid = { x: (ml.x + mr.x) / 2, y: (ml.y + mr.y) / 2 };
  const dy = mouthMid.y - eyesMid.y;
  const dx = b.x - a.x;
  const eyeWidth = Math.hypot(dx, b.y - a.y);
  const pitch = eyeWidth > 0 ? toDeg(Math.atan2(dy, eyeWidth)) * 2 : 0; // scaled heuristic

  // Yaw: difference between nose to left vs right eye corner distances
  const dLeft = Math.hypot(nose.x - a.x, nose.y - a.y);
  const dRight = Math.hypot(nose.x - b.x, nose.y - b.y);
  const yaw = ((dRight - dLeft) / (dLeft + dRight)) * 40; // scale to degrees-like value

  return {
    roll,
    pitch,
    yaw,
  };
}