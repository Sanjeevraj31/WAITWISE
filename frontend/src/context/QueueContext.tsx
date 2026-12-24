import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  Patient,
  Consultation,
  QueueEvent,
  RescheduleRequest,
  QueueConfiguration,
} from '../../../database/types/queue';
import { storageService, DEFAULT_CONFIG } from '../../../database/storageService';
import { queueService } from '../../../backend/services/queueService';
import { rescheduleService } from '../../../backend/services/rescheduleService';
import { predictionService } from '../../../backend/services/predictionService';
import { alertService } from '../../../backend/services/alertService';
import { decodeTrackingPayload } from '../../../backend/utils/idGenerator';

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface QueueContextType {
  patients: Patient[];
  consultations: Consultation[];
  events: QueueEvent[];
  requests: RescheduleRequest[];
  config: QueueConfiguration;
  changeReason: string;
  currentServingPatient?: Patient;
  currentCalledPatient?: Patient;
  waitingCount: number;
  completedCount: number;
  activeQueue: Patient[];
  toasts: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  dismissToast: (id: string) => void;
  // Queue actions
  registerPatient: (data: {
    name: string;
    age: number;
    phone: string;
    department: string;
  }) => { success: boolean; patient?: Patient; error?: string };
  callNext: () => boolean;
  markArrived: (patientId: string) => boolean;
  startService: (patientId: string) => boolean;
  completeConsultation: (patientId: string, duration?: number) => boolean;
  markMissed: (patientId: string) => boolean;
  requeuePatient: (patientId: string) => boolean;
  confirmComing: (patientId: string) => boolean;
  requestReschedule: (patientId: string, date: string, reason?: string) => boolean;
  approveReschedule: (requestId: string) => boolean;
  rejectReschedule: (requestId: string) => boolean;
  pauseQueue: () => boolean;
  resumeQueue: () => boolean;
  updateCapacity: (capacity: number) => boolean;
  loadDemoQueue: () => void;
  resetDemo: () => void;
  refresh: () => void;
  getPatientByTrackingId: (trackingId: string) => Patient | undefined;
  getPatientById: (id: string) => Patient | undefined;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [patients, setPatients] = useState<Patient[]>(() => {
    const existing = storageService.loadPatients();
    if (existing.length === 0) {
      queueService.loadDemoQueue();
      return storageService.loadPatients();
    }
    return existing;
  });
  const [consultations, setConsultations] = useState<Consultation[]>(() => storageService.loadConsultations());
  const [events, setEvents] = useState<QueueEvent[]>(() => storageService.loadEvents());
  const [requests, setRequests] = useState<RescheduleRequest[]>(() => storageService.loadRequests());
  const [config, setConfig] = useState<QueueConfiguration>(() => storageService.loadConfig());
  const [changeReason, setChangeReason] = useState<string>(() => storageService.loadLastChangeReason());
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Toast helper
  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate all state from storageService
  const refresh = useCallback(() => {
    const loadedPatients = storageService.loadPatients();
    const loadedConsultations = storageService.loadConsultations();
    const loadedEvents = storageService.loadEvents();
    const loadedRequests = storageService.loadRequests();
    const loadedConfig = storageService.loadConfig();
    const loadedReason = storageService.loadLastChangeReason();

    setPatients(loadedPatients);
    setConsultations(loadedConsultations);
    setEvents(loadedEvents);
    setRequests(loadedRequests);
    setConfig(loadedConfig);
    setChangeReason(loadedReason);
  }, []);

  // Initialize data on mount
  useEffect(() => {
    const existing = storageService.loadPatients();
    if (existing.length === 0) {
      // Auto-load demo queue initially so the prototype is ready immediately
      queueService.loadDemoQueue();
    }
    refresh();

    // Listen to storage and custom sync events across tabs & windows
    const handleSync = () => refresh();
    window.addEventListener('storage', handleSync);
    window.addEventListener('waitwise_sync', handleSync);

    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('waitwise_sync', handleSync);
    };
  }, [refresh]);

  // Grace Period countdown and automatic expiry monitor
  useEffect(() => {
    const timer = setInterval(() => {
      const currentList = storageService.loadPatients();
      const called = currentList.find(
        (p) =>
          (p.status === 'CALLED' || p.status === 'GRACE_PERIOD') &&
          p.graceExpiresAt
      );

      if (called && called.graceExpiresAt) {
        const expiresTime = new Date(called.graceExpiresAt).getTime();
        const nowTime = Date.now();
        if (nowTime >= expiresTime) {
          // Grace period expired without arrival -> Mark Missed automatically!
          const res = queueService.markMissed(called.id);
          if (res.success) {
            showToast(
              `Grace period expired for Token ${called.token}. Patient marked as MISSED.`,
              'warning'
            );
            refresh();
          }
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [showToast, refresh]);

  // Derived queries
  const currentServingPatient = useMemo(() => {
    return patients.find((p) => p.status === 'SERVING');
  }, [patients]);

  const currentCalledPatient = useMemo(() => {
    return patients.find(
      (p) => p.status === 'CALLED' || p.status === 'GRACE_PERIOD'
    );
  }, [patients]);

  const waitingCount = useMemo(() => {
    return patients.filter((p) => p.status === 'WAITING' || p.status === 'COMING').length;
  }, [patients]);

  const completedCount = useMemo(() => {
    return patients.filter((p) => p.status === 'COMPLETED').length;
  }, [patients]);

  const activeQueue = useMemo(() => {
    return patients.filter((p) =>
      ['SERVING', 'ARRIVED', 'CALLED', 'GRACE_PERIOD', 'WAITING', 'COMING'].includes(
        p.status
      )
    );
  }, [patients]);

  const getPatientByTrackingId = useCallback(
    (trackingId: string): Patient | undefined => {
      if (!trackingId) return undefined;

      // 1. Direct in-memory state lookup
      const memoryMatch = patients.find((p) => p.trackingId === trackingId);
      if (memoryMatch) return memoryMatch;

      // 2. Direct localStorage lookup
      const storedPatients = storageService.loadPatients();
      const storageMatch = storedPatients.find((p) => p.trackingId === trackingId);
      if (storageMatch) return storageMatch;

      // 3. Fallback for demo token tracking links
      if (trackingId === 'demo-a030') {
        const demoP = storedPatients.find(
          (p) => p.token === 'A030' || p.trackingId === 'demo-a030'
        );
        if (demoP) return demoP;
      }

      // 4. Decode cross-device self-contained tracking payload
      const decoded = decodeTrackingPayload(trackingId);
      if (decoded) {
        // If patient with this token already exists in storage, return it
        const existingToken = storedPatients.find((p) => p.token === decoded.token);
        if (existingToken) {
          return existingToken;
        }

        // Reconstruct full Patient record from decoded demo metadata
        const consultations = storageService.loadConsultations();
        const waitingPatients = storedPatients.filter(
          (p) => p.status === 'WAITING' || p.status === 'COMING'
        );
        const activeServing = storedPatients.filter((p) =>
          ['SERVING', 'CALLED', 'GRACE_PERIOD', 'ARRIVED'].includes(p.status)
        );
        const position = waitingPatients.length + 1;
        const aheadCount = activeServing.length + waitingPatients.length;
        const prediction = predictionService.calculateWaitingRange(
          aheadCount,
          consultations
        );
        const alertStage = alertService.calculateAlertStage(aheadCount, 'WAITING');

        const reconstructed: Patient = {
          id: `pat_cross_${decoded.token}_${Math.random().toString(36).substring(2, 7)}`,
          name: decoded.name,
          age: decoded.age,
          phone: '******' + decoded.token.replace(/\D/g, '').padStart(4, '0'),
          department: decoded.department,
          token: decoded.token,
          trackingId: trackingId,
          status: 'WAITING',
          createdAt: new Date(decoded.createdAt).toISOString(),
          queuePosition: position,
          alertStage: alertStage,
          estimatedWait: prediction.estimatedDisplay,
          estimatedWaitMinutes: {
            min: prediction.estimatedMinMinutes,
            max: prediction.estimatedMaxMinutes,
            avg: Math.round(
              (prediction.estimatedMinMinutes + prediction.estimatedMaxMinutes) / 2
            ),
          },
          confidence: prediction.confidence,
          confidenceScore: prediction.cv,
        };

        // Persist to localStorage immediately
        const updatedPatients = [...storedPatients, reconstructed];
        storageService.savePatients(updatedPatients);

        // Schedule async state refresh without blocking current render
        setTimeout(() => {
          refresh();
        }, 0);

        return reconstructed;
      }

      return undefined;
    },
    [patients, refresh]
  );

  const getPatientById = useCallback(
    (id: string) => {
      return patients.find((p) => p.id === id);
    },
    [patients]
  );

  // Actions wrapped with toasts & refresh
  const registerPatient = useCallback(
    (data: { name: string; age: number; phone: string; department: string }) => {
      const res = queueService.registerPatient(data);
      if (res.success && res.patient) {
        showToast(`Token ${res.patient.token} generated successfully!`, 'success');
        refresh();
      } else {
        showToast(res.error || 'Failed to register patient.', 'error');
      }
      return res;
    },
    [showToast, refresh]
  );

  const callNext = useCallback(() => {
    const res = queueService.callNext();
    if (res.success && res.calledPatient) {
      showToast(`Token ${res.calledPatient.token} called! Grace countdown started.`, 'info');
      refresh();
      return true;
    } else {
      showToast(res.message, 'warning');
      return false;
    }
  }, [showToast, refresh]);

  const markArrived = useCallback(
    (patientId: string) => {
      const res = queueService.markArrived(patientId);
      if (res.success) {
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const startService = useCallback(
    (patientId: string) => {
      const res = queueService.startService(patientId);
      if (res.success) {
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const completeConsultation = useCallback(
    (patientId: string, duration?: number) => {
      const res = queueService.completeConsultation(patientId, duration);
      if (res.success) {
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const markMissed = useCallback(
    (patientId: string) => {
      const res = queueService.markMissed(patientId);
      if (res.success) {
        showToast(res.message, 'warning');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const requeuePatient = useCallback(
    (patientId: string) => {
      const res = queueService.requeuePatient(patientId);
      if (res.success) {
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const confirmComing = useCallback(
    (patientId: string) => {
      const res = queueService.confirmComing(patientId);
      if (res.success) {
        showToast('Your attendance has been confirmed.', 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const requestReschedule = useCallback(
    (patientId: string, date: string, reason?: string) => {
      const patient = patients.find((p) => p.id === patientId);
      if (!patient) {
        showToast('Patient not found.', 'error');
        return false;
      }

      rescheduleService.createRequest(patient, date, reason);
      // Update patient status to RESCHEDULE_REQUESTED
      const updated = patients.map((p) =>
        p.id === patientId
          ? { ...p, status: 'RESCHEDULE_REQUESTED' as const }
          : p
      );
      storageService.savePatients(updated);
      showToast('Reschedule request submitted for review.', 'success');
      refresh();
      return true;
    },
    [patients, showToast, refresh]
  );

  const approveReschedule = useCallback(
    (requestId: string) => {
      const currentPatients = storageService.loadPatients();
      const res = rescheduleService.approveRequest(requestId, currentPatients);
      if (res.success) {
        if (res.newPatient) {
          currentPatients.push(res.newPatient);
        }
        storageService.savePatients(currentPatients);
        queueService.recalculateQueue(currentPatients);
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const rejectReschedule = useCallback(
    (requestId: string) => {
      const res = rescheduleService.rejectRequest(requestId);
      if (res.success) {
        showToast(res.message, 'info');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const pauseQueue = useCallback(() => {
    const res = queueService.pauseQueue();
    if (res.success) {
      showToast('Queue operations paused.', 'warning');
      refresh();
      return true;
    }
    return false;
  }, [showToast, refresh]);

  const resumeQueue = useCallback(() => {
    const res = queueService.resumeQueue();
    if (res.success) {
      showToast('Queue operations resumed.', 'success');
      refresh();
      return true;
    }
    return false;
  }, [showToast, refresh]);

  const updateCapacity = useCallback(
    (capacity: number) => {
      const res = queueService.updateCapacity(capacity);
      if (res.success) {
        showToast(res.message, 'success');
        refresh();
        return true;
      } else {
        showToast(res.message, 'error');
        return false;
      }
    },
    [showToast, refresh]
  );

  const loadDemoQueue = useCallback(() => {
    const res = queueService.loadDemoQueue();
    showToast(res.message, 'success');
    refresh();
  }, [showToast, refresh]);

  const resetDemo = useCallback(() => {
    queueService.resetDemo();
    showToast('Demo data reset to initial state.', 'info');
    refresh();
  }, [showToast, refresh]);

  return (
    <QueueContext.Provider
      value={{
        patients,
        consultations,
        events,
        requests,
        config,
        changeReason,
        currentServingPatient,
        currentCalledPatient,
        waitingCount,
        completedCount,
        activeQueue,
        toasts,
        showToast,
        dismissToast,
        registerPatient,
        callNext,
        markArrived,
        startService,
        completeConsultation,
        markMissed,
        requeuePatient,
        confirmComing,
        requestReschedule,
        approveReschedule,
        rejectReschedule,
        pauseQueue,
        resumeQueue,
        updateCapacity,
        loadDemoQueue,
        resetDemo,
        refresh,
        getPatientByTrackingId,
        getPatientById,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
};

export const useQueue = (): QueueContextType => {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};

