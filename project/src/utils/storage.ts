import { SessionLog, AppSettings } from '../types';

const SESSIONS_KEY = 'drowsiness-sessions';
const SETTINGS_KEY = 'drowsiness-settings';

export function saveSession(session: SessionLog): void {
  try {
    const sessions = getSessions();
    const existingIndex = sessions.findIndex(s => s.id === session.id);
    
    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.push(session);
    }
    
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error('Failed to save session:', error);
  }
}

export function getSessions(): SessionLog[] {
  try {
    const data = localStorage.getItem(SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load sessions:', error);
    return [];
  }
}

export function deleteSession(sessionId: string): void {
  try {
    const sessions = getSessions().filter(s => s.id !== sessionId);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error('Failed to delete session:', error);
  }
}

export function clearAllSessions(): void {
  try {
    localStorage.removeItem(SESSIONS_KEY);
  } catch (error) {
    console.error('Failed to clear sessions:', error);
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

export function getSettings(): AppSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? JSON.parse(data) : {
      sensitivity: 0.25,
      alertThreshold: 0.2,
      alertSound: true,
      recordSession: true
    };
  } catch (error) {
    console.error('Failed to load settings:', error);
    return {
      sensitivity: 0.25,
      alertThreshold: 0.2,
      alertSound: true,
      recordSession: true
    };
  }
}