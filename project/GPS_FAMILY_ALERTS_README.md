# GPS Location Tracking and Family Alert Integration

## Overview

This document describes the GPS location tracking and family alert features added to the Driver Drowsiness Detection system. These features enhance driver safety by automatically capturing location data during drowsiness alerts and sending emergency notifications to family members.

## Features

### 1. GPS Location Tracking

- **Automatic Capture**: GPS coordinates are captured automatically when drowsiness alerts are triggered
- **High Accuracy**: Uses browser's `navigator.geolocation` API with high accuracy settings
- **Real-time Display**: Location data is displayed in the Dashboard with color-coded status indicators
- **CSV Integration**: GPS data is included in session reports and CSV exports
- **Error Handling**: Graceful handling when GPS is unavailable or denied

### 2. Family Alert Integration

- **Email Notifications**: Sends detailed alerts via EmailJS service
- **SMS Notifications**: Placeholder for SMS integration (ready for Twilio or similar services)
- **Location Context**: Includes Google Maps links and precise coordinates
- **Emergency Priority**: Triggers on severe drowsiness with immediate notification
- **Throttle Protection**: Prevents notification spam with cooldown periods

## Technical Implementation

### Files Modified

- `src/types.ts`: Extended DetectionData interface with GPS fields
- `src/utils/gps.ts`: GPS utility class for location capture and formatting
- `src/utils/notifications.ts`: Email and SMS notification logic
- `src/App.tsx`: Integrated GPS capture with alert system
- `src/components/Dashboard.tsx`: Added GPS status display card
- `src/utils/csvExport.ts`: Enhanced CSV export with GPS columns

### GPS Data Structure

```typescript
interface DetectionData {
  // ... existing fields
  latitude?: number;
  longitude?: number;
  gpsTimestamp?: number;
}
```

### Notification Data Structure

```typescript
interface NotificationData {
  location: LocationData;
  drowsinessLevel: string;
  timestamp: string;
  recipientEmail: string;
}
```

## Setup Instructions

### 1. EmailJS Configuration

1. Create an account at [EmailJS](https://www.emailjs.com/)
2. Create an email service (Gmail, Outlook, etc.)
3. Create an email template with these variables:
   - `{{to_email}}` - Recipient email
   - `{{subject}}` - Alert subject
   - `{{message}}` - Alert message
   - `{{location_link}}` - Google Maps link
4. Get your service credentials:
   - Service ID
   - Template ID
   - Public Key
5. Update `src/utils/notifications.ts` with your credentials:

```typescript
const SERVICE_ID = 'your_actual_service_id';
const TEMPLATE_ID = 'your_actual_template_id';
const PUBLIC_KEY = 'your_actual_public_key';
```

### 2. GPS Permissions

- The application will automatically request location permissions when needed
- Users must grant location access for GPS tracking to work
- GPS works offline and doesn't require internet for basic functionality

### 3. SMS Integration (Future Enhancement)

The SMS functionality is currently a placeholder. To add real SMS notifications:

1. Choose an SMS service (Twilio, AWS SNS, etc.)
2. Get API credentials
3. Replace the placeholder in `src/utils/notifications.ts`:

```typescript
export const sendSMSNotification = async (data: NotificationData): Promise<void> => {
  // Integrate with your SMS service here
  // Example with Twilio:
  // const twilio = require('twilio');
  // const client = twilio(accountSid, authToken);
  // await client.messages.create({ body: message, to: phoneNumber, from: twilioNumber });
};
```

## Usage

### Running the Application

1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Open the application in a browser
4. Grant camera and location permissions when prompted
5. Start drowsiness detection

### GPS Functionality

- GPS location is captured automatically when alerts are triggered
- Location appears in the Dashboard GPS status card
- GPS data is included in CSV exports
- Status indicators:
  - 🟢 Green: GPS available and location captured
  - 🟡 Yellow: GPS loading/capturing
  - 🔴 Red: GPS unavailable or error

### Family Alerts

- Email notifications are sent automatically on severe drowsiness
- SMS alerts are logged (placeholder implementation)
- Notifications include:
  - Driver drowsiness level
  - Timestamp of alert
  - Precise GPS coordinates
  - Google Maps link to location

## Configuration Options

### GPS Settings

```typescript
// In src/utils/gps.ts
const GPS_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000, // 10 seconds
  maximumAge: 300000 // 5 minutes
};
```

### Notification Settings

```typescript
// In src/utils/notifications.ts
const DEFAULT_RECIPIENT = 'family@example.com';
// Add phone number for SMS when implementing
```

## Testing

### GPS Testing

1. **Location Permissions**: Verify browser requests and grants location access
2. **Dashboard Display**: Check GPS status card updates correctly
3. **CSV Export**: Confirm GPS columns are included in exported data
4. **Error Handling**: Test behavior when GPS is denied or unavailable
5. **Accuracy**: Verify coordinates are reasonable and accurate

### Notification Testing

1. **Email Setup**: Configure EmailJS credentials and test email delivery
2. **Alert Triggers**: Verify notifications are sent on appropriate drowsiness levels
3. **Content Accuracy**: Check notification content includes correct location and details
4. **Throttle Protection**: Ensure notifications aren't sent too frequently

## Troubleshooting

### GPS Issues

- **"GPS unavailable"**: Check browser location permissions
- **Inaccurate location**: Ensure device GPS is enabled and has clear sky view
- **Timeout errors**: Check internet connection and GPS signal strength

### Notification Issues

- **Email not sending**: Verify EmailJS credentials and service configuration
- **SMS placeholder**: Implement real SMS service for production use
- **Permission denied**: Check notification permissions in browser

## Security Considerations

- GPS data is stored locally and only shared via notifications when alerts occur
- EmailJS credentials should be kept secure and not committed to version control
- Consider implementing user consent for location tracking
- SMS integration should follow local privacy regulations

## Future Enhancements

- Real SMS integration with Twilio or similar service
- Multiple family contact management
- Emergency contact prioritization
- Location history tracking
- Integration with emergency services
- Mobile app companion for family members

## Support

For issues with GPS or notification features:
1. Check browser console for error messages
2. Verify all permissions are granted
3. Ensure EmailJS credentials are correctly configured
4. Test with different browsers and devices

This implementation provides a solid foundation for GPS tracking and family alerts while maintaining the real-time performance of the drowsiness detection system.
