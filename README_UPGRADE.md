# Driver Drowsiness Detection and Alert System — Upgrade Notes

## New Features

### 1. Time-Based Progressive Drowsiness Detection
- **Eyes Closed Detection**: EAR < 0.22 threshold with progressive timing:
  - 1.5s → Warning 1 (Eyes Closed)
  - 3s → Warning 2
  - 4.5s → Warning 3
  - >5s → Full Drowsy Alert (audio + popup)
- **Head Down Detection**: Pitch > 20° for at least 2 seconds
- **Yawning Detection**: MAR > 0.6 for at least 1 second

### 2. Realistic Fusion Logic
- **Normal**: No conditions active
- **Mild Warning (Yawning)**: MAR > 0.6 for >1s
- **Mild Warning (Head Down)**: Pitch > 20° for >2s, eyes open
- **Warning 1/2/3**: Progressive eye-closure warnings
- **Drowsy Alert**: Eyes closed >5s
- **Severe Drowsiness**: Eyes closed >5s + head down >2s

### 3. Enhanced Data Logging (CSV)
- CSV includes: MAR, yawnDetected, headRoll, headPitch, headYaw, headAlert, drowsinessLevel, triggersCount

### 4. UI Updates
- Dashboard: Color-coded states (yellow/orange for warnings, red for drowsy, dark red for severe)
- Real-time state display with appropriate visual feedback
- Progressive warning system with no false positives

## Where To Find Things

- Core hook: project/src/hooks/useMediaPipeFaceDetection.ts
  - Computes EAR, MAR, and head pose each frame.
  - Contains thresholds and fusion logic.
- Utilities:
  - project/src/utils/mouthAspectRatio.ts (MAR calculation)
  - project/src/utils/headPose.ts (head pose estimation; currently mirrored heuristics also in the hook for performance)
  - project/src/utils/csvExport.ts (updated columns)
- Types: project/src/types.ts (extended DetectionData, SessionStats, SessionData, PoseThresholds)
- UI Components:
  - project/src/components/Dashboard.tsx (new cards and MAR line in chart)
  - project/src/components/Controls.tsx (fusion model notes)

## Tunable Thresholds (defaults)

- EAR threshold: 0.22 (eyes closed detection)
- MAR threshold: 0.60 (yawning detection)
- Head pose thresholds (deg): pitch: 20° (head down detection)
- Time thresholds:
  - Eyes closed: 1.5s (Warning 1), 3s (Warning 2), 4.5s (Warning 3), 5s (Drowsy Alert)
  - Head down: 2s minimum duration
  - Yawning: 1s minimum duration

To change defaults, open project/src/hooks/useMediaPipeFaceDetection.ts and edit:
- EAR_THRESHOLD = 0.22
- MAR_THRESHOLD = 0.6
- PITCH_THRESHOLD_MILD = 20
- Time constants in the processLandmarks function

## Data Model Additions

DetectionData now includes:
- mar: number
- yawnDetected: boolean
- headRoll, headPitch, headYaw: number (deg)
- headAlert: boolean
- triggersCount: number

SessionStats now includes:
- averageMAR, yawnDetections, headPoseAlerts

## Alert Behavior

- Alert triggers when the fusion model detects any trigger.
- If 2+ triggers fire at the same time, the alert sound becomes more intense (louder/longer).
- A 3-second cooldown avoids spamming.

## Running The Project

1. npm install
2. npm run dev

Open the provided local URL in your browser and allow camera permissions.

## Notes & Limitations

- Head pose is a lightweight 2D heuristic; not a full PnP 3D head pose. It’s optimized for real-time responsiveness.
- You can swap the inline calculations in the hook to use the utility functions if you prefer separation; both implementations are equivalent.
- Ensure good lighting and a clear frontal face view for optimal landmark detection.

## Changelog Summary

- Added MAR and head pose computations inside useMediaPipeFaceDetection
- Added fusion decision logic and intensity-based audio alerts in App.tsx
- Extended CSV columns in utils/csvExport.ts
- Extended types and dashboard/controls UI
