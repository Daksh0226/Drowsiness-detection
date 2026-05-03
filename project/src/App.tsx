import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Github, Info, Zap, Brain, Activity, Gauge } from 'lucide-react';
import { VideoFeed } from './components/VideoFeed';
import { Controls } from './components/Controls';
import { Dashboard } from './components/Dashboard';
import { AlertModal } from './components/AlertModal';
import { ReportModal } from './components/ReportModal';
import { CalibrationModal } from './components/CalibrationModal';
import { useCamera } from './hooks/useCamera';
import { useMediaPipeFaceDetection } from './hooks/useMediaPipeFaceDetection';
import { DetectionData, SessionStats } from './types';
import { exportSessionToCSV } from './utils/csvExport';
import { initEmailJS, sendEmergencyNotification } from './utils/notifications';
import GPSUtils, { GPSLocation } from './utils/gps';
import { CalibrationManager, CalibrationState } from './utils/calibration';
import { playCombinedAlert } from './utils/progressiveAlerts';

function App() {
  const { videoRef, isActive, isLoading, error, startCamera, stopCamera } = useCamera();
  
  const [detections, setDetections] = useState<DetectionData[]>([]);
  const [currentDetection, setCurrentDetection] = useState<DetectionData>();
  const [earThreshold, setEarThreshold] = useState(0.25);
  const [alertCount, setAlertCount] = useState(0);
  const [showAlert, setShowAlert] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number>(0);
  const [lastCompletedSession, setLastCompletedSession] = useState<{
    id: string;
    startTime: number;
    endTime: number;
    alertCount: number;
    detections: DetectionData[];
  } | null>(null);

  // Calibration state
  const [calibrationState, setCalibrationState] = useState<CalibrationState>({
    isCalibrating: false,
    baselineEAR: CalibrationManager.getBaselineEAR(),
    calibrationFrames: [],
    calibrationProgress: 0
  });
  const [showCalibration, setShowCalibration] = useState(false);

  // GPS state
  const [currentGPSLocation, setCurrentGPSLocation] = useState<GPSLocation | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isGPSLoading, setIsGPSLoading] = useState(false);
  
  const lastAlertTime = useRef<number>(0);
  const alertCooldown = 10000; // 10 seconds cooldown to prevent spam
  const lastNotificationTime = useRef<number>(0);
  const notificationCooldown = 60000; // 1 minute for emergency notifications

  // Fix for TS error: boolean | null to boolean
  const safeIsGPSLoading = isGPSLoading ?? false;

  // GPS capture function
  const captureGPSLocation = useCallback(async () => {
    if (!GPSUtils.isGPSAvailable()) {
      console.warn('📍 GPS not available in this browser');
      setGpsError('GPS not supported');
      return null;
    }

    setIsGPSLoading(true);
    setGpsError(null);

    try {
      const location = await GPSUtils.getLocationWithRetry();
      setCurrentGPSLocation(location);
      console.log('📍 GPS location captured for alert:', GPSUtils.formatCoordinates(location.latitude, location.longitude));
      return location;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'GPS location failed';
      console.error('❌ GPS capture failed:', errorMessage);
      setGpsError(errorMessage);
      return null;
    } finally {
      setIsGPSLoading(false);
    }
  }, []);

  // Progressive alert function with audio + vibration
  const playAlert = useCallback((intensity: number = 1) => {
    playCombinedAlert(intensity);
  }, []);

  // Handle detection data
  const handleDetection = useCallback((data: DetectionData) => {
    // Handle calibration if in progress
    if (calibrationState.isCalibrating && data.faceDetected) {
      const newCalibState = CalibrationManager.addCalibrationFrame(data.averageEAR);
      setCalibrationState(newCalibState);

      if (newCalibState.calibrationFrames.length >= 60) {
        const result = CalibrationManager.completeCalibration();
        if (result) {
          setEarThreshold(result.adaptiveThreshold);
          setCalibrationState({ ...newCalibState, isCalibrating: false });
          setShowCalibration(false);
          console.log('✅ Calibration completed:', {
            baselineEAR: result.baselineEAR.toFixed(3),
            adaptiveThreshold: result.adaptiveThreshold.toFixed(3)
          });
          CalibrationManager.saveToStorage();
        }
      }
      return;
    }

    console.log('🔍 Detection:', {
      leftEAR: data.leftEAR.toFixed(3),
      rightEAR: data.rightEAR.toFixed(3),
      averageEAR: data.averageEAR.toFixed(3),
      threshold: earThreshold.toFixed(3),
      mar: data.mar?.toFixed(3),
      headPitch: data.headPitch?.toFixed(1),
      isDrowsy: data.isDrowsy,
      level: data.drowsinessLevel,
      confidence: data.confidence.toFixed(2),
      faceDetected: data.faceDetected,
      isBlinking: data.isBlinking,
      eyesClosedDuration: data.eyesClosedDuration?.toFixed(0)
    });

    // Include current GPS location in detection data if available
    const detectionWithGPS: DetectionData = {
      ...data,
      latitude: currentGPSLocation?.latitude,
      longitude: currentGPSLocation?.longitude,
      gpsTimestamp: currentGPSLocation?.timestamp
    };

    setCurrentDetection(detectionWithGPS);
    setDetections(prev => [...prev.slice(-199), detectionWithGPS]);

    // Handle alerts based on drowsiness level
    if (data.faceDetected && data.drowsinessLevel !== 'normal') {
      const now = Date.now();
      if (now - lastAlertTime.current > alertCooldown) {
        let intensity = 1;
        let shouldTriggerAlert = false;

        switch (data.drowsinessLevel) {
          case 'mild_warning':
            intensity = 0.5;
            shouldTriggerAlert = true;
            break;
          case 'warning_1':
          case 'warning_2':
            intensity = 0.7;
            shouldTriggerAlert = false;
            break;
          case 'warning_3':
            intensity = 0.9;
            shouldTriggerAlert = false;
            break;
          case 'drowsy':
            intensity = 1.5;
            shouldTriggerAlert = true;
            break;
          case 'severe_drowsiness':
            intensity = 2.5;
            shouldTriggerAlert = true;
            break;
        }

        if (shouldTriggerAlert) {
          console.log('🚨 ALERT TRIGGERED!', data.drowsinessLevel, 'intensity:', intensity);
          setAlertCount(prev => prev + 1);
          setShowAlert(true);
          playAlert(intensity);
          lastAlertTime.current = now;

          if (data.drowsinessLevel === 'drowsy' || data.drowsinessLevel === 'severe_drowsiness') {
            captureGPSLocation().catch(err => {
              console.error('GPS capture error:', err);
            });
          }

          if (data.drowsinessLevel === 'severe_drowsiness') {
            if (now - lastNotificationTime.current > notificationCooldown) {
              sendEmergencyNotification(data.drowsinessLevel)
                .catch(err => console.error('Notification error:', err));
              lastNotificationTime.current = now;
            }
          }
        }
      }
    }
  }, [playAlert, captureGPSLocation, calibrationState.isCalibrating, earThreshold]);

  const { isModelLoaded, isDetecting } = useMediaPipeFaceDetection(
    videoRef.current,
    isActive,
    earThreshold,
    handleDetection
  );

  // Initialize EmailJS on mount
  useEffect(() => {
    initEmailJS();
  }, []);

  // Calculate session statistics
  const validDetections = detections.filter(d => d.faceDetected);
  // Severity counters
  let mildCount = 0;
  let moderateCount = 0;
  let severeCount = 0;
  let alertCountLocal = 0;

  validDetections.forEach(d => {
    switch (d.drowsinessLevel) {
      case 'mild_warning':
        mildCount++;
        break;
      case 'drowsy':
        moderateCount++;
        break;
      case 'severe_drowsiness':
        severeCount++;
        break;
      default:
        break;
    }
  });

  // Alert count from state
  alertCountLocal = alertCount;

  const stats: SessionStats = {
    totalDetections: validDetections.length,
    drowsyDetections: moderateCount + severeCount,
    alertCount: alertCountLocal,
    averageEAR: validDetections.length > 0
      ? validDetections.reduce((sum, d) => sum + d.averageEAR, 0) / validDetections.length
      : 0,
    // New metrics
    averageMAR: validDetections.length > 0
      ? validDetections.reduce((sum, d) => sum + (d.mar ?? 0), 0) / validDetections.length
      : 0,
    yawnDetections: validDetections.filter(d => d.yawnDetected).length,
    headPoseAlerts: validDetections.filter(d => Boolean(d.headAlert)).length,

    drowsinessRate: validDetections.length > 0
      ? (validDetections.filter(d => d.drowsinessLevel !== 'normal').length / validDetections.length) * 100
      : 0,
    sessionDuration: sessionStartTime > 0 ? (Date.now() - sessionStartTime) / 1000 / 60 : 0,

    // New severity percentages
    mildCount,
    moderateCount,
    severeCount,
    mildPercent: validDetections.length > 0 ? (mildCount / validDetections.length) * 100 : 0,
    moderatePercent: validDetections.length > 0 ? (moderateCount / validDetections.length) * 100 : 0,
    severePercent: validDetections.length > 0 ? (severeCount / validDetections.length) * 100 : 0,
    alertPercent: validDetections.length > 0 ? (alertCountLocal / validDetections.length) * 100 : 0,
  };

  // Create session data for report - use current session or last completed session
  const getSessionDataForReport = () => {
    if (sessionStartTime > 0) {
      // Current active session
      return {
        id: `session-${sessionStartTime}`,
        startTime: sessionStartTime,
        endTime: undefined,
        alertCount,
        detections: validDetections
      };
    } else if (lastCompletedSession) {
      // Last completed session
      return {
        id: lastCompletedSession.id,
        startTime: lastCompletedSession.startTime,
        endTime: lastCompletedSession.endTime,
        alertCount: lastCompletedSession.alertCount,
        detections: lastCompletedSession.detections
      };
    }
    return null;
  };

  const handleCalibrationStart = async () => {
    console.log('📊 Starting calibration...');
    CalibrationManager.resetCalibration();
    const state = CalibrationManager.startCalibration();
    setCalibrationState(state);
    setShowCalibration(true);
    
    if (!isActive) {
      await startCamera();
    }
  };

  const handleCalibrationCancel = () => {
    console.log('📊 Calibration cancelled');
    CalibrationManager.resetCalibration();
    setCalibrationState({
      isCalibrating: false,
      baselineEAR: CalibrationManager.getBaselineEAR(),
      calibrationFrames: [],
      calibrationProgress: 0
    });
    setShowCalibration(false);
  };

  const handleStart = async () => {
    console.log('🚀 Starting detection session...');
    await startCamera();
    setDetections([]);
    setAlertCount(0);
    setCurrentDetection(undefined);
    setSessionStartTime(Date.now());
    lastAlertTime.current = 0;
  };

  const handleStop = () => {
    console.log('⏹️ Stopping detection session...');
    
    // Save the completed session data before resetting
    if (sessionStartTime > 0 && validDetections.length > 0) {
      const completedSession = {
        id: `session-${sessionStartTime}`,
        startTime: sessionStartTime,
        endTime: Date.now(),
        alertCount,
        detections: [...validDetections] // Create a copy
      };
      setLastCompletedSession(completedSession);
      console.log('💾 Session data saved for report:', completedSession);
    }
    
    stopCamera();
    setSessionStartTime(0);
  };

  const handleEarThresholdChange = (value: number) => {
    console.log('⚙️ EAR Threshold changed to:', value);
    setEarThreshold(value);
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
  };

  const handleShowReport = () => {
    console.log('📊 Opening report modal...');
    const sessionData = getSessionDataForReport();
    
    if (sessionData && sessionData.detections.length > 0) {
      setShowReport(true);
      console.log('📊 Report opened with session data:', sessionData);
    } else {
      console.log('📊 No session data available for report');
      alert('No session data available. Please start and complete a detection session first.');
    }
  };

  const handleCloseReport = () => {
    console.log('📊 Closing report modal...');
    setShowReport(false);
  };

  const exportData = () => {
    const sessionData = getSessionDataForReport();
    if (sessionData) {
      exportSessionToCSV(sessionData);
      console.log('📊 Data exported successfully');
    } else {
      console.log('📊 No session data to export');
    }
  };

  // Check if we have data available for reports/export
  const hasDataAvailable = () => {
    const sessionData = getSessionDataForReport();
    return sessionData && sessionData.detections.length > 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-40 shadow-sm"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-purple-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                  AI Drowsiness Detector Pro
                </h1>
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <Brain className="w-3 h-3 text-purple-500" />
                  MediaPipe Face Mesh • Real-time Detection
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              {/* Live Stats */}
              <div className="hidden md:flex items-center space-x-4 text-sm">
                <div className="text-center px-3 py-1 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="font-bold text-blue-700">{stats.totalDetections}</div>
                  <div className="text-xs text-blue-600">Detections</div>
                </div>
                <div className="text-center px-3 py-1 bg-red-50 rounded-lg border border-red-200">
                  <div className="font-bold text-red-700">{alertCount}</div>
                  <div className="text-xs text-red-600">Alerts</div>
                </div>
                <div className="text-center px-3 py-1 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="font-bold text-purple-700">{stats.drowsinessRate.toFixed(1)}%</div>
                  <div className="text-xs text-purple-600">Drowsy Rate</div>
                </div>
                {currentDetection?.faceDetected && (
                  <div className="text-center px-3 py-1 bg-emerald-50 rounded-lg border border-emerald-200">
                    <div className="font-bold text-emerald-700">{(currentDetection.confidence * 100).toFixed(0)}%</div>
                    <div className="text-xs text-emerald-600">Confidence</div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100"
                >
                  <Github className="w-5 h-5" />
                </a>
                <button className="text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100">
                  <Info className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-8">
            <VideoFeed
              videoRef={videoRef}
              isActive={isActive}
              isLoading={isLoading}
              error={error}
              isModelLoaded={isModelLoaded}
              isDetecting={isDetecting}
            />
            
            <Controls
              isActive={isActive}
              isLoading={isLoading}
              onStart={handleStart}
              onStop={handleStop}
              earThreshold={earThreshold}
              onEarThresholdChange={handleEarThresholdChange}
              hasData={hasDataAvailable()}
              isModelLoaded={isModelLoaded}
              onExportData={exportData}
              onShowReport={handleShowReport}
              onCalibration={handleCalibrationStart}
            />
          </div>

          {/* Right Column */}
          <div>
            <Dashboard
              detections={detections}
              currentDetection={currentDetection}
              stats={stats}
              earThreshold={earThreshold}
              currentGPSLocation={currentGPSLocation}
              gpsError={gpsError}
              isGPSLoading={safeIsGPSLoading}
            />
          </div>
        </div>

        {/* Info Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12 bg-gradient-to-r from-white to-gray-50 rounded-2xl shadow-xl p-8 border"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
            Advanced MediaPipe Detection System
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-white rounded-xl shadow-sm border">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📹</span>
              </div>
              <h3 className="font-bold text-gray-800 mb-2">Real-time Analysis</h3>
              <p className="text-sm text-gray-600">
                30 FPS detection with MediaPipe Face Mesh for maximum accuracy
              </p>
            </div>
            <div className="text-center p-6 bg-white rounded-xl shadow-sm border">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Brain className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="font-bold text-gray-800 mb-2">MediaPipe AI</h3>
              <p className="text-sm text-gray-600">
                468-point face mesh with precise Eye Aspect Ratio calculation
              </p>
            </div>
            <div className="text-center p-6 bg-white rounded-xl shadow-sm border">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-amber-200 rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⚠️</span>
              </div>
              <h3 className="font-bold text-gray-800 mb-2">Smart Alerts</h3>
              <p className="text-sm text-gray-600">
                Intelligent alerting system with confidence scoring and cooldown
              </p>
            </div>
            <div className="text-center p-6 bg-white rounded-xl shadow-sm border">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Activity className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="font-bold text-gray-800 mb-2">Live Dashboard</h3>
              <p className="text-sm text-gray-600">
                Real-time visualization with comprehensive drowsiness analytics
              </p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Alert Modal */}
      <AlertModal
        isVisible={showAlert}
        onClose={handleCloseAlert}
        alertCount={alertCount}
        currentDetection={currentDetection}
      />

      {/* Report Modal */}
      <ReportModal
        isVisible={showReport}
        onClose={handleCloseReport}
        session={getSessionDataForReport()}
        detections={getSessionDataForReport()?.detections || []}
      />

      {/* Calibration Modal */}
      <CalibrationModal
        isOpen={showCalibration}
        calibrationState={calibrationState}
        onCancel={handleCalibrationCancel}
      />
    </div>
  );
}

export default App;