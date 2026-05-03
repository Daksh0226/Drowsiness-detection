export class EARSmoother {
  private leftEARHistory: number[] = [];
  private rightEARHistory: number[] = [];
  private readonly windowSize: number;

  constructor(windowSize: number = 7) {
    this.windowSize = Math.max(3, Math.min(15, windowSize));
  }

  addFrame(leftEAR: number, rightEAR: number): {
    smoothedLeftEAR: number;
    smoothedRightEAR: number;
    smoothedAverageEAR: number;
  } {
    this.leftEARHistory.push(leftEAR);
    this.rightEARHistory.push(rightEAR);

    if (this.leftEARHistory.length > this.windowSize) {
      this.leftEARHistory.shift();
      this.rightEARHistory.shift();
    }

    const smoothedLeftEAR = this.calculateMovingAverage(this.leftEARHistory);
    const smoothedRightEAR = this.calculateMovingAverage(this.rightEARHistory);
    const smoothedAverageEAR = (smoothedLeftEAR + smoothedRightEAR) / 2;

    return {
      smoothedLeftEAR,
      smoothedRightEAR,
      smoothedAverageEAR
    };
  }

  private calculateMovingAverage(values: number[]): number {
    if (values.length === 0) return 0;

    if (values.length === 1) {
      return values[0];
    }

    const sum = values.reduce((a, b) => a + b, 0);
    return sum / values.length;
  }

  reset(): void {
    this.leftEARHistory = [];
    this.rightEARHistory = [];
  }

  getHistorySize(): number {
    return this.leftEARHistory.length;
  }
}
