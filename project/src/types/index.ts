export interface DetectionResult {
  leftEAR: number;
  rightEAR: number;
  averageEAR: number;
  isDrowsy: boolean;
  timestamp: number;
  confidence: number;
  drowsinessLevel: 'normal' | 'mild_warning' | 'warning_1' | 'warning_2' | 'warning_3' | 'drowsy' | 'severe_drowsiness';
  consecutiveFrames: number;
}

export interface SessionData {
  id: string;
  startTime: number;
  endTime?: number;
  detections: DetectionResult[];
  alertCount: number;
  totalDrowsyTime: number;
}

export interface Point {
  x: number;
  y: number;
}
