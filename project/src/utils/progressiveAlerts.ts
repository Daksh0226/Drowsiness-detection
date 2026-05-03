export type AlertStage = 'none' | 'warning' | 'alert' | 'critical';
export type AlertType = 'audio' | 'vibration' | 'visual';

export interface AlertState {
  stage: AlertStage;
  intensity: number;
  activatedAt: number;
}

export class ProgressiveAlertManager {
  private currentStage: AlertStage = 'none';
  private stageActivatedAt: number = 0;
  private readonly stageDurations = {
    warning: 1000,
    alert: 2000,
    critical: Infinity
  };

  processDetection(
    drowsinessLevel: string,
    eyesClosedDuration: number
  ): AlertState {
    const now = Date.now();
    let newStage: AlertStage = 'none';

    if (
      drowsinessLevel === 'severe_drowsiness' ||
      eyesClosedDuration > 6000
    ) {
      newStage = 'critical';
    } else if (
      drowsinessLevel === 'drowsy' ||
      eyesClosedDuration > 4500
    ) {
      newStage = 'alert';
    } else if (
      drowsinessLevel === 'warning_3' ||
      drowsinessLevel === 'warning_2' ||
      eyesClosedDuration > 800
    ) {
      newStage = 'warning';
    }

    if (newStage !== this.currentStage) {
      this.currentStage = newStage;
      this.stageActivatedAt = now;
    }

    const stageDuration = now - this.stageActivatedAt;
    const intensity = this.calculateIntensity(newStage, stageDuration);

    return {
      stage: newStage,
      intensity,
      activatedAt: this.stageActivatedAt
    };
  }

  private calculateIntensity(stage: AlertStage, duration: number): number {
    switch (stage) {
      case 'none':
        return 0;
      case 'warning':
        return Math.min(1, 0.3 + (duration / 2000) * 0.3);
      case 'alert':
        return Math.min(1, 0.6 + (duration / 3000) * 0.3);
      case 'critical':
        return Math.min(1, 0.9 + Math.min(0.1, duration / 5000) * 0.1);
      default:
        return 0;
    }
  }

  getCurrentStage(): AlertStage {
    return this.currentStage;
  }

  reset(): void {
    this.currentStage = 'none';
    this.stageActivatedAt = 0;
  }
}

export function triggerAudioAlert(intensity: number = 1): void {
  try {
    const audioContext = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    const baseFreq = 800;
    const freqBoost = Math.min(600, intensity * 300);
    const duration = 0.4 + Math.min(0.8, 0.3 * intensity);
    const start = audioContext.currentTime;

    oscillator.frequency.setValueAtTime(baseFreq + freqBoost, start);
    oscillator.frequency.setValueAtTime(baseFreq + freqBoost + 200, start + 0.1);
    oscillator.frequency.setValueAtTime(baseFreq + freqBoost, start + 0.2);

    const startGain = Math.min(0.7, 0.2 + 0.5 * intensity);
    gainNode.gain.setValueAtTime(startGain, start);
    gainNode.gain.exponentialRampToValueAtTime(0.01, start + duration);

    oscillator.start(start);
    oscillator.stop(start + duration);
  } catch (error) {
    console.error('❌ Audio alert failed:', error);
  }
}

export function triggerVibration(intensity: number = 1): void {
  if (!navigator.vibrate) {
    console.log('📳 Vibration not supported on this device');
    return;
  }

  try {
    const pattern = calculateVibrationPattern(intensity);
    navigator.vibrate(pattern);
  } catch (error) {
    console.error('❌ Vibration alert failed:', error);
  }
}

function calculateVibrationPattern(intensity: number): number | number[] {
  const baseDuration = 50;
  const maxDuration = 200;
  const durationScaled = baseDuration + (intensity * (maxDuration - baseDuration));

  if (intensity < 0.4) {
    return durationScaled;
  } else if (intensity < 0.7) {
    return [durationScaled, 100, durationScaled];
  } else {
    return [durationScaled, 100, durationScaled, 100, durationScaled];
  }
}

export function playCombinedAlert(intensity: number = 1): void {
  triggerAudioAlert(intensity);

  if (intensity > 0.5) {
    setTimeout(() => {
      triggerVibration(intensity);
    }, 100);
  }
}
