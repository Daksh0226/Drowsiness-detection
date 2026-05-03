import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, Eye, Coffee, Shield, MapPin, Loader2 } from 'lucide-react';
import { DetectionData } from '../types';
import GPSUtils, { GPSLocation } from '../utils/gps';

interface AlertModalProps {
  isVisible: boolean;
  onClose: () => void;
  alertCount: number;
  currentDetection?: DetectionData;
  currentGPSLocation?: GPSLocation | null;
  gpsError?: string | null;
  isGPSLoading?: boolean;
}

export function AlertModal({ isVisible, onClose, alertCount, currentDetection, currentGPSLocation, gpsError, isGPSLoading }: AlertModalProps) {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 6000); // 6 seconds auto-close
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!currentDetection) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 50 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <motion.div
                animate={{ 
                  rotate: [0, -10, 10, -10, 0],
                  scale: [1, 1.1, 1, 1.1, 1]
                }}
                transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1 }}
                className="mx-auto w-20 h-20 bg-gradient-to-br from-red-100 to-red-200 rounded-full flex items-center justify-center mb-4 border-4 border-red-300"
              >
                <AlertTriangle className="w-10 h-10 text-red-600" />
              </motion.div>

              <h2 className="text-2xl font-bold text-red-600 mb-2">
                ⚠️ DROWSINESS ALERT!
              </h2>

              <p className="text-gray-600 mb-4 leading-relaxed">
                Your eyes show signs of drowsiness. Please take immediate action for your safety.
              </p>

              {/* Detection Details */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-4 mb-4 border">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-500" />
                    <div>
                      <div className="text-gray-500 text-xs">Left EAR</div>
                      <div className="font-bold text-gray-800">{currentDetection.leftEAR.toFixed(3)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-green-500" />
                    <div>
                      <div className="text-gray-500 text-xs">Right EAR</div>
                      <div className="font-bold text-gray-800">{currentDetection.rightEAR.toFixed(3)}</div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">Drowsiness Level</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded ${
                      currentDetection.drowsinessLevel === 'severe_drowsiness' ? 'bg-red-100 text-red-700' :
                      currentDetection.drowsinessLevel === 'drowsy' ? 'bg-orange-100 text-orange-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {currentDetection.drowsinessLevel.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* GPS Location Status */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-4 mb-4 border border-blue-200">
                <div className="flex items-center gap-2 mb-3">
                  {isGPSLoading ? (
                    <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  ) : (
                    <MapPin className="w-5 h-5 text-blue-600" />
                  )}
                  <p className="text-sm text-blue-800 font-bold">
                    LOCATION STATUS:
                  </p>
                </div>

                {isGPSLoading && (
                  <div className="text-sm text-blue-700">
                    📍 Capturing GPS location for emergency response...
                  </div>
                )}

                {currentGPSLocation && !isGPSLoading && (
                  <div className="text-sm text-blue-700">
                    <div className="font-semibold">📍 Location Captured:</div>
                    <div className="mt-1 font-mono text-xs">
                      {GPSUtils.formatCoordinates(currentGPSLocation.latitude, currentGPSLocation.longitude)}
                    </div>
                    {currentGPSLocation.accuracy && (
                      <div className="text-xs text-blue-600 mt-1">
                        Accuracy: ±{Math.round(currentGPSLocation.accuracy)}m
                      </div>
                    )}
                    <div className="text-xs text-blue-600 mt-1">
                      Emergency notifications sent to family contacts
                    </div>
                  </div>
                )}

                {gpsError && !isGPSLoading && (
                  <div className="text-sm text-red-700">
                    <div className="font-semibold">⚠️ GPS Error:</div>
                    <div className="mt-1">{gpsError}</div>
                    <div className="text-xs text-red-600 mt-1">
                      Emergency notifications may not include location data
                    </div>
                  </div>
                )}

                {!currentGPSLocation && !gpsError && !isGPSLoading && (
                  <div className="text-sm text-gray-700">
                    📍 GPS location will be captured for emergency alerts
                  </div>
                )}
              </div>

              {/* Safety Actions */}
              <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-xl p-4 mb-6 border border-red-200">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-5 h-5 text-red-600" />
                  <p className="text-sm text-red-800 font-bold">
                    IMMEDIATE SAFETY ACTIONS:
                  </p>
                </div>
                <ul className="text-sm text-red-700 space-y-1 text-left">
                  <li>• 🚗 Pull over safely and take a break</li>
                  <li>• 🌬️ Get some fresh air and light exercise</li>
                  <li>• ☕ Stay hydrated with water or coffee</li>
                  <li>• 👥 Consider switching drivers if possible</li>
                  <li>• 😴 Take a 15-20 minute power nap</li>
                </ul>
              </div>

              {/* Alert Info */}
              <div className="text-xs text-gray-500 mb-4 bg-gray-100 rounded-full px-3 py-1 inline-flex items-center gap-2">
                <Coffee className="w-3 h-3" />
                Alert #{alertCount} • {new Date().toLocaleTimeString()}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg"
              >
                I'm Alert Now - Dismiss
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}