import { AlertStage, PatientStatus } from '../../database/types/queue';

export interface AlertInfo {
  stage: AlertStage;
  title: string;
  message: string;
  badgeText: string;
  badgeColor: 'gray' | 'blue' | 'amber' | 'emerald' | 'rose';
  requiresResponse: boolean;
  priority: 'normal' | 'notice' | 'warning' | 'urgent';
}

export const alertService = {
  /**
   * Determine alert stage based on patients ahead and current status
   */
  calculateAlertStage(patientsAhead: number, status: PatientStatus): AlertStage {
    if (status === 'COMPLETED' || status === 'CANCELLED' || status === 'MISSED' || status === 'RESCHEDULED') {
      return 0;
    }

    if (status === 'SERVING' || status === 'CALLED' || status === 'GRACE_PERIOD') {
      return 3;
    }

    // Active line:
    if (patientsAhead <= 1) {
      return 3;
    } else if (patientsAhead <= 3) {
      return 2;
    } else if (patientsAhead <= 5) {
      return 1;
    } else {
      return 0;
    }
  },

  /**
   * Get display information and guidance for the alert stage
   */
  getAlertInfo(stage: AlertStage, status: PatientStatus, patientsAhead: number): AlertInfo {
    if (status === 'CALLED' || status === 'GRACE_PERIOD') {
      return {
        stage: 3,
        title: 'TOKEN CALLED — PROCEED NOW',
        message: 'Your token has been called! Please report to the consultation desk immediately. Grace period is active.',
        badgeText: 'Called to Room',
        badgeColor: 'rose',
        requiresResponse: false,
        priority: 'urgent',
      };
    }

    if (status === 'SERVING') {
      return {
        stage: 3,
        title: 'IN CONSULTATION',
        message: 'You are currently being attended to by the doctor.',
        badgeText: 'Serving Now',
        badgeColor: 'emerald',
        requiresResponse: false,
        priority: 'normal',
      };
    }

    if (status === 'COMING') {
      return {
        stage: 3,
        title: 'ATTENDANCE CONFIRMED',
        message: 'Thank you! Your arrival is confirmed. Please remain nearby the clinic waiting area.',
        badgeText: 'Coming Confirmed',
        badgeColor: 'emerald',
        requiresResponse: false,
        priority: 'notice',
      };
    }

    if (status === 'MISSED') {
      return {
        stage: 0,
        title: 'TOKEN MISSED',
        message: 'Your token was called and the 5-minute grace period elapsed without arrival. You may request to be requeued or rescheduled.',
        badgeText: 'Missed Turn',
        badgeColor: 'rose',
        requiresResponse: false,
        priority: 'warning',
      };
    }

    if (status === 'RESCHEDULE_REQUESTED') {
      return {
        stage: 0,
        title: 'RESCHEDULE REQUEST SUBMITTED',
        message: 'Your request for a future date has been submitted and is pending review by the nursing staff.',
        badgeText: 'Reschedule Pending',
        badgeColor: 'amber',
        requiresResponse: false,
        priority: 'notice',
      };
    }

    switch (stage) {
      case 3:
        return {
          stage: 3,
          title: 'ALERT 3 — IMMEDIATE PREPARATION',
          message: 'Your turn is approaching very soon! Please confirm your attendance so clinic staff know you are on your way.',
          badgeText: 'Next Up Soon',
          badgeColor: 'amber',
          requiresResponse: true,
          priority: 'warning',
        };

      case 2:
        return {
          stage: 2,
          title: 'ALERT 2 — PREPARE TO TRAVEL',
          message: 'Your turn is getting closer. Please prepare to travel to the clinic so you arrive comfortably.',
          badgeText: 'Getting Closer',
          badgeColor: 'blue',
          requiresResponse: false,
          priority: 'notice',
        };

      case 1:
        return {
          stage: 1,
          title: 'ALERT 1 — TURN APPROACHING',
          message: 'Your turn is approaching. Please keep an eye on your live estimated waiting time.',
          badgeText: 'Approaching',
          badgeColor: 'blue',
          requiresResponse: false,
          priority: 'normal',
        };

      case 0:
      default:
        return {
          stage: 0,
          title: 'NORMAL QUEUE TRACKING',
          message: `${patientsAhead} patient${patientsAhead === 1 ? '' : 's'} ahead of you in the queue. You can relax remotely.`,
          badgeText: 'Waiting in Queue',
          badgeColor: 'gray',
          requiresResponse: false,
          priority: 'normal',
        };
    }
  },
};

