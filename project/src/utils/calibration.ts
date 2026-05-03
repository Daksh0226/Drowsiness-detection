export interface CalibrationState {
  isCalibrating: boolean;
  baselineEAR: number | null;
  calibrationFrames: number[];
  calibrationProgress: number;
}

export interface CalibrationResult {
  baselineEAR: number;
  adaptiveThreshold: number;
}

const CALIBRATION_FRAMES_REQUIRED = 60;
const CALIBRATION_THRESHOLD_PERCENTAGE = 0.85;

export class CalibrationManager {
  private static baselineEAR: number | null = null;
  private static calibrationFrames: number[] = [];
  private static isCalibrating = false;

  static startCalibration(): CalibrationState {
    this.calibrationFrames = [];
    this.isCalibrating = true;
    return this.getState();
  }

  static addCalibrationFrame(averageEAR: number): CalibrationState {
    if (!this.isCalibrating) {
      return this.getState();
    }

    if (averageEAR > 0) {
      this.calibrationFrames.push(averageEAR);
    }

    if (this.calibrationFrames.length >= CALIBRATION_FRAMES_REQUIRED) {
      this.completeCalibration();
    }

    return this.getState();
  }

  static completeCalibration(): CalibrationResult | null {
    if (this.calibrationFrames.length === 0) {
      return null;
    }

    const sorted = [...this.calibrationFrames].sort((a, b) => a - b);
    const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    const stdDev = Math.sqrt(
      sorted.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / sorted.length
    );

    this.baselineEAR = mean;
    this.isCalibrating = false;

    const adaptiveThreshold = Math.max(
      0.18,
      Math.min(0.28, mean * CALIBRATION_THRESHOLD_PERCENTAGE)
    );

    return {
      baselineEAR: mean,
      adaptiveThreshold
    };
  }

  static getState(): CalibrationState {
    return {
      isCalibrating: this.isCalibrating,
      baselineEAR: this.baselineEAR,
      calibrationFrames: [...this.calibrationFrames],
      calibrationProgress: Math.min(
        100,
        (this.calibrationFrames.length / CALIBRATION_FRAMES_REQUIRED) * 100
      )
    };
  }

  static resetCalibration(): void {
    this.baselineEAR = null;
    this.calibrationFrames = [];
    this.isCalibrating = false;
  }

  static getBaselineEAR(): number | null {
    return this.baselineEAR;
  }

  static isCurrentlyCalibrating(): boolean {
    return this.isCalibrating;
  }

  static loadFromStorage(): void {
    try {
      const stored = localStorage.getItem('drowsiness_calibration');
      if (stored) {
        const data = JSON.parse(stored);
        this.baselineEAR = data.baselineEAR;
      }
    } catch {
      console.warn('Failed to load calibration from storage');
    }
  }

  static saveToStorage(): void {
    try {
      localStorage.setItem('drowsiness_calibration', JSON.stringify({
        baselineEAR: this.baselineEAR,
        timestamp: Date.now()
      }));
    } catch {
      console.warn('Failed to save calibration to storage');
    }
  }
}
