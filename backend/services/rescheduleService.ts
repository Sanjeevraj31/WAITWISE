import { RescheduleRequest, Patient } from '../../database/types/queue';
import { generateId, formatTokenNumber } from '../utils/idGenerator';
import { storageService } from '../../database/storageService';

export const rescheduleService = {
  /**
   * Create a new reschedule request from patient tracking view
   */
  createRequest(
    patient: Patient,
    requestedDate: string,
    reason?: string
  ): RescheduleRequest {
    const requests = storageService.loadRequests();

    // Check if pending request already exists
    const existing = requests.find(
      (r) => r.patientId === patient.id && r.status === 'PENDING'
    );
    if (existing) {
      existing.requestedDate = requestedDate;
      existing.reason = reason || existing.reason;
      storageService.saveRequests(requests);
      return existing;
    }

    const newRequest: RescheduleRequest = {
      id: generateId('req'),
      patientId: patient.id,
      token: patient.token,
      patientName: patient.name,
      requestedDate,
      reason: reason?.trim() || 'Patient requested convenient reschedule',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    const updated = [newRequest, ...requests];
    storageService.saveRequests(updated);

    storageService.addEvent({
      patientId: patient.id,
      token: patient.token,
      type: 'RESCHEDULE_REQUESTED',
      description: `Patient requested reschedule for date: ${requestedDate}. Reason: ${newRequest.reason}`,
    });

    return newRequest;
  },

  /**
   * Nurse approves rescheduling request.
   * Generates a new token, marks original patient record as RESCHEDULED,
   * creates new token record or appointment entry, and updates request.
   */
  approveRequest(
    requestId: string,
    allPatients: Patient[]
  ): { success: boolean; newPatient?: Patient; message: string } {
    const requests = storageService.loadRequests();
    const reqIndex = requests.findIndex((r) => r.id === requestId);
    if (reqIndex === -1) {
      return { success: false, message: 'Request not found.' };
    }

    const req = requests[reqIndex];
    if (req.status !== 'PENDING') {
      return { success: false, message: 'Request is already processed.' };
    }

    // Find original patient
    const originalPatientIndex = allPatients.findIndex((p) => p.id === req.patientId);
    if (originalPatientIndex === -1) {
      return { success: false, message: 'Original patient record not found.' };
    }

    const originalPatient = allPatients[originalPatientIndex];

    // Determine highest token number among all patients to generate the next unique token
    let maxTokenNum = 30; // base fallback
    allPatients.forEach((p) => {
      const num = parseInt(p.token.replace(/\D/g, ''), 10);
      if (!isNaN(num) && num > maxTokenNum) {
        maxTokenNum = num;
      }
    });

    const nextToken = formatTokenNumber(maxTokenNum + 1);

    // Create the new rescheduled patient record
    const newPatient: Patient = {
      id: generateId('pat'),
      name: originalPatient.name,
      age: originalPatient.age,
      phone: originalPatient.phone,
      department: originalPatient.department,
      token: nextToken,
      trackingId: originalPatient.trackingId, // allow patient to keep tracking or link
      status: 'WAITING',
      createdAt: new Date().toISOString(),
      queuePosition: 0,
      alertStage: 0,
      estimatedWait: 'Scheduled for future slot',
      estimatedWaitMinutes: { min: 0, max: 0, avg: 0 },
      confidence: 'MODERATE',
      originalToken: originalPatient.token,
      notes: `Rescheduled from ${originalPatient.token} for ${req.requestedDate}`,
    };

    // Update old patient status
    allPatients[originalPatientIndex] = {
      ...originalPatient,
      status: 'RESCHEDULED',
      notes: `Rescheduled to ${nextToken} on ${req.requestedDate}`,
    };

    // Update request record
    requests[reqIndex] = {
      ...req,
      status: 'APPROVED',
      reviewedAt: new Date().toISOString(),
      newGeneratedToken: nextToken,
    };

    storageService.saveRequests(requests);

    storageService.addEvent({
      patientId: originalPatient.id,
      token: originalPatient.token,
      type: 'RESCHEDULE_APPROVED',
      description: `Nurse approved reschedule request for ${req.requestedDate}. New token ${nextToken} generated.`,
    });

    return {
      success: true,
      newPatient,
      message: `Reschedule approved. New token ${nextToken} assigned for ${req.requestedDate}.`,
    };
  },

  /**
   * Nurse rejects reschedule request
   */
  rejectRequest(requestId: string): { success: boolean; message: string } {
    const requests = storageService.loadRequests();
    const reqIndex = requests.findIndex((r) => r.id === requestId);
    if (reqIndex === -1) {
      return { success: false, message: 'Request not found.' };
    }

    const req = requests[reqIndex];
    if (req.status !== 'PENDING') {
      return { success: false, message: 'Request is already processed.' };
    }

    requests[reqIndex] = {
      ...req,
      status: 'REJECTED',
      reviewedAt: new Date().toISOString(),
    };

    storageService.saveRequests(requests);

    storageService.addEvent({
      patientId: req.patientId,
      token: req.token,
      type: 'RESCHEDULE_REJECTED',
      description: `Nurse rejected reschedule request for token ${req.token}.`,
    });

    return { success: true, message: 'Reschedule request rejected.' };
  },
};

