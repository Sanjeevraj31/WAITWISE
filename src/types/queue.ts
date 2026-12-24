export type PatientStatus =
  | 'WAITING'
  | 'COMING'
  | 'ARRIVED'
  | 'CALLED'
  | 'GRACE_PERIOD'
  | 'SERVING'
  | 'COMPLETED'
  | 'MISSED'
  | 'REQUEUED'
  | 'RESCHEDULE_REQUESTED'
  | 'RESCHEDULED'
  | 'CANCELLED';

export type AlertStage = 0 | 1 | 2 | 3;

export type ConfidenceLevel = 'HIGH' | 'MODERATE' | 'LOW';

export type QueueSystemStatus = 'ACTIVE' | 'PAUSED';

export interface Patient {
  id: string;
  name: string;
  age: number;
  phone: string;
  department: string;
  token: string;
  trackingId: string;
  status: PatientStatus;
  createdAt: string;
  queuePosition: number; // 0 if serving/completed/missed, 1..N if in active line
  alertStage: AlertStage;
  estimatedWait: string; // e.g. "20–30 mins"
  estimatedWaitMinutes: { min: number; max: number; avg: number };
  confidence: ConfidenceLevel;
  confidenceScore?: number; // CV value
  calledAt?: string | null;
  graceExpiresAt?: string | null;
  arrivedAt?: string | null;
  servedAt?: string | null;
  completedAt?: string | null;
  notes?: string;
  originalToken?: string; // If requeued or rescheduled
  requeuedCount?: number;
}

export interface Consultation {
  id: string;
  patientId: string;
  token: string;
  patientName: string;
  department: string;
  startedAt: string;
  completedAt: string;
  durationMinutes: number;
}

export type QueueEventType =
  | 'TOKEN_GENERATED'
  | 'ALERT_TRIGGERED'
  | 'COMING_CONFIRMED'
  | 'TOKEN_CALLED'
  | 'GRACE_STARTED'
  | 'PATIENT_ARRIVED'
  | 'SERVICE_STARTED'
  | 'CONSULTATION_COMPLETED'
  | 'GRACE_EXPIRED'
  | 'PATIENT_MISSED'
  | 'PATIENT_REQUEUED'
  | 'RESCHEDULE_REQUESTED'
  | 'RESCHEDULE_APPROVED'
  | 'RESCHEDULE_REJECTED'
  | 'QUEUE_PAUSED'
  | 'QUEUE_RESUMED'
  | 'CAPACITY_UPDATED'
  | 'DEMO_LOADED';

export interface QueueEvent {
  id: string;
  patientId?: string;
  token?: string;
  type: QueueEventType;
  timestamp: string;
  description: string;
}

export type RescheduleRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface RescheduleRequest {
  id: string;
  patientId: string;
  token: string;
  patientName: string;
  requestedDate: string;
  reason?: string;
  status: RescheduleRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  newGeneratedToken?: string;
}

export interface QueueConfiguration {
  dailyCapacity: number;
  gracePeriodMinutes: number;
  queueStatus: QueueSystemStatus;
  lastUpdatedReason?: string;
  pausedAt?: string | null;
}

export interface PredictionResult {
  patientsAhead: number;
  meanDuration: number;
  stdDevDuration: number;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
  estimatedDisplay: string;
  confidence: ConfidenceLevel;
  cv: number;
  sampleCount: number;
}

