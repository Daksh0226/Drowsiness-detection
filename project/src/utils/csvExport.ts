import { SessionData, DetectionData } from '../types';

export function exportSessionToCSV(session: SessionData): void {
  const headers = [
    'Timestamp',
    'Date/Time',
    'Left EAR',
    'Right EAR',
    'Average EAR',
    'MAR',
    'Yawn Detected',
    'Head Roll (deg)',
    'Head Pitch (deg)',
    'Head Yaw (deg)',
    'Head Pose Alert',
    'Drowsy Status',
    'Drowsiness Level',
    'Severity Bucket',
    'Confidence',
    'Rolling Confidence',
    'Conditions Persist',
    'Suppress Alert',
    'Triggers Count',
    'GPS Latitude',
    'GPS Longitude',
    'GPS Timestamp'
  ];

  // Map drowsiness level to severity bucket
  const getSeverityBucket = (level: string): string => {
    switch (level) {
      case 'mild_warning':
        return 'MILD';
      case 'drowsy':
        return 'MODERATE';
      case 'severe_drowsiness':
        return 'SEVERE';
      case 'warning_1':
      case 'warning_2':
      case 'warning_3':
        return 'WARNING';
      default:
        return 'NORMAL';
    }
  };

  const toRow = (d: DetectionData) => [
    d.timestamp,
    new Date(d.timestamp).toISOString(),
    d.leftEAR.toFixed(4),
    d.rightEAR.toFixed(4),
    d.averageEAR.toFixed(4),
    (d.mar ?? 0).toFixed(4),
    d.yawnDetected ? 'YES' : 'NO',
    (d.headRoll ?? 0).toFixed(2),
    (d.headPitch ?? 0).toFixed(2),
    (d.headYaw ?? 0).toFixed(2),
    d.headAlert ? 'YES' : 'NO',
    d.isDrowsy ? 'DROWSY' : 'ALERT',
    d.drowsinessLevel.toUpperCase(),
    getSeverityBucket(d.drowsinessLevel),
    d.confidence.toFixed(3),
    (d.rollingConfidence ?? 0).toFixed(3),
    d.conditionsPersist ? 'YES' : 'NO',
    d.suppressAlert ? 'YES' : 'NO',
    d.triggersCount ?? 0,
    d.latitude ?? '',
    d.longitude ?? '',
    d.gpsTimestamp ? new Date(d.gpsTimestamp).toISOString() : ''
  ].join(',');

  const csvContent = [
    headers.join(','),
    ...session.detections.map(toRow)
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `drowsiness-session-${new Date(session.startTime).toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}