import emailjs from '@emailjs/browser';

// EmailJS configuration - You'll need to set up your own service
const SERVICE_ID = 'your_service_id'; // Replace with your EmailJS service ID
const TEMPLATE_ID = 'your_template_id'; // Replace with your EmailJS template ID
const PUBLIC_KEY = 'your_public_key'; // Replace with your EmailJS public key

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface NotificationData {
  location: LocationData;
  drowsinessLevel: string;
  timestamp: string;
  recipientEmail: string;
}

// Get current GPS location
export const getCurrentLocation = (): Promise<LocationData> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
};

// Send email notification
export const sendEmailNotification = async (data: NotificationData): Promise<void> => {
  try {
    const templateParams = {
      to_email: data.recipientEmail,
      subject: '🚨 Drowsiness Alert - Driver Needs Attention',
      message: `
        ALERT: Severe Drowsiness Detected!

        Driver Status: ${data.drowsinessLevel}
        Time: ${data.timestamp}
        Location: ${data.location.latitude.toFixed(6)}, ${data.location.longitude.toFixed(6)}
        Accuracy: ±${Math.round(data.location.accuracy)} meters

        Please check on the driver immediately.
        This is an automated alert from the Drowsiness Detection System.
      `,
      location_link: `https://www.google.com/maps?q=${data.location.latitude},${data.location.longitude}`
    };

    await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);
    console.log('📧 Email notification sent successfully');
  } catch (error) {
    console.error('❌ Failed to send email notification:', error);
    throw error;
  }
};

// Send SMS notification (updated to call backend API)
export const sendSMSNotification = async (data: NotificationData): Promise<void> => {
  try {
    const response = await fetch('/api/alerts/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        driverId: 'driver_001', // Replace with actual driver ID or user context
        drowsinessLevel: data.drowsinessLevel,
        gpsData: data.location,
        contacts: {
          phone: '+1234567890' // Replace with configured family phone number
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to send SMS notification');
    }

    console.log('📱 SMS notification sent via backend API');
  } catch (error) {
    console.error('❌ SMS notification failed:', error);
    alert('Failed to send SMS alert. Please check your network or settings.');
  }
};

// Main notification function
export const sendEmergencyNotification = async (
  drowsinessLevel: string,
  recipientEmail: string = 'family@example.com'
): Promise<void> => {
  try {
    console.log('🚨 Sending emergency notification for:', drowsinessLevel);

    // Get location
    const location = await getCurrentLocation();
    console.log('📍 Location obtained:', location);

    // Prepare notification data
    const notificationData: NotificationData = {
      location,
      drowsinessLevel,
      timestamp: new Date().toLocaleString(),
      recipientEmail
    };

    // Send email
    await sendEmailNotification(notificationData);

    // Send SMS (placeholder)
    await sendSMSNotification(notificationData);

    console.log('✅ Emergency notifications sent successfully');
  } catch (error) {
    console.error('❌ Emergency notification failed:', error);
    // Fallback: show alert if notifications fail
    alert(`EMERGENCY ALERT: ${drowsinessLevel} detected! Please check location manually.`);
  }
};

// Initialize EmailJS (call this once in your app)
export const initEmailJS = () => {
  // Note: You'll need to set up EmailJS account and get your service credentials
  // Visit https://www.emailjs.com/ to create an account and get your keys
  console.log('📧 EmailJS initialized. Make sure to configure SERVICE_ID, TEMPLATE_ID, and PUBLIC_KEY');
};
