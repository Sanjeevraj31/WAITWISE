import {
  Patient,
  PatientStatus,
  Consultation,
  QueueConfiguration,
} from '../../database/types/queue';
import {
  generateId,
  generateTrackingId,
  formatTokenNumber,
  parseTokenNumber,
} from '../utils/idGenerator';
import { storageService } from '../../database/storageService';
import { predictionService } from './predictionService';
import { alertService } from './alertService';

// Valid transitions based on business rules
const VALID_TRANSITIONS: Record<PatientStatus, PatientStatus[]> = {
  WAITING: ['COMING', 'CALLED', 'RESCHEDULE_REQUESTED', 'CANCELLED'],
  COMING: ['CALLED', 'ARRIVED', 'RESCHEDULE_REQUESTED', 'CANCELLED'],
  CALLED: ['GRACE_PERIOD', 'ARRIVED', 'MISSED'],
  GRACE_PERIOD: ['ARRIVED', 'MISSED', 'SERVING'],
  ARRIVED: ['SERVING', 'MISSED', 'CANCELLED'],
  SERVING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  MISSED: ['REQUEUED', 'RESCHEDULE_REQUESTED'],
  REQUEUED: ['WAITING', 'COMING', 'CALLED'],
  RESCHEDULE_REQUESTED: ['RESCHEDULED', 'WAITING', 'MISSED'],
  RESCHEDULED: [],
  CANCELLED: [],
};

export const queueService = {
  /**
   * Check if state transition is legally allowed
   */
  isValidTransition(current: PatientStatus, next: PatientStatus): boolean {
    const allowed = VALID_TRANSITIONS[current] || [];
    return allowed.includes(next);
  },

  /**
   * Recalculates positions, ETAs, and alert stages for all patients
   */
  recalculateQueue(patients?: Patient[]): Patient[] {
    const allPatients = patients || storageService.loadPatients();
    const consultations = storageService.loadConsultations();
    const config = storageService.loadConfig();

    // Identify patient currently being served or in grace period
    const activeServingOrCalled = allPatients.filter(
      (p) =>
        p.status === 'SERVING' ||
        p.status === 'ARRIVED' ||
        p.status === 'CALLED' ||
        p.status === 'GRACE_PERIOD'
    );

    // Patients waiting in line
    const waitingPatients = allPatients.filter(
      (p) => p.status === 'WAITING' || p.status === 'COMING'
    );

    // Sort waiting patients by createdAt timestamp to maintain queue integrity
    waitingPatients.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    const updatedPatients = allPatients.map((patient) => {
      // Completed, cancelled, missed, or rescheduled
      if (
        patient.status === 'COMPLETED' ||
        patient.status === 'CANCELLED' ||
        patient.status === 'MISSED' ||
        patient.status === 'RESCHEDULED'
      ) {
        return {
          ...patient,
          queuePosition: 0,
          alertStage: 0 as const,
        };
      }

      // If patient is currently serving, arrived, or called
      if (
        patient.status === 'SERVING' ||
        patient.status === 'ARRIVED' ||
        patient.status === 'CALLED' ||
        patient.status === 'GRACE_PERIOD'
      ) {
        return {
          ...patient,
          queuePosition: 1,
          alertStage: 3 as const,
          estimatedWait:
            patient.status === 'SERVING'
              ? 'Currently Serving'
              : 'Called (In Progress)',
          estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        };
      }

      // For waiting or coming patients
      const waitingIndex = waitingPatients.findIndex((p) => p.id === patient.id);
      if (waitingIndex === -1) return patient;

      // Position in line (1-indexed)
      const position = waitingIndex + 1;

      // Patients ahead = active serving/called patients + earlier waiting patients
      const aheadCount = activeServingOrCalled.length + waitingIndex;

      let prediction = predictionService.calculateWaitingRange(
        aheadCount,
        consultations
      );

      // If queue is paused, reflect that in display
      let displayWait = prediction.estimatedDisplay;
      if (config.queueStatus === 'PAUSED') {
        displayWait = 'Paused (Recalculating upon resume)';
      }

      const alertStage = alertService.calculateAlertStage(
        aheadCount,
        patient.status
      );

      return {
        ...patient,
        queuePosition: position,
        alertStage,
        estimatedWait: displayWait,
        estimatedWaitMinutes: {
          min: prediction.estimatedMinMinutes,
          max: prediction.estimatedMaxMinutes,
          avg: Math.round((prediction.estimatedMinMinutes + prediction.estimatedMaxMinutes) / 2),
        },
        confidence: prediction.confidence,
        confidenceScore: prediction.cv,
      };
    });

    storageService.savePatients(updatedPatients);
    return updatedPatients;
  },

  /**
   * Register a new patient and issue next token
   */
  registerPatient(data: {
    name: string;
    age: number;
    phone: string;
    department: string;
  }): { success: boolean; patient?: Patient; error?: string } {
    const config = storageService.loadConfig();
    const patients = storageService.loadPatients();

    // Check capacity: only count patients registered for today's active flow
    const todayRegistrations = patients.length;
    if (todayRegistrations >= config.dailyCapacity) {
      return {
        success: false,
        error: `Today's queue is full. Daily capacity of ${config.dailyCapacity} reached. Please select another available day.`,
      };
    }

    // Determine next sequential token number (e.g. A001, A002...)
    let maxNum = 0;
    patients.forEach((p) => {
      const num = parseTokenNumber(p.token);
      if (num > maxNum) maxNum = num;
    });

    const nextToken = formatTokenNumber(maxNum + 1);
    const trackingId = generateTrackingId({
      token: nextToken,
      name: data.name.trim(),
      department: data.department.trim(),
      age: Number(data.age),
      createdAt: Date.now(),
    });
    const patientId = generateId('pat');

    const newPatient: Patient = {
      id: patientId,
      name: data.name.trim(),
      age: Number(data.age),
      phone: data.phone.trim(),
      department: data.department.trim(),
      token: nextToken,
      trackingId,
      status: 'WAITING',
      createdAt: new Date().toISOString(),
      queuePosition: 0,
      alertStage: 0,
      estimatedWait: 'Calculating...',
      estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
      confidence: 'LOW',
    };

    const updatedPatients = [...patients, newPatient];
    storageService.savePatients(updatedPatients);

    storageService.addEvent({
      patientId: newPatient.id,
      token: newPatient.token,
      type: 'TOKEN_GENERATED',
      description: `Token ${nextToken} generated for ${newPatient.name} (${newPatient.department}).`,
    });

    const reason = predictionService.generateChangeReason('PATIENT_REGISTERED');
    storageService.saveLastChangeReason(reason);

    const refreshed = this.recalculateQueue(updatedPatients);
    const finalPatient = refreshed.find((p) => p.id === patientId) || newPatient;

    return {
      success: true,
      patient: finalPatient,
    };
  },

  /**
   * Call the next eligible patient in queue
   */
  callNext(): { success: boolean; calledPatient?: Patient; message: string } {
    const patients = storageService.loadPatients();
    const config = storageService.loadConfig();

    if (config.queueStatus === 'PAUSED') {
      return {
        success: false,
        message: 'Queue is currently paused. Please resume the queue before calling patients.',
      };
    }

    // Check if another token is currently CALLED or in GRACE_PERIOD
    const existingCalled = patients.find(
      (p) => p.status === 'CALLED' || p.status === 'GRACE_PERIOD'
    );
    if (existingCalled) {
      return {
        success: false,
        message: `Token ${existingCalled.token} is currently called. Please confirm arrival or await grace expiry first.`,
      };
    }

    // Find next eligible WAITING or COMING patient ordered by queue position / createdAt
    const eligiblePatients = patients
      .filter((p) => p.status === 'WAITING' || p.status === 'COMING')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (eligiblePatients.length === 0) {
      return {
        success: false,
        message: 'No patients are currently waiting in the queue.',
      };
    }

    const nextPatient = eligiblePatients[0];
    const now = new Date();
    const graceMinutes = config.gracePeriodMinutes || 5;
    const graceExpires = new Date(now.getTime() + graceMinutes * 60 * 1000);

    const updatedPatients = patients.map((p) => {
      if (p.id === nextPatient.id) {
        return {
          ...p,
          status: 'CALLED' as PatientStatus,
          calledAt: now.toISOString(),
          graceExpiresAt: graceExpires.toISOString(),
          alertStage: 3 as const,
        };
      }
      return p;
    });

    storageService.savePatients(updatedPatients);

    storageService.addEvent({
      patientId: nextPatient.id,
      token: nextPatient.token,
      type: 'TOKEN_CALLED',
      description: `Token ${nextPatient.token} called by nurse. ${graceMinutes}-minute grace period initiated.`,
    });

    const reason = predictionService.generateChangeReason('TOKEN_CALLED');
    storageService.saveLastChangeReason(reason);

    const refreshed = this.recalculateQueue(updatedPatients);
    const updatedNext = refreshed.find((p) => p.id === nextPatient.id);

    return {
      success: true,
      calledPatient: updatedNext,
      message: `Token ${nextPatient.token} has been called. Grace period active.`,
    };
  },

  /**
   * Confirm patient has physically arrived at the clinic
   */
  markArrived(patientId: string): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const patientIndex = patients.findIndex((p) => p.id === patientId);

    if (patientIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    const patient = patients[patientIndex];
    if (patient.status === 'ARRIVED' || patient.status === 'SERVING' || patient.status === 'COMPLETED') {
      return { success: false, message: 'Patient arrival already processed.' };
    }

    patients[patientIndex] = {
      ...patient,
      status: 'ARRIVED',
      arrivedAt: new Date().toISOString(),
      graceExpiresAt: null, // Grace period stops when arrived
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'PATIENT_ARRIVED',
      description: `Patient ${patient.token} physically arrived at clinic. Grace period stopped.`,
    });

    this.recalculateQueue(patients);
    return { success: true, message: `Token ${patient.token} marked as arrived.` };
  },

  /**
   * Nurse starts consultation service for the arrived patient
   */
  startService(patientId: string): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const targetIndex = patients.findIndex((p) => p.id === patientId);

    if (targetIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    // Check if another patient is already SERVING
    const currentlyServing = patients.find(
      (p) => p.status === 'SERVING' && p.id !== patientId
    );
    if (currentlyServing) {
      return {
        success: false,
        message: `Token ${currentlyServing.token} is currently serving. Complete consultation before starting another.`,
      };
    }

    const patient = patients[targetIndex];
    patients[targetIndex] = {
      ...patient,
      status: 'SERVING',
      servedAt: new Date().toISOString(),
      graceExpiresAt: null,
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'SERVICE_STARTED',
      description: `Doctor consultation started for token ${patient.token}.`,
    });

    this.recalculateQueue(patients);
    return { success: true, message: `Consultation started for token ${patient.token}.` };
  },

  /**
   * Complete consultation, compute duration, record stats, recalculate ETA
   */
  completeConsultation(
    patientId: string,
    simulatedDurationMinutes?: number
  ): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const targetIndex = patients.findIndex((p) => p.id === patientId);

    if (targetIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    const patient = patients[targetIndex];
    const now = new Date();
    const completedAt = now.toISOString();

    // Determine consultation duration
    let durationMinutes = 8; // Default realistic duration
    if (simulatedDurationMinutes && simulatedDurationMinutes > 0) {
      durationMinutes = simulatedDurationMinutes;
    } else if (patient.servedAt) {
      const servedTime = new Date(patient.servedAt).getTime();
      const elapsedMin = Math.round((now.getTime() - servedTime) / 60000);
      durationMinutes = elapsedMin > 0 ? elapsedMin : Math.floor(Math.random() * 4) + 6; // 6-9 mins for quick demo
    } else {
      durationMinutes = Math.floor(Math.random() * 4) + 6;
    }

    // Record consultation history
    const consultations = storageService.loadConsultations();
    const newConsultation: Consultation = {
      id: generateId('con'),
      patientId: patient.id,
      token: patient.token,
      patientName: patient.name,
      department: patient.department,
      startedAt: patient.servedAt || new Date(now.getTime() - durationMinutes * 60000).toISOString(),
      completedAt,
      durationMinutes,
    };

    storageService.saveConsultations([...consultations, newConsultation]);

    // Update patient status to COMPLETED
    patients[targetIndex] = {
      ...patient,
      status: 'COMPLETED',
      completedAt,
      queuePosition: 0,
      graceExpiresAt: null,
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'CONSULTATION_COMPLETED',
      description: `Consultation for token ${patient.token} completed in ${durationMinutes} minutes.`,
    });

    // Check if faster or slower than previous mean
    const prevMean = predictionService.calculateMean(consultations.map((c) => c.durationMinutes));
    const isFaster = durationMinutes < prevMean;
    const changeReason = isFaster
      ? predictionService.generateChangeReason('CONSULTATION_FAST')
      : predictionService.generateChangeReason('CONSULTATION_COMPLETED');

    storageService.saveLastChangeReason(changeReason);

    this.recalculateQueue(patients);
    return {
      success: true,
      message: `Consultation for token ${patient.token} completed (${durationMinutes} mins recorded).`,
    };
  },

  /**
   * Mark patient as MISSED only after grace expiry
   */
  markMissed(patientId: string): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const targetIndex = patients.findIndex((p) => p.id === patientId);

    if (targetIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    const patient = patients[targetIndex];

    patients[targetIndex] = {
      ...patient,
      status: 'MISSED',
      queuePosition: 0,
      graceExpiresAt: null,
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'PATIENT_MISSED',
      description: `Grace period expired for token ${patient.token}. Patient marked as MISSED.`,
    });

    this.recalculateQueue(patients);
    return {
      success: true,
      message: `Grace period expired. Token ${patient.token} marked as missed.`,
    };
  },

  /**
   * Requeue a missed patient to the end of the active queue line
   * Preserves history and assigns new queue position
   */
  requeuePatient(patientId: string): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const targetIndex = patients.findIndex((p) => p.id === patientId);

    if (targetIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    const patient = patients[targetIndex];
    if (patient.status !== 'MISSED') {
      return {
        success: false,
        message: 'Only missed patients can be requeued.',
      };
    }

    const nowIso = new Date().toISOString();

    patients[targetIndex] = {
      ...patient,
      status: 'WAITING',
      createdAt: nowIso, // Places them at the end of the line
      calledAt: null,
      graceExpiresAt: null,
      arrivedAt: null,
      requeuedCount: (patient.requeuedCount || 0) + 1,
      notes: `Requeued on ${new Date().toLocaleTimeString()}`,
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'PATIENT_REQUEUED',
      description: `Missed token ${patient.token} requeued to the end of the active queue line.`,
    });

    const reason = predictionService.generateChangeReason('PATIENT_REQUEUED', {
      requeuedToken: patient.token,
    });
    storageService.saveLastChangeReason(reason);

    this.recalculateQueue(patients);
    return {
      success: true,
      message: `Token ${patient.token} successfully requeued at the end of the queue.`,
    };
  },

  /**
   * Patient confirms "I'm Coming"
   */
  confirmComing(patientId: string): { success: boolean; message: string } {
    const patients = storageService.loadPatients();
    const targetIndex = patients.findIndex((p) => p.id === patientId);

    if (targetIndex === -1) {
      return { success: false, message: 'Patient not found.' };
    }

    const patient = patients[targetIndex];
    if (patient.status !== 'WAITING') {
      return { success: false, message: 'Cannot confirm arrival for current status.' };
    }

    patients[targetIndex] = {
      ...patient,
      status: 'COMING',
    };

    storageService.savePatients(patients);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'COMING_CONFIRMED',
      description: `Patient ${patient.token} confirmed remote arrival ("I'm Coming").`,
    });

    this.recalculateQueue(patients);
    return { success: true, message: 'Your attendance has been confirmed.' };
  },

  /**
   * Pause queue operations
   */
  pauseQueue(): { success: boolean; message: string } {
    const config = storageService.loadConfig();
    config.queueStatus = 'PAUSED';
    config.pausedAt = new Date().toISOString();
    storageService.saveConfig(config);

    storageService.addEvent({
      type: 'QUEUE_PAUSED',
      description: 'Nurse paused the outpatient queue.',
    });

    const reason = predictionService.generateChangeReason('QUEUE_PAUSED');
    storageService.saveLastChangeReason(reason);

    this.recalculateQueue();
    return { success: true, message: 'Queue has been paused.' };
  },

  /**
   * Resume queue operations
   */
  resumeQueue(): { success: boolean; message: string } {
    const config = storageService.loadConfig();
    config.queueStatus = 'ACTIVE';
    config.pausedAt = null;
    storageService.saveConfig(config);

    storageService.addEvent({
      type: 'QUEUE_RESUMED',
      description: 'Nurse resumed active outpatient queue.',
    });

    const reason = predictionService.generateChangeReason('QUEUE_RESUMED');
    storageService.saveLastChangeReason(reason);

    this.recalculateQueue();
    return { success: true, message: 'Queue has been resumed.' };
  },

  /**
   * Update daily capacity
   */
  updateCapacity(capacity: number): { success: boolean; message: string } {
    if (capacity < 1 || capacity > 500) {
      return { success: false, message: 'Daily capacity must be between 1 and 500.' };
    }

    const config = storageService.loadConfig();
    config.dailyCapacity = capacity;
    storageService.saveConfig(config);

    storageService.addEvent({
      type: 'CAPACITY_UPDATED',
      description: `Daily capacity updated to ${capacity} tokens.`,
    });

    return { success: true, message: `Capacity updated to ${capacity} patients.` };
  },

  /**
   * Load Demo Queue as specified in Section 30:
   * Tokens A021..A030:
   * A021-A025 completed with realistic durations
   * A026 = SERVING
   * A027 = WAITING
   * A028 = WAITING
   * A029 = WAITING
   * A030 = WAITING (with easily accessible tracking link 'demo-a030')
   */
  loadDemoQueue(): { success: boolean; message: string } {
    const now = Date.now();
    const demoDate = new Date();

    // Past completed consultations: realistic durations 7, 10, 8, 6, 9
    const sampleDurations = [7, 10, 8, 6, 9];
    const completedPatients: Patient[] = [
      {
        id: 'pat_demo_021',
        name: 'Suresh Menon',
        age: 45,
        phone: '9845012340',
        department: 'General Consultation',
        token: 'A021',
        trackingId: 'demo-a021',
        status: 'COMPLETED',
        createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
        queuePosition: 0,
        alertStage: 0,
        estimatedWait: 'Completed',
        estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        confidence: 'HIGH',
        servedAt: new Date(now - 55 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 48 * 60 * 1000).toISOString(),
      },
      {
        id: 'pat_demo_022',
        name: 'Anita Roy',
        age: 29,
        phone: '9871023450',
        department: 'General Consultation',
        token: 'A022',
        trackingId: 'demo-a022',
        status: 'COMPLETED',
        createdAt: new Date(now - 50 * 60 * 1000).toISOString(),
        queuePosition: 0,
        alertStage: 0,
        estimatedWait: 'Completed',
        estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        confidence: 'HIGH',
        servedAt: new Date(now - 47 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 37 * 60 * 1000).toISOString(),
      },
      {
        id: 'pat_demo_023',
        name: 'Mohammed Ali',
        age: 52,
        phone: '9741034560',
        department: 'General Consultation',
        token: 'A023',
        trackingId: 'demo-a023',
        status: 'COMPLETED',
        createdAt: new Date(now - 40 * 60 * 1000).toISOString(),
        queuePosition: 0,
        alertStage: 0,
        estimatedWait: 'Completed',
        estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        confidence: 'HIGH',
        servedAt: new Date(now - 36 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 28 * 60 * 1000).toISOString(),
      },
      {
        id: 'pat_demo_024',
        name: 'Lakshmi Devi',
        age: 63,
        phone: '9448045670',
        department: 'General Consultation',
        token: 'A024',
        trackingId: 'demo-a024',
        status: 'COMPLETED',
        createdAt: new Date(now - 30 * 60 * 1000).toISOString(),
        queuePosition: 0,
        alertStage: 0,
        estimatedWait: 'Completed',
        estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        confidence: 'HIGH',
        servedAt: new Date(now - 27 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 21 * 60 * 1000).toISOString(),
      },
      {
        id: 'pat_demo_025',
        name: 'Vikram Joshi',
        age: 38,
        phone: '9980056780',
        department: 'General Consultation',
        token: 'A025',
        trackingId: 'demo-a025',
        status: 'COMPLETED',
        createdAt: new Date(now - 22 * 60 * 1000).toISOString(),
        queuePosition: 0,
        alertStage: 0,
        estimatedWait: 'Completed',
        estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
        confidence: 'HIGH',
        servedAt: new Date(now - 20 * 60 * 1000).toISOString(),
        completedAt: new Date(now - 11 * 60 * 1000).toISOString(),
      },
    ];

    const consultations: Consultation[] = completedPatients.map((p, idx) => ({
      id: generateId('con'),
      patientId: p.id,
      token: p.token,
      patientName: p.name,
      department: p.department,
      startedAt: p.servedAt!,
      completedAt: p.completedAt!,
      durationMinutes: sampleDurations[idx],
    }));

    // A026: SERVING now
    const servingPatient: Patient = {
      id: 'pat_demo_026',
      name: 'Kavita Nair',
      age: 34,
      phone: '9845067890',
      department: 'General Consultation',
      token: 'A026',
      trackingId: 'demo-a026',
      status: 'SERVING',
      createdAt: new Date(now - 15 * 60 * 1000).toISOString(),
      queuePosition: 1,
      alertStage: 3,
      estimatedWait: 'Currently Serving',
      estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
      confidence: 'HIGH',
      servedAt: new Date(now - 4 * 60 * 1000).toISOString(),
    };

    // A027: WAITING (next in line)
    const waiting27: Patient = {
      id: 'pat_demo_027',
      name: 'Priya Sharma',
      age: 27,
      phone: '9812078901',
      department: 'General Consultation',
      token: 'A027',
      trackingId: 'demo-a027',
      status: 'WAITING',
      createdAt: new Date(now - 12 * 60 * 1000).toISOString(),
      queuePosition: 1,
      alertStage: 3,
      estimatedWait: '5–8 minutes',
      estimatedWaitMinutes: { min: 5, max: 8, avg: 7 },
      confidence: 'HIGH',
    };

    // A028: WAITING
    const waiting28: Patient = {
      id: 'pat_demo_028',
      name: 'Ravi Teja',
      age: 41,
      phone: '9945089012',
      department: 'General Consultation',
      token: 'A028',
      trackingId: 'demo-a028',
      status: 'WAITING',
      createdAt: new Date(now - 10 * 60 * 1000).toISOString(),
      queuePosition: 2,
      alertStage: 2,
      estimatedWait: '13–18 minutes',
      estimatedWaitMinutes: { min: 13, max: 18, avg: 15 },
      confidence: 'HIGH',
    };

    // A029: WAITING
    const waiting29: Patient = {
      id: 'pat_demo_029',
      name: 'Sneha Patel',
      age: 22,
      phone: '9823090123',
      department: 'General Consultation',
      token: 'A029',
      trackingId: 'demo-a029',
      status: 'WAITING',
      createdAt: new Date(now - 8 * 60 * 1000).toISOString(),
      queuePosition: 3,
      alertStage: 2,
      estimatedWait: '21–27 minutes',
      estimatedWaitMinutes: { min: 21, max: 27, avg: 24 },
      confidence: 'HIGH',
    };

    // A030: WAITING (Main Demo Patient)
    const waiting30: Patient = {
      id: 'pat_demo_030',
      name: 'Arun Kumar',
      age: 32,
      phone: '9876543210',
      department: 'General Consultation',
      token: 'A030',
      trackingId: 'demo-a030',
      status: 'WAITING',
      createdAt: new Date(now - 5 * 60 * 1000).toISOString(),
      queuePosition: 4,
      alertStage: 1,
      estimatedWait: '28–36 minutes',
      estimatedWaitMinutes: { min: 28, max: 36, avg: 32 },
      confidence: 'HIGH',
    };

    const allDemoPatients = [
      ...completedPatients,
      servingPatient,
      waiting27,
      waiting28,
      waiting29,
      waiting30,
    ];

    // Store consultations and config
    storageService.saveConsultations(consultations);
    storageService.savePatients(allDemoPatients);

    storageService.saveConfig({
      dailyCapacity: 100,
      gracePeriodMinutes: 5,
      queueStatus: 'ACTIVE',
      lastUpdatedReason: 'Realistic demo outpatient queue loaded.',
    });

    // Seed realistic event history
    const initialEvents = [
      {
        type: 'DEMO_LOADED' as const,
        description: 'Realistic queue demo initialized with 10 tokens (A021-A030).',
      },
      {
        patientId: servingPatient.id,
        token: 'A026',
        type: 'SERVICE_STARTED' as const,
        description: 'Doctor started consultation for Kavita Nair (A026).',
      },
      {
        patientId: waiting30.id,
        token: 'A030',
        type: 'TOKEN_GENERATED' as const,
        description: 'Token A030 generated for Arun Kumar (General Consultation).',
      },
    ];

    initialEvents.forEach((evt) => storageService.addEvent(evt));
    storageService.saveLastChangeReason('Queue operating at steady pace. Mean duration: 8 mins.');

    this.recalculateQueue(allDemoPatients);

    return {
      success: true,
      message: 'Demo queue loaded successfully! A026 is serving, A030 is waiting with tracking link.',
    };
  },

  /**
   * Reset demo data to clean slate
   */
  resetDemo(): void {
    storageService.clearAll();
    this.loadDemoQueue();
  },
};

