import {
  Patient,
  Consultation,
  QueueEvent,
  RescheduleRequest,
  QueueConfiguration,
} from './types/queue';
import { generateId } from '../backend/utils/idGenerator';

const STORAGE_KEYS = {
  PATIENTS: 'waitwise_patients_v1',
  CONSULTATIONS: 'waitwise_consultations_v1',
  EVENTS: 'waitwise_events_v1',
  REQUESTS: 'waitwise_requests_v1',
  CONFIG: 'waitwise_config_v1',
  CHANGE_REASON: 'waitwise_change_reason_v1',
};

export const DEFAULT_CONFIG: QueueConfiguration = {
  dailyCapacity: 100,
  gracePeriodMinutes: 5,
  queueStatus: 'ACTIVE',
  lastUpdatedReason: 'Queue system initialized.',
  pausedAt: null,
};

// Dispatch local event so same-window listeners update immediately
export function notifyStateChange(eventType: string = 'STATE_UPDATE') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('waitwise_sync', {
        detail: { type: eventType, timestamp: Date.now() },
      })
    );
  }
}

export const storageService = {
  // --- Patients ---
  loadPatients(): Patient[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PATIENTS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error loading patients from localStorage', e);
      return [];
    }
  },

  savePatients(patients: Patient[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
      notifyStateChange('PATIENTS_UPDATED');
    } catch (e) {
      console.error('Error saving patients to localStorage', e);
    }
  },

  // --- Consultations ---
  loadConsultations(): Consultation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONSULTATIONS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error loading consultations from localStorage', e);
      return [];
    }
  },

  saveConsultations(consultations: Consultation[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CONSULTATIONS, JSON.stringify(consultations));
      notifyStateChange('CONSULTATIONS_UPDATED');
    } catch (e) {
      console.error('Error saving consultations to localStorage', e);
    }
  },

  // --- Events ---
  loadEvents(): QueueEvent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error loading events from localStorage', e);
      return [];
    }
  },

  saveEvents(events: QueueEvent[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
      notifyStateChange('EVENTS_UPDATED');
    } catch (e) {
      console.error('Error saving events to localStorage', e);
    }
  },

  addEvent(eventData: Omit<QueueEvent, 'id' | 'timestamp'>): QueueEvent {
    const events = this.loadEvents();
    const newEvent: QueueEvent = {
      ...eventData,
      id: generateId('evt'),
      timestamp: new Date().toISOString(),
    };
    // Keep last 150 events
    const updated = [newEvent, ...events].slice(0, 150);
    this.saveEvents(updated);
    return newEvent;
  },

  // --- Reschedule Requests ---
  loadRequests(): RescheduleRequest[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.REQUESTS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error loading requests from localStorage', e);
      return [];
    }
  },

  saveRequests(requests: RescheduleRequest[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
      notifyStateChange('REQUESTS_UPDATED');
    } catch (e) {
      console.error('Error saving requests to localStorage', e);
    }
  },

  // --- Queue Configuration ---
  loadConfig(): QueueConfiguration {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONFIG);
      return data ? { ...DEFAULT_CONFIG, ...JSON.parse(data) } : DEFAULT_CONFIG;
    } catch (e) {
      console.error('Error loading config from localStorage', e);
      return DEFAULT_CONFIG;
    }
  },

  saveConfig(config: QueueConfiguration): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
      notifyStateChange('CONFIG_UPDATED');
    } catch (e) {
      console.error('Error saving config to localStorage', e);
    }
  },

  // --- Change Reason ("What Changed?") ---
  loadLastChangeReason(): string {
    return (
      localStorage.getItem(STORAGE_KEYS.CHANGE_REASON) ||
      'Queue is operating normally.'
    );
  },

  saveLastChangeReason(reason: string): void {
    localStorage.setItem(STORAGE_KEYS.CHANGE_REASON, reason);
    notifyStateChange('REASON_UPDATED');
  },

  // --- Clear / Reset ---
  clearAll(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.PATIENTS);
      localStorage.removeItem(STORAGE_KEYS.CONSULTATIONS);
      localStorage.removeItem(STORAGE_KEYS.EVENTS);
      localStorage.removeItem(STORAGE_KEYS.REQUESTS);
      localStorage.removeItem(STORAGE_KEYS.CONFIG);
      localStorage.removeItem(STORAGE_KEYS.CHANGE_REASON);
      notifyStateChange('RESET');
    } catch (e) {
      console.error('Error clearing localStorage', e);
    }
  },
};

