export interface BlinkDetectionState {
  isBlinking: boolean;
  blinkCount: number;
  lastBlinkTime: number;
  blinkDuration: number;
}

export class BlinkDetector {
  private eyesClosedStartTime: number | null = null;
  private blinkCount: number = 0;
  private lastBlinkTime: number = 0;
  private currentBlinkDuration: number = 0;
  
  private readonly BLINK_THRESHOLD_MS = 50;
  private readonly MAX_BLINK_DURATION_MS = 400;
  private readonly MIN_BLINK_DURATION_MS = 50;

  processFrame(earThreshold: number, currentAverageEAR: number): BlinkDetectionState {
    const isEyesClosed = currentAverageEAR < earThreshold;
    const now = Date.now();

    if (isEyesClosed && !this.eyesClosedStartTime) {
      this.eyesClosedStartTime = now;
      this.currentBlinkDuration = 0;
    }

    if (!isEyesClosed && this.eyesClosedStartTime) {
      this.currentBlinkDuration = now - this.eyesClosedStartTime;

      if (
        this.currentBlinkDuration >= this.MIN_BLINK_DURATION_MS &&
        this.currentBlinkDuration <= this.MAX_BLINK_DURATION_MS
      ) {
        this.blinkCount++;
        this.lastBlinkTime = now;
      }

      this.eyesClosedStartTime = null;
    }

    if (isEyesClosed && this.eyesClosedStartTime) {
      this.currentBlinkDuration = now - this.eyesClosedStartTime;
    }

    return {
      isBlinking:
        this.eyesClosedStartTime !== null &&
        this.currentBlinkDuration < this.MAX_BLINK_DURATION_MS,
      blinkCount: this.blinkCount,
      lastBlinkTime: this.lastBlinkTime,
      blinkDuration: this.currentBlinkDuration
    };
  }

  isLikelyBlink(closedDuration: number): boolean {
    return (
      closedDuration >= this.MIN_BLINK_DURATION_MS &&
      closedDuration <= this.MAX_BLINK_DURATION_MS
    );
  }

  getBlinkRate(windowMs: number = 60000): number {
    const now = Date.now();
    const cutoffTime = now - windowMs;

    if (this.lastBlinkTime < cutoffTime) {
      return 0;
    }

    return (this.blinkCount * 60000) / windowMs;
  }

  reset(): void {
    this.eyesClosedStartTime = null;
    this.blinkCount = 0;
    this.lastBlinkTime = 0;
    this.currentBlinkDuration = 0;
  }
}
