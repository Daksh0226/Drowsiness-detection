export interface DetectionData {
  // Eye metrics
  leftEAR: number;
  rightEAR: number;
  averageEAR: number;

  // Mouth metrics
  mar?: number; // Mouth Aspect Ratio
  yawnDetected: boolean;

  // Head pose (degrees)
  headRoll?: number;  // rotation around Z
  headPitch?: number; // rotation around X
  headYaw?: number;   // rotation around Y
  headAlert?: boolean; // exceeds pose thresholds

  // Fusion decision
  isDrowsy: boolean; // combined decision: eyes OR mouth OR head pose
  triggersCount?: number; // number of triggers at this timestamp

  // GPS location data (captured during alerts)
  latitude?: number;
  longitude?: number;
  gpsTimestamp?: number;

  // Blink and timing data
  isBlinking?: boolean;
  blinkCount?: number;
  eyesClosedDuration?: number;

  // Enhanced confidence and alert logic
  rollingConfidence?: number; // rolling average confidence over last 5 frames
  conditionsPersist?: boolean; // whether alert conditions have persisted for required frames
  suppressAlert?: boolean; // whether alerts should be suppressed due to high confidence

  // Meta
  timestamp: number;
  drowsinessLevel: 'normal' | 'mild_warning' | 'warning_1' | 'warning_2' | 'warning_3' | 'drowsy' | 'severe_drowsiness';
  confidence: number;
  faceDetected: boolean;
}

export interface SessionStats {
  totalDetections: number;
  drowsyDetections: number;
  alertCount: number;
  averageEAR: number;
  // New stats
  averageMAR?: number;
  yawnDetections?: number;
  headPoseAlerts?: number;

  drowsinessRate: number;
  sessionDuration: number;

  // Severity counters and percentages
  mildCount?: number;
  moderateCount?: number;
  severeCount?: number;
  mildPercent?: number;
  moderatePercent?: number;
  severePercent?: number;
  alertPercent?: number;
}

export interface SessionData {
  id: string;
  startTime: number;
  endTime?: number;
  alertCount: number;
  detections: DetectionData[];
}

export interface FaceLandmarks {
  x: number;
  y: number;
  z?: number;
}

export interface PoseThresholds {
  earThreshold: number; // previously sensitivity
  marThreshold: number; // yawn threshold
  rollThresholdDeg: number;
  pitchThresholdDeg: number;
  yawThresholdDeg: number;
}