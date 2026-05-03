const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');
require('dotenv').config();

// Email service configuration
const emailService = process.env.EMAIL_SERVICE || 'sendgrid'; // 'sendgrid' or 'nodemailer'
const fromEmail = process.env.FROM_EMAIL || 'alerts@driversafety.com';

// Initialize SendGrid
if (emailService === 'sendgrid' && process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Initialize Nodemailer
let nodemailerTransporter;
if (emailService === 'nodemailer') {
  nodemailerTransporter = nodemailer.createTransporter({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// Format GPS coordinates for email
const formatGPSForEmail = (gpsData) => {
  if (!gpsData || !gpsData.latitude || !gpsData.longitude) {
    return '<p><strong>GPS Location:</strong> Not available</p>';
  }

  const { latitude, longitude, accuracy } = gpsData;
  const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;

  return `
    <p><strong>GPS Location:</strong></p>
    <ul>
      <li><strong>Coordinates:</strong> ${latitude.toFixed(6)}, ${longitude.toFixed(6)}</li>
      <li><strong>Accuracy:</strong> ±${Math.round(accuracy || 0)} meters</li>
      <li><strong>Maps Link:</strong> <a href="${mapsLink}" target="_blank">${mapsLink}</a></li>
    </ul>
  `;
};

// Create HTML email content
const createEmailHTML = ({ driverId, drowsinessLevel, gpsData }) => {
  const timestamp = new Date().toLocaleString();
  const locationInfo = formatGPSForEmail(gpsData);

  const severityColors = {
    mild: '#f59e0b',
    moderate: '#ef4444',
    severe: '#dc2626'
  };

  const color = severityColors[drowsinessLevel.toLowerCase()] || '#6b7280';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Driver Alert - ${drowsinessLevel.toUpperCase()}</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .alert-header { background-color: ${color}; color: white; padding: 20px; text-align: center; }
        .alert-content { padding: 20px; background-color: #f9f9f9; }
        .alert-details { background-color: white; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .emergency-notice { background-color: #fee2e2; border: 1px solid #fecaca; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="alert-header">
        <h1>🚨 DRIVER ALERT 🚨</h1>
        <h2>${drowsinessLevel.toUpperCase()} DROWSINESS DETECTED</h2>
      </div>

      <div class="alert-content">
        <div class="emergency-notice">
          <strong>EMERGENCY ACTION REQUIRED:</strong> Please check on the driver immediately!
        </div>

        <div class="alert-details">
          <h3>Alert Details:</h3>
          <ul>
            <li><strong>Driver ID:</strong> ${driverId}</li>
            <li><strong>Drowsiness Level:</strong> ${drowsinessLevel.toUpperCase()}</li>
            <li><strong>Alert Time:</strong> ${timestamp}</li>
          </ul>
        </div>

        ${locationInfo}

        <div class="alert-details">
          <h3>Recommended Actions:</h3>
          <ul>
            <li>Contact the driver immediately</li>
            <li>Verify their safety and location</li>
            <li>If needed, contact emergency services</li>
            <li>Consider finding a safe place to rest</li>
          </ul>
        </div>
      </div>

      <div class="footer">
        <p>This is an automated alert from the Driver Safety System</p>
        <p>Please do not reply to this email</p>
      </div>
    </body>
    </html>
  `;
};

// Create plain text email content
const createEmailText = ({ driverId, drowsinessLevel, gpsData }) => {
  const timestamp = new Date().toLocaleString();

  let locationText = 'GPS Location: Not available';
  if (gpsData && gpsData.latitude && gpsData.longitude) {
    const mapsLink = `https://maps.google.com/?q=${gpsData.latitude},${gpsData.longitude}`;
    locationText = `GPS Location: ${gpsData.latitude.toFixed(6)}, ${gpsData.longitude.toFixed(6)} (±${Math.round(gpsData.accuracy || 0)}m) - ${mapsLink}`;
  }

  return `
🚨 DRIVER ALERT 🚨

EMERGENCY: ${drowsinessLevel.toUpperCase()} DROWSINESS DETECTED

Driver ID: ${driverId}
Alert Time: ${timestamp}
${locationText}

Please check on the driver immediately!

Recommended Actions:
- Contact the driver immediately
- Verify their safety and location
- If needed, contact emergency services
- Consider finding a safe place to rest

This is an automated alert from the Driver Safety System
  `.trim();
};

// Send email notification
const sendEmail = async ({ to, driverId, drowsinessLevel, gpsData }) => {
  if (!to) {
    throw new Error('Email address is required');
  }

  const subject = `🚨 Driver Alert: ${drowsinessLevel.toUpperCase()} Drowsiness Detected`;
  const html = createEmailHTML({ driverId, drowsinessLevel, gpsData });
  const text = createEmailText({ driverId, drowsinessLevel, gpsData });

  try {
    let result;

    if (emailService === 'sendgrid') {
      if (!process.env.SENDGRID_API_KEY) {
        throw new Error('SendGrid API key not configured. Please set SENDGRID_API_KEY environment variable.');
      }

      const msg = {
        to,
        from: fromEmail,
        subject,
        text,
        html
      };

      result = await sgMail.send(msg);
      console.log(`📧 SendGrid email sent successfully to ${to}:`, result[0]?.headers?.['x-message-id']);
    } else if (emailService === 'nodemailer') {
      if (!nodemailerTransporter) {
        throw new Error('Nodemailer not configured. Please set SMTP credentials.');
      }

      const mailOptions = {
        from: fromEmail,
        to,
        subject,
        text,
        html
      };

      result = await nodemailerTransporter.sendMail(mailOptions);
      console.log(`📧 Nodemailer email sent successfully to ${to}:`, result.messageId);
    } else {
      throw new Error(`Unsupported email service: ${emailService}`);
    }

    return result;
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    throw new Error(`Email sending failed: ${error.message}`);
  }
};

// Test email functionality
const testEmail = async (testEmailAddress) => {
  if (!testEmailAddress) {
    throw new Error('Test email address is required');
  }

  return await sendEmail({
    to: testEmailAddress,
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
  sendEmail,
  testEmail,
  createEmailHTML,
  createEmailText
};
