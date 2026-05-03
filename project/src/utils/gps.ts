export interface GPSLocation {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy?: number;
}

export interface GPSOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

// GPS utility functions
export class GPSUtils {
  private static retryTimeout: NodeJS.Timeout | null = null;

  /**
   * Get current GPS location using browser geolocation API
   */
  static async getCurrentLocation(options: GPSOptions = {}): Promise<GPSLocation> {
    const defaultOptions: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000, // 10 seconds
      maximumAge: 30000, // Accept cached position up to 30 seconds old
      ...options
    };

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: GPSLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timestamp: position.timestamp,
            accuracy: position.coords.accuracy
          };
          console.log('📍 GPS Location acquired:', location);
          resolve(location);
        },
        (error) => {
          console.error('❌ GPS Error:', error);
          reject(error);
        },
        defaultOptions
      );
    });
  }

  /**
   * Get GPS location with retry mechanism
   */
  static async getLocationWithRetry(options: GPSOptions = {}, maxRetries: number = 1): Promise<GPSLocation> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.getCurrentLocation(options);
      } catch (error) {
        console.warn(`📍 GPS attempt ${attempt + 1} failed:`, error);

        if (attempt < maxRetries) {
          console.log('⏳ Retrying GPS in 5 seconds...');
          await new Promise(resolve => {
            this.retryTimeout = setTimeout(resolve, 5000);
          });
        } else {
          throw error;
        }
      }
    }
    throw new Error('GPS location could not be obtained after retries');
  }

  /**
   * Format GPS coordinates for display
   */
  static formatCoordinates(latitude: number, longitude: number): string {
    const latDir = latitude >= 0 ? 'N' : 'S';
    const lonDir = longitude >= 0 ? 'E' : 'W';

    return `${Math.abs(latitude).toFixed(6)}°${latDir}, ${Math.abs(longitude).toFixed(6)}°${lonDir}`;
  }

  /**
   * Check if GPS is available
   */
  static isGPSAvailable(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Clean up any pending timeouts
   */
  static cleanup(): void {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
  }
}

export default GPSUtils;
