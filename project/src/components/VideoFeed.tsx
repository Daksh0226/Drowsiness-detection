import React from 'react';
import { motion } from 'framer-motion';
import { Camera, CameraOff, Loader2, Eye, CheckCircle } from 'lucide-react';

interface VideoFeedProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  isActive: boolean;
  isLoading: boolean;
  error?: string | null;
  isModelLoaded: boolean;
  isDetecting: boolean;
}

export function VideoFeed({ 
  videoRef, 
  isActive, 
  isLoading, 
  error, 
  isModelLoaded, 
  isDetecting 
}: VideoFeedProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl shadow-xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Camera className="w-5 h-5 text-blue-600" />
          Live Camera Feed
        </h2>
        <div className="flex items-center space-x-3">
          <div className={`flex items-center gap-2 text-sm px-3 py-1 rounded-full ${
            isModelLoaded ? 'text-emerald-600 bg-emerald-50' : 'text-gray-600 bg-gray-100'
          }`}>
            {isModelLoaded ? (
              <>
                <CheckCircle className="w-3 h-3" />
                MediaPipe Ready
              </>
            ) : (
              <>
                <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                Loading AI...
              </>
            )}
          </div>
          {isDetecting && (
            <div className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
              <Eye className="w-3 h-3" />
              Detecting
            </div>
          )}
        </div>
      </div>

      <div className="relative aspect-video bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl overflow-hidden border-2 border-gray-200">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-10">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-blue-500" />
              <p className="text-gray-600 font-medium">Initializing camera...</p>
              <p className="text-sm text-gray-500">Please allow camera access</p>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-50 z-10">
            <div className="text-center text-red-600">
              <CameraOff className="w-12 h-12 mx-auto mb-3" />
              <p className="font-medium mb-1">Camera Error</p>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {!isLoading && !error && !isActive && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-center text-gray-500">
              <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">Camera Ready</p>
              <p className="text-sm">Click "Start Detection" to begin monitoring</p>
            </div>
          </div>
        )}

        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }} // Mirror effect
        />

        {isActive && (
          <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
            <div className="px-3 py-1 bg-red-500 text-white text-xs font-medium rounded-full flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              LIVE
            </div>
            {isDetecting && (
              <div className="px-3 py-1 bg-blue-500 text-white text-xs font-medium rounded-full">
                AI ACTIVE
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}