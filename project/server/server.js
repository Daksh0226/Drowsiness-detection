const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Alert-specific rate limiting (stricter)
const alertLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // limit each IP to 10 alert requests per windowMs
  message: 'Too many alert requests, please wait before sending another alert.'
});
app.use('/api/alerts/send', alertLimiter);

// Import services
const { sendSMS } = require('./services/smsService');
const { sendEmail } = require('./services/emailService');

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Send alert endpoint
app.post('/api/alerts/send', async (req, res) => {
  try {
    const { driverId, drowsinessLevel, gpsData, contacts } = req.body;

    // Validate required fields
    if (!driverId || !drowsinessLevel) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: driverId, drowsinessLevel'
      });
    }

    if (!contacts || (!contacts.phone && !contacts.email)) {
      return res.status(400).json({
        success: false,
        error: 'At least one contact method required (phone or email)'
      });
    }

    logger.info('Alert request received', {
      driverId,
      drowsinessLevel,
      hasGPS: !!gpsData,
      contacts: {
        hasPhone: !!contacts.phone,
        hasEmail: !!contacts.email
      }
    });

    const results = {
      sms: null,
      email: null
    };

    // Send SMS if phone number provided
    if (contacts.phone) {
      try {
        const smsResult = await sendSMS({
          to: contacts.phone,
          driverId,
          drowsinessLevel,
          gpsData
        });
        results.sms = { success: true, messageId: smsResult.sid };
        logger.info('SMS sent successfully', { driverId, messageId: smsResult.sid });
      } catch (smsError) {
        logger.error('SMS sending failed', { driverId, error: smsError.message });
        results.sms = { success: false, error: smsError.message };
      }
    }

    // Send email if email address provided
    if (contacts.email) {
      try {
        const emailResult = await sendEmail({
          to: contacts.email,
          driverId,
          drowsinessLevel,
          gpsData
        });
        results.email = { success: true, messageId: emailResult.messageId };
        logger.info('Email sent successfully', { driverId, messageId: emailResult.messageId });
      } catch (emailError) {
        logger.error('Email sending failed', { driverId, error: emailError.message });
        results.email = { success: false, error: emailError.message };
      }
    }

    // Check if at least one notification was successful
    const hasSuccess = (results.sms?.success || results.email?.success);

    if (hasSuccess) {
      res.json({
        success: true,
        message: 'Alert notifications sent successfully',
        results
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'All notification methods failed',
        results
      });
    }

  } catch (error) {
    logger.error('Alert endpoint error', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Settings endpoints
app.get('/api/settings/:driverId', (req, res) => {
  // In a real app, this would fetch from database
  // For now, return default settings
  res.json({
    driverId: req.params.driverId,
    contacts: {
      phone: null,
      email: null
    },
    preferences: {
      enableSMS: true,
      enableEmail: true,
      emergencyContacts: []
    }
  });
});

app.post('/api/settings/:driverId', (req, res) => {
  try {
    const { contacts, preferences } = req.body;

    // In a real app, save to database
    logger.info('Settings updated', { driverId: req.params.driverId, contacts, preferences });

    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings: {
        driverId: req.params.driverId,
        contacts,
        preferences
      }
    });
  } catch (error) {
    logger.error('Settings update error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to update settings'
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error', { error: error.message, stack: error.stack });
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

module.exports = app;
