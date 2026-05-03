import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gauge, AlertCircle, CheckCircle, X } from 'lucide-react';
import { CalibrationState } from '../utils/calibration';

interface CalibrationModalProps {
  isOpen: boolean;
  calibrationState: CalibrationState;
  onCancel: () => void;
}

export function CalibrationModal({
  isOpen,
  calibrationState,
  onCancel
}: CalibrationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm mx-4"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <Gauge className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Calibration</h2>
              </div>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {calibrationState.isCalibrating ? (
              <div className="space-y-6">
                <div className="text-center">
                  <p className="text-gray-700 font-medium mb-2">
                    🔍 Keep your eyes <span className="font-bold">open</span> and look at the camera
                  </p>
                  <p className="text-sm text-gray-500">
                    We're learning your baseline eye aspect ratio...
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">
                      Progress
                    </span>
                    <span className="text-sm font-bold text-blue-600">
                      {Math.round(calibrationState.calibrationProgress)}%
                    </span>
                  </div>

                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${calibrationState.calibrationProgress}%` }}
                      className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                    />
                  </div>

                  <p className="text-xs text-center text-gray-500">
                    {calibrationState.calibrationFrames.length || 0} / 60 frames
                  </p>
                </div>

                {calibrationState.calibrationFrames.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-700">
                      <span className="font-bold">Current EAR:</span>{' '}
                      {calibrationState.calibrationFrames[
                        calibrationState.calibrationFrames.length - 1
                      ]?.toFixed(3)}
                    </p>
                  </div>
                )}

                <button
                  onClick={onCancel}
                  className="w-full px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                >
                  Cancel Calibration
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-lg p-4">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-900">
                      Calibration Complete!
                    </p>
                    <p className="text-sm text-green-700 mt-1">
                      Baseline EAR: <span className="font-bold">
                        {calibrationState.baselineEAR?.toFixed(3)}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  onClick={onCancel}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Continue
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
