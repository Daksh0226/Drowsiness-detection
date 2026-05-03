import React from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Activity, AlertTriangle, Eye, TrendingUp, BarChart3, Brain, Navigation, MapPin } from 'lucide-react';
import { DetectionData, SessionStats } from '../types';
import GPSUtils, { GPSLocation } from '../utils/gps';

interface DashboardProps {
  detections: DetectionData[];
  currentDetection?: DetectionData;
  stats: SessionStats;
  earThreshold: number;
  currentGPSLocation?: GPSLocation | null;
  gpsError?: string | null;
  isGPSLoading: boolean;
}

export function Dashboard({
  detections,
  currentDetection,
  stats,
  earThreshold,
  currentGPSLocation,
  gpsError,
  isGPSLoading
}: DashboardProps) {
  // Prepare chart data (last 50 points for performance)
  const chartData = detections
    .filter(d => d.faceDetected) // Only show data when face is detected
    .slice(-50)
    .map((detection, index) => ({
      index,
      time: new Date(detection.timestamp).toLocaleTimeString(),
      averageEAR: Number(detection.averageEAR.toFixed(3)),
      leftEAR: Number(detection.leftEAR.toFixed(3)),
      rightEAR: Number(detection.rightEAR.toFixed(3)),
      mar: detection.mar ? Number(detection.mar.toFixed(3)) : 0,
      threshold: earThreshold,
      confidence: detection.confidence
    }));

  const getStatusColor = () => {
    if (!currentDetection || !currentDetection.faceDetected) return 'border-gray-300 bg-gray-50';

    switch (currentDetection.drowsinessLevel) {
      case 'severe_drowsiness': return 'border-red-700 bg-red-50';
      case 'drowsy': return 'border-red-500 bg-red-50';
      case 'warning_3': return 'border-orange-500 bg-orange-50';
      case 'warning_2': return 'border-orange-400 bg-orange-50';
      case 'warning_1': return 'border-orange-300 bg-orange-50';
      case 'mild_warning': return 'border-yellow-400 bg-yellow-50';
      default: return 'border-emerald-400 bg-emerald-50';
    }
  };

  const getStatusText = () => {
    if (!currentDetection || !currentDetection.faceDetected) return 'NO FACE DETECTED';

    // Enhanced status display based on new logic
    if (currentDetection.suppressAlert) return 'FOCUSED (HIGH CONFIDENCE)';
    if (currentDetection.isBlinking) return 'BLINKING';

    switch (currentDetection.drowsinessLevel) {
      case 'severe_drowsiness': return 'SEVERE DROWSINESS';
      case 'drowsy': return 'DROWSY ALERT';
      case 'warning_3': return 'WARNING 3 (DROWSINESS IMMINENT)';
      case 'warning_2': return 'WARNING 2 (EYES STILL CLOSED)';
      case 'warning_1': return 'WARNING 1 (EYES CLOSED)';
      case 'mild_warning':
        // Distinguish between yawning and head down
        if (currentDetection.yawnDetected) return 'MILD WARNING (YAWNING)';
        if (currentDetection.headAlert) return 'MILD WARNING (HEAD DOWN)';
        return 'MILD WARNING';
      default: return 'NORMAL';
    }
  };

  const getStatusTextColor = () => {
    if (!currentDetection || !currentDetection.faceDetected) return 'text-gray-600';

    switch (currentDetection.drowsinessLevel) {
      case 'severe_drowsiness': return 'text-red-700';
      case 'drowsy': return 'text-red-600';
      case 'warning_3': return 'text-orange-700';
      case 'warning_2': return 'text-orange-600';
      case 'warning_1': return 'text-orange-500';
      case 'mild_warning': return 'text-yellow-700';
      default: return 'text-emerald-700';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-xl p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-purple-600" />
          Real-time Dashboard
        </h2>
        <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
          {stats.totalDetections} detections
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className={`p-4 rounded-xl border-2 ${getStatusColor()}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-1 font-medium">Status</p>
              <p className={`font-bold text-sm ${getStatusTextColor()}`}>
                {getStatusText()}
              </p>
            </div>
            <Eye className={`w-6 h-6 ${getStatusTextColor().replace('text-', 'text-').replace('700', '500')}`} />
          </div>
        </div>

        <div className="p-4 rounded-xl border-2 border-blue-200 bg-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-1 font-medium">Current EAR</p>
              <p className="font-bold text-blue-700 text-sm">
                {currentDetection?.averageEAR.toFixed(3) || '0.000'}
              </p>
            </div>
            <Activity className="w-6 h-6 text-blue-500" />
          </div>
        </div>

        <div className="p-4 rounded-xl border-2 border-amber-200 bg-amber-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-1 font-medium">Alerts</p>
              <p className="font-bold text-amber-700 text-sm">{stats.alertCount}</p>
            </div>
            <AlertTriangle className="w-6 h-6 text-amber-500" />
          </div>
        </div>

        <div className="p-4 rounded-xl border-2 border-purple-200 bg-purple-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-1 font-medium">Confidence</p>
              <p className="font-bold text-purple-700 text-sm">
                {currentDetection?.confidence ? `${(currentDetection.confidence * 100).toFixed(0)}%` : '0%'}
              </p>
            </div>
            <Brain className="w-6 h-6 text-purple-500" />
          </div>
        </div>

        {/* GPS Status Card */}
        <div className={`p-4 rounded-xl border-2 ${
          gpsError ? 'border-red-200 bg-red-50' :
          isGPSLoading ? 'border-yellow-200 bg-yellow-50' :
          currentGPSLocation ? 'border-green-200 bg-green-50' :
          'border-gray-200 bg-gray-50'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-1 font-medium">GPS Location</p>
              {isGPSLoading ? (
                <p className="font-bold text-yellow-700 text-sm">Loading...</p>
              ) : gpsError ? (
                <p className="font-bold text-red-700 text-sm">Error</p>
              ) : currentGPSLocation ? (
                <p className="font-bold text-green-700 text-sm">
                  {GPSUtils.formatCoordinates(currentGPSLocation.latitude, currentGPSLocation.longitude)}
                </p>
              ) : (
                <p className="font-bold text-gray-700 text-sm">Not Available</p>
              )}
            </div>
            <Navigation className={`w-6 h-6 ${
              gpsError ? 'text-red-500' :
              isGPSLoading ? 'text-yellow-500' :
              currentGPSLocation ? 'text-green-500' :
              'text-gray-400'
            }`} />
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          Eye/Mouth Timeline
        </h3>
        <div className="h-64 bg-gray-50 rounded-xl p-4 border">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="time" 
                  stroke="#6b7280"
                  fontSize={10}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  domain={[0, 1]}
                  stroke="#6b7280"
                  fontSize={10}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                  formatter={(value: any, name: string) => [
                    typeof value === 'number' ? value.toFixed(3) : value,
                    name === 'averageEAR' ? 'Average EAR' :
                    name === 'leftEAR' ? 'Left Eye' :
                    name === 'rightEAR' ? 'Right Eye' :
                    name === 'mar' ? 'MAR' :
                    name === 'threshold' ? 'Drowsy Threshold' : name
                  ]}
                />
                
                <ReferenceLine
                  y={earThreshold}
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  label={{ value: "EAR Threshold", position: "top", fontSize: 10 }}
                />
                
                <Line
                  type="monotone"
                  dataKey="averageEAR"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={false}
                  name="averageEAR"
                />
                <Line
                  type="monotone"
                  dataKey="leftEAR"
                  stroke="#10b981"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  dot={false}
                  name="leftEAR"
                />
                <Line
                  type="monotone"
                  dataKey="rightEAR"
                  stroke="#f59e0b"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  dot={false}
                  name="rightEAR"
                />
                {/* Optional MAR line if present */}
                <Line
                  type="monotone"
                  dataKey="mar"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  dot={false}
                  name="mar"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No Detection Data</p>
                <p className="text-sm">Start detection to see live chart</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drowsiness Severity Analysis */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          Drowsiness Severity Analysis
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg text-center border border-yellow-200">
            <p className="text-2xl font-bold text-yellow-700">{(stats.mildPercent ?? 0).toFixed(1)}%</p>
            <p className="text-xs text-yellow-600 font-medium">Mild ({stats.mildCount ?? 0})</p>
            <p className="text-xs text-yellow-500 mt-1">Yawning/Head Down</p>
          </div>
          <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg text-center border border-red-200">
            <p className="text-2xl font-bold text-red-700">{(stats.moderatePercent ?? 0).toFixed(1)}%</p>
            <p className="text-xs text-red-600 font-medium">Moderate ({stats.moderateCount ?? 0})</p>
            <p className="text-xs text-red-500 mt-1">Eyes Closed</p>
          </div>
          <div className="p-4 bg-gradient-to-br from-red-100 to-red-200 rounded-lg text-center border border-red-300">
            <p className="text-2xl font-bold text-red-800">{(stats.severePercent ?? 0).toFixed(1)}%</p>
            <p className="text-xs text-red-700 font-medium">Severe ({stats.severeCount ?? 0})</p>
            <p className="text-xs text-red-600 mt-1">Eyes + Head Down</p>
          </div>
          <div className="p-4 bg-gradient-to-br from-red-200 to-red-300 rounded-lg text-center border border-red-400">
            <p className="text-2xl font-bold text-red-900">{(stats.alertPercent ?? 0).toFixed(1)}%</p>
            <p className="text-xs text-red-800 font-medium">Alert ({stats.alertCount ?? 0})</p>
            <p className="text-xs text-red-700 mt-1">Triggered Alerts</p>
          </div>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg text-center border border-blue-200">
          <p className="text-2xl font-bold text-blue-700">{stats.totalDetections}</p>
          <p className="text-xs text-blue-600 font-medium">Total Detections</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg text-center border border-emerald-200">
          <p className="text-2xl font-bold text-emerald-700">{stats.totalDetections - stats.drowsyDetections}</p>
          <p className="text-xs text-emerald-600 font-medium">Alert States</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg text-center border border-red-200">
          <p className="text-2xl font-bold text-red-700">{stats.drowsyDetections}</p>
          <p className="text-xs text-red-600 font-medium">Drowsy States</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg text-center border border-purple-200">
          <p className="text-2xl font-bold text-purple-700">{stats.averageEAR.toFixed(3)}</p>
          <p className="text-xs text-purple-600 font-medium">Average EAR</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg text-center border border-indigo-200">
          <p className="text-2xl font-bold text-indigo-700">{(stats.averageMAR ?? 0).toFixed(3)}</p>
          <p className="text-xs text-indigo-600 font-medium">Average MAR</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg text-center border border-amber-200">
          <p className="text-2xl font-bold text-amber-700">{stats.yawnDetections ?? 0}</p>
          <p className="text-xs text-amber-600 font-medium">Yawns Detected</p>
        </div>
        <div className="p-4 bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg text-center border border-pink-200">
          <p className="text-2xl font-bold text-pink-700">{stats.headPoseAlerts ?? 0}</p>
          <p className="text-xs text-pink-600 font-medium">Head Pose Alerts</p>
        </div>
      </div>
    </motion.div>
  );
}