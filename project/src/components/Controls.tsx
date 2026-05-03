import React from 'react';
import { motion } from 'framer-motion';
import { Play, Square, Settings, Download, FileText, Sliders, Zap, Gauge } from 'lucide-react';

interface ControlsProps {
  isActive: boolean;
  isLoading: boolean;
  onStart: () => void;
  onStop: () => void;
  earThreshold: number;
  onEarThresholdChange: (value: number) => void;
  hasData: boolean;
  isModelLoaded: boolean;
  onExportData: () => void;
  onShowReport: () => void;
  onCalibration?: () => void;
}

export function Controls({
  isActive,
  isLoading,
  onStart,
  onStop,
  earThreshold,
  onEarThresholdChange,
  hasData,
  isModelLoaded,
  onExportData,
  onShowReport,
  onCalibration
}: ControlsProps) {
  const getSensitivityLabel = (value: number) => {
    if (value <= 0.18) return 'Very Sensitive';
    if (value <= 0.22) return 'High Sensitivity';
    if (value <= 0.28) return 'Medium Sensitivity';
    if (value <= 0.32) return 'Low Sensitivity';
    return 'Very Low';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-xl p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-600" />
          Detection Controls
        </h2>
        <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2 ${
          isModelLoaded ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
        }`}>
          {isModelLoaded ? (
            <>
              <Zap className="w-3 h-3" />
              MediaPipe Ready
            </>
          ) : (
            <>
              <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
              Loading AI...
            </>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {/* Main Control Button */}
        <motion.button
          whileHover={{ scale: isLoading || !isModelLoaded ? 1 : 1.02 }}
          whileTap={{ scale: isLoading || !isModelLoaded ? 1 : 0.98 }}
          onClick={isActive ? onStop : onStart}
          disabled={isLoading || !isModelLoaded}
          className={`w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-semibold text-lg transition-all duration-200 ${
            isActive
              ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg'
              : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg'
          } disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none`}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Initializing Camera...
            </>
          ) : isActive ? (
            <>
              <Square className="w-5 h-5" />
              Stop Detection
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Start Detection
            </>
          )}
        </motion.button>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onCalibration}
            disabled={isLoading || !isModelLoaded || isActive}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Gauge className="w-4 h-4" />
            Calibrate
          </motion.button>

          <motion.button
            whileHover={{ scale: hasData ? 1.02 : 1 }}
            whileTap={{ scale: hasData ? 0.98 : 1 }}
            onClick={onExportData}
            disabled={!hasData}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Export
          </motion.button>

          <motion.button
            whileHover={{ scale: hasData ? 1.02 : 1 }}
            whileTap={{ scale: hasData ? 0.98 : 1 }}
            onClick={onShowReport}
            disabled={!hasData}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4" />
            Report
          </motion.button>
        </div>

        {/* Sensitivity Control */}
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-5 border">
          <div className="flex items-center gap-2 mb-4">
            <Sliders className="w-4 h-4 text-gray-600" />
            <label className="text-sm font-semibold text-gray-700">
              Drowsiness Sensitivity (EAR Threshold)
            </label>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-500">Current: {earThreshold.toFixed(3)}</span>
              <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                {getSensitivityLabel(earThreshold)}
              </span>
            </div>
            
            <div className="relative">
              <input
                type="range"
                min="0.15"
                max="0.35"
                step="0.01"
                value={earThreshold}
                onChange={(e) => onEarThresholdChange(parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>More Sensitive</span>
                <span>Less Sensitive</span>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 leading-relaxed">
              Fusion model: Alert triggers if any of these occur — EAR &lt; threshold (slider), MAR &gt; 0.60 (yawn), or head pose |roll/pitch/yaw| &gt; 20°. You can tune these defaults in <code>useMediaPipeFaceDetection.ts</code>.
            </p>
          </div>
        </div>

        {/* Status Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-gray-50 rounded-lg text-center border">
            <div className="text-xs text-gray-500 mb-1 font-medium">Status</div>
            <div className={`text-sm font-bold ${
              isActive ? 'text-emerald-600' : 'text-gray-500'
            }`}>
              {isActive ? 'Active' : 'Inactive'}
            </div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg text-center border">
            <div className="text-xs text-gray-500 mb-1 font-medium">Data</div>
            <div className="text-sm font-bold text-gray-700">
              {hasData ? 'Available' : 'None'}
            </div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg text-center border">
            <div className="text-xs text-gray-500 mb-1 font-medium">Model</div>
            <div className="text-sm font-bold text-blue-600">MediaPipe</div>
          </div>
        </div>
      </div>

      <style>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #1d4ed8);
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
          border: 2px solid white;
        }

        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #1d4ed8);
          cursor: pointer;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
        }
      `}</style>
    </motion.div>
  );
}