# Drowsiness Detection Enhancement TODO

## 1. Update Drowsiness Detection Logic in useMediaPipeFaceDetection.ts
- [x] Implement multi-condition alert logic requiring ALL conditions: EAR < threshold, confidence < 85%, head pose deviation > 15°, and persistence for 15-20 frames
- [x] Add confidence filtering: suppress alerts when confidence > 0.9
- [x] Implement rolling average of confidence over last 5 frames
- [x] Adjust head pose thresholds to normal driver range (±10-15°)
- [x] Require conditions to persist for 15-20 frames before triggering

## 2. Add Visual Status Indicator in App.tsx/Dashboard.tsx
- [x] Add status display showing "Focused", "Blinking", "Drowsy" based on current state in Dashboard component
- [x] Update App.tsx to pass necessary data to Dashboard

## 3. Update CSV Logging in csvExport.ts
- [x] Include new metrics: rolling confidence average, head pose stability, final decision logic

## 4. Testing and Verification
- [ ] Test the enhanced logic to ensure alerts only trigger under specified conditions
- [ ] Verify no false positives when eyes are open and confidence > 90%
