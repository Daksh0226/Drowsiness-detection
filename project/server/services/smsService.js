const twilio = require('twilio');
require('dotenv').config();

// Twilio configuration
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

let twilioClient;

// Initialize Twilio client
if (accountSid && authToken && fromPhoneNumber) {
  twilioClient = twilio(accountSid, authToken);
} else {
  console.warn('⚠️  Twilio credentials not configured. SMS functionality will be disabled.');
}

// Format GPS coordinates for SMS
const formatGPSForSMS = (gpsData) => {
  if (!gpsData || !gpsData.latitude || !gpsData.longitude) {
    return 'GPS location not available';
  }

  const { latitude, longitude, accuracy } = gpsData;
  const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;

  return `Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)} (±${Math.round(accuracy || 0)}m) - ${mapsLink}`;
};

// Create SMS message content
const createSMSMessage = ({ driverId, drowsinessLevel, gpsData }) => {
  const timestamp = new Date().toLocaleString();
  const locationInfo = formatGPSForSMS(gpsData);

  return `🚨 DRIVER ALERT 🚨

Driver: ${driverId}
Status: ${drowsinessLevel.toUpperCase()}
Time: ${timestamp}
${locationInfo}

Please check on the driver immediately!

- Driver Safety System`;
};

// Send SMS notification
const sendSMS = async ({ to, driverId, drowsinessLevel, gpsData }) => {
  if (!twilioClient) {
    throw new Error('Twilio client not configured. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER environment variables.');
  }

  if (!to) {
    throw new Error('Phone number is required for SMS');
  }

  try {
    const message = createSMSMessage({ driverId, drowsinessLevel, gpsData });

    const result = await twilioClient.messages.create({
      body: message,
      from: fromPhoneNumber,
      to: to
    });

    console.log(`📱 SMS sent successfully to ${to}:`, result.sid);
    return result;
  } catch (error) {
    console.error('❌ SMS sending failed:', error.message);
    throw new Error(`SMS sending failed: ${error.message}`);
  }
};

// Test SMS functionality
const testSMS = async (testPhoneNumber) => {
  if (!testPhoneNumber) {
    throw new Error('Test phone number is required');
  }

  return await sendSMS({
    to: testPhoneNumber,
    driverId: 'TEST_DRIVER',
    drowsinessLevel: 'test_alert',
    gpsData: {
      latitude: 40.7128,
      longitude: -74.0060,
      accuracy: 10
    }
  });
};

module.exports = {
  sendSMS,
  testSMS,
  formatGPSForSMS
};
