import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Clock, AlertTriangle, Activity } from 'lucide-react';
import { DetectionData } from '../types';

interface SessionData {
  id: string;
  startTime: number;
  endTime?: number;
  alertCount: number;
}

interface ReportModalProps {
  isVisible: boolean;
  onClose: () => void;
  session: SessionData | null;
  detections: DetectionData[];
}

export function ReportModal({ isVisible, onClose, session, detections }: ReportModalProps) {
  if (!session) return null;

  const sessionDuration = session.endTime 
    ? (session.endTime - session.startTime) / 1000 / 60
    : (Date.now() - session.startTime) / 1000 / 60;

  const drowsyDetections = detections.filter(d => d.isDrowsy);
  const drowsinessRate = detections.length > 0 ? (drowsyDetections.length / detections.length) * 100 : 0;

  const averageEAR = detections.length > 0 
    ? detections.reduce((sum, d) => sum + d.averageEAR, 0) / detections.length 
    : 0;

  const severityBreakdown = {
    mild: detections.filter(d => d.drowsinessLevel === 'mild').length,
    moderate: detections.filter(d => d.drowsinessLevel === 'moderate').length,
    severe: detections.filter(d => d.drowsinessLevel === 'severe').length,
    alert: detections.filter(d => d.drowsinessLevel === 'alert').length
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Session Report</h2>
                    <p className="text-sm text-gray-500">
                      {new Date(session.startTime).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Session Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Duration</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">
                    {sessionDuration.toFixed(1)}m
                  </p>
                </div>

                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-medium text-emerald-800">Detections</span>
                  </div>
                  <p className="text-2xl font-bold text-emerald-600">
                    {detections.length}
                  </p>
                </div>

                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span className="text-sm font-medium text-amber-800">Alerts</span>
                  </div>
                  <p className="text-2xl font-bold text-amber-600">
                    {session.alertCount}
                  </p>
                </div>

                <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-red-800">Drowsy Rate</span>
                  </div>
                  <p className="text-2xl font-bold text-red-600">
                    {drowsinessRate.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Severity Breakdown */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Drowsiness Severity Analysis</h3>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                    <div className="text-2xl font-bold text-emerald-600">{severityBreakdown.alert}</div>
                    <div className="text-sm text-emerald-700 font-medium">Alert</div>
                    <div className="text-xs text-emerald-600 mt-1">
                      {detections.length > 0 ? ((severityBreakdown.alert / detections.length) * 100).toFixed(1) : 0}%
                    </div>
                  </div>

                  <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="text-2xl font-bold text-yellow-600">{severityBreakdown.mild}</div>
                    <div className="text-sm text-yellow-700 font-medium">Mild Drowsy</div>
                    <div className="text-xs text-yellow-600 mt-1">
                      {detections.length > 0 ? ((severityBreakdown.mild / detections.length) * 100).toFixed(1) : 0}%
                    </div>
                  </div>

                  <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="text-2xl font-bold text-orange-600">{severityBreakdown.moderate}</div>
                    <div className="text-sm text-orange-700 font-medium">Moderate Drowsy</div>
                    <div className="text-xs text-orange-600 mt-1">
                      {detections.length > 0 ? ((severityBreakdown.moderate / detections.length) * 100).toFixed(1) : 0}%
                    </div>
                  </div>

                  <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                    <div className="text-2xl font-bold text-red-600">{severityBreakdown.severe}</div>
                    <div className="text-sm text-red-700 font-medium">Severe Drowsy</div>
                    <div className="text-xs text-red-600 mt-1">
                      {detections.length > 0 ? ((severityBreakdown.severe / detections.length) * 100).toFixed(1) : 0}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Statistics */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Detailed Statistics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-4 border">
                    <div className="text-sm text-gray-600 mb-1">Average EAR</div>
                    <div className="text-xl font-bold text-blue-600">{averageEAR.toFixed(3)}</div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border">
                    <div className="text-sm text-gray-600 mb-1">Total Drowsy Time</div>
                    <div className="text-xl font-bold text-orange-600">
                      {((drowsyDetections.length / detections.length) * sessionDuration).toFixed(1)}m
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border">
                    <div className="text-sm text-gray-600 mb-1">Detection Rate</div>
                    <div className="text-xl font-bold text-purple-600">
                      {sessionDuration > 0 ? (detections.length / sessionDuration).toFixed(1) : 0}/min
                    </div>
                  </div>
                </div>
              </div>

              {/* Safety Assessment */}
              <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
                <h3 className="text-lg font-semibold text-blue-800 mb-4">Safety Assessment</h3>
                
                {drowsinessRate > 30 ? (
                  <div className="bg-red-100 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <span className="font-semibold text-red-800">HIGH RISK DETECTED</span>
                    </div>
                    <p className="text-red-700 text-sm">
                      Your drowsiness rate of {drowsinessRate.toFixed(1)}% indicates significant fatigue. 
                      Immediate rest is strongly recommended before continuing to drive.
                    </p>
                  </div>
                ) : drowsinessRate > 15 ? (
                  <div className="bg-amber-100 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <span className="font-semibold text-amber-800">MODERATE RISK</span>
                    </div>
                    <p className="text-amber-700 text-sm">
                      Your drowsiness rate of {drowsinessRate.toFixed(1)}% suggests mild fatigue. 
                      Consider taking a break and getting some rest.
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-100 border border-emerald-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="w-5 h-5 text-emerald-600" />
                      <span className="font-semibold text-emerald-800">LOW RISK</span>
                    </div>
                    <p className="text-emerald-700 text-sm">
                      Your drowsiness rate of {drowsinessRate.toFixed(1)}% indicates good alertness levels. 
                      Continue to monitor your condition during extended driving.
                    </p>
                  </div>
                )}
              </div>

              {/* Recommendations */}
              <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                <h3 className="text-lg font-semibold text-purple-800 mb-4">Recommendations</h3>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-200 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-purple-700 text-sm font-bold">1</span>
                    </div>
                    <p className="text-purple-700 text-sm">
                      Take regular breaks every 2 hours during long drives
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-200 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-purple-700 text-sm font-bold">2</span>
                    </div>
                    <p className="text-purple-700 text-sm">
                      Ensure adequate sleep (7-9 hours) before driving
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-200 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-purple-700 text-sm font-bold">3</span>
                    </div>
                    <p className="text-purple-700 text-sm">
                      Stay hydrated and avoid heavy meals before driving
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-200 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-purple-700 text-sm font-bold">4</span>
                    </div>
                    <p className="text-purple-700 text-sm">
                      Consider using this system regularly for ongoing monitoring
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6 rounded-b-2xl">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-500">
                  Report generated on {new Date().toLocaleString()}
                </div>
                <button
                  onClick={onClose}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-2 px-6 rounded-xl transition-all duration-200"
                >
                  Close Report
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}