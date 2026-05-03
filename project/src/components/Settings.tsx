import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Phone, Mail, Save, TestTube, AlertCircle, CheckCircle } from 'lucide-react';

interface ContactSettings {
  phone: string;
  email: string;
}

interface NotificationPreferences {
  enableSMS: boolean;
  enableEmail: boolean;
  emergencyContacts: string[];
}

interface SettingsData {
  driverId: string;
  contacts: ContactSettings;
  preferences: NotificationPreferences;
}

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState<SettingsData>({
    driverId: 'driver_001',
    contacts: {
      phone: '',
      email: ''
    },
    preferences: {
      enableSMS: true,
      enableEmail: true,
      emergencyContacts: []
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResults, setTestResults] = useState<{
    sms?: boolean;
    email?: boolean;
    error?: string;
  }>({});

  // Load settings from backend
  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/settings/${settings.driverId}`);
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/settings/${settings.driverId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contacts: settings.contacts,
          preferences: settings.preferences
        })
      });

      if (response.ok) {
        alert('Settings saved successfully!');
        onClose();
      } else {
        const error = await response.json();
        alert(`Failed to save settings: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const testSMS = async () => {
    if (!settings.contacts.phone) {
      alert('Please enter a phone number first');
      return;
    }

    try {
      const response = await fetch('/api/alerts/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          driverId: settings.driverId,
          drowsinessLevel: 'test_sms',
          gpsData: null,
          contacts: {
            phone: settings.contacts.phone
          }
        })
      });

      if (response.ok) {
        setTestResults({ ...testResults, sms: true });
      } else {
        const error = await response.json();
        setTestResults({ ...testResults, sms: false, error: error.error });
      }
    } catch (error) {
      setTestResults({ ...testResults, sms: false, error: error instanceof Error ? error.message : 'Unknown error' });
    }
  };

  const testEmail = async () => {
    if (!settings.contacts.email) {
      alert('Please enter an email address first');
      return;
    }

    try {
      const response = await fetch('/api/alerts/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          driverId: settings.driverId,
          drowsinessLevel: 'test_email',
          gpsData: null,
          contacts: {
            email: settings.contacts.email
          }
        })
      });

      if (response.ok) {
        setTestResults({ ...testResults, email: true });
      } else {
        const error = await response.json();
        setTestResults({ ...testResults, email: false, error: error.error });
      }
    } catch (error) {
      setTestResults({ ...testResults, email: false, error: error instanceof Error ? error.message : 'Unknown error' });
    }
  };

  const updateContact = (field: keyof ContactSettings, value: string) => {
    setSettings(prev => ({
      ...prev,
      contacts: {
        ...prev.contacts,
        [field]: value
      }
    }));
  };

  const updatePreference = (field: keyof NotificationPreferences, value: boolean | string[]) => {
    setSettings(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [field]: value
      }
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <SettingsIcon className="w-8 h-8" />
              <h2 className="text-2xl font-bold">Family Alert Settings</h2>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading settings...</p>
            </div>
          ) : (
            <>
              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">Emergency Contacts</h3>

                {/* Phone Number */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Phone Number (for SMS alerts)
                  </label>
                  <div className="flex space-x-2">
                    <div className="flex-1 relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="tel"
                        value={settings.contacts.phone}
                        onChange={(e) => updateContact('phone', e.target.value)}
                        placeholder="+1234567890"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      onClick={testSMS}
                      disabled={!settings.contacts.phone}
                      className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      <TestTube className="w-4 h-4" />
                      <span>Test</span>
                    </button>
                  </div>
                  {testResults.sms !== undefined && (
                    <div className={`flex items-center space-x-2 text-sm ${testResults.sms ? 'text-green-600' : 'text-red-600'}`}>
                      {testResults.sms ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      <span>{testResults.sms ? 'SMS test successful!' : 'SMS test failed'}</span>
                    </div>
                  )}
                </div>

                {/* Email Address */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Email Address (for email alerts)
                  </label>
                  <div className="flex space-x-2">
                    <div className="flex-1 relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="email"
                        value={settings.contacts.email}
                        onChange={(e) => updateContact('email', e.target.value)}
                        placeholder="family@example.com"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      onClick={testEmail}
                      disabled={!settings.contacts.email}
                      className="px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      <TestTube className="w-4 h-4" />
                      <span>Test</span>
                    </button>
                  </div>
                  {testResults.email !== undefined && (
                    <div className={`flex items-center space-x-2 text-sm ${testResults.email ? 'text-green-600' : 'text-red-600'}`}>
                      {testResults.email ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      <span>{testResults.email ? 'Email test successful!' : 'Email test failed'}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Notification Preferences */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">Notification Preferences</h3>

                <div className="space-y-3">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.preferences.enableSMS}
                      onChange={(e) => updatePreference('enableSMS', e.target.checked)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-gray-700">Enable SMS alerts</span>
                  </label>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.preferences.enableEmail}
                      onChange={(e) => updatePreference('enableEmail', e.target.checked)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-gray-700">Enable email alerts</span>
                  </label>
                </div>
              </div>

              {/* Error Display */}
              {testResults.error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <span className="text-red-800 font-medium">Test Error:</span>
                  </div>
                  <p className="text-red-700 mt-1">{testResults.error}</p>
                </div>
              )}

              {/* Info Section */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">ℹ️ Important Notes</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• SMS alerts require Twilio account setup on the backend</li>
                  <li>• Email alerts require SendGrid or SMTP configuration</li>
                  <li>• Test your settings to ensure notifications work properly</li>
                  <li>• GPS location will be included automatically in alerts</li>
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={saveSettings}
            disabled={isSaving}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
