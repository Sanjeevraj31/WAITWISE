import { Consultation, ConfidenceLevel, PredictionResult } from '../../database/types/queue';

// Reasonable clinic fallback values when < 3 completed consultations exist
const FALLBACK_MEAN = 8.0;
const FALLBACK_STD_DEV = 2.5;

export const predictionService = {
  /**
   * Calculate mean consultation duration from historical completed consultations
   */
  calculateMean(durations: number[]): number {
    if (!durations || durations.length === 0) return FALLBACK_MEAN;
    const sum = durations.reduce((acc, val) => acc + val, 0);
    return sum / durations.length;
  },

  /**
   * Calculate population standard deviation
   */
  calculateStandardDeviation(durations: number[], mean: number): number {
    if (!durations || durations.length < 2) return FALLBACK_STD_DEV;
    const variance =
      durations.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
      durations.length;
    return Math.sqrt(variance);
  },

  /**
   * Calculate coefficient of variation (CV) and confidence level
   * Rule:
   * - If < 3 samples: LOW confidence
   * - If CV < 0.20: HIGH confidence
   * - If CV between 0.20 and 0.40: MODERATE confidence
   * - If CV > 0.40: LOW confidence
   */
  calculateConfidence(
    sampleCount: number,
    mean: number,
    stdDev: number
  ): { confidence: ConfidenceLevel; cv: number } {
    if (sampleCount < 3 || mean <= 0) {
      return { confidence: 'LOW', cv: mean > 0 ? stdDev / mean : 0.5 };
    }

    const cv = stdDev / mean;

    if (cv < 0.20) {
      return { confidence: 'HIGH', cv };
    } else if (cv <= 0.40) {
      return { confidence: 'MODERATE', cv };
    } else {
      return { confidence: 'LOW', cv };
    }
  },

  /**
   * Calculate waiting range using formula:
   * Estimated Wait = n * μ ± sqrt(n) * σ
   */
  calculateWaitingRange(
    patientsAhead: number,
    consultations: Consultation[]
  ): PredictionResult {
    // Extract recent consultation durations (e.g., up to last 15 completed)
    const recentDurations = consultations
      .map((c) => c.durationMinutes)
      .filter((d) => typeof d === 'number' && d > 0)
      .slice(-15);

    const sampleCount = recentDurations.length;
    const mean =
      sampleCount >= 1
        ? this.calculateMean(recentDurations)
        : FALLBACK_MEAN;

    const stdDev =
      sampleCount >= 2
        ? this.calculateStandardDeviation(recentDurations, mean)
        : FALLBACK_STD_DEV;

    const { confidence, cv } = this.calculateConfidence(sampleCount, mean, stdDev);

    if (patientsAhead <= 0) {
      return {
        patientsAhead: 0,
        meanDuration: Math.round(mean * 10) / 10,
        stdDevDuration: Math.round(stdDev * 10) / 10,
        estimatedMinMinutes: 0,
        estimatedMaxMinutes: 2,
        estimatedDisplay: '< 2 minutes (Next in line)',
        confidence: sampleCount < 3 ? 'LOW' : confidence,
        cv: Math.round(cv * 100) / 100,
        sampleCount,
      };
    }

    // Formula: n * μ ± sqrt(n) * σ
    const n = patientsAhead;
    const center = n * mean;
    const margin = Math.sqrt(n) * stdDev;

    // Round to sensible integer minutes
    let minMinutes = Math.max(1, Math.round(center - margin));
    let maxMinutes = Math.max(minMinutes + 2, Math.round(center + margin));

    // For 1 patient ahead, e.g. 5-10 minutes
    if (n === 1) {
      minMinutes = Math.max(1, Math.round(mean - stdDev));
      maxMinutes = Math.max(minMinutes + 3, Math.round(mean + stdDev));
    }

    const estimatedDisplay = `${minMinutes}–${maxMinutes} minutes`;

    return {
      patientsAhead,
      meanDuration: Math.round(mean * 10) / 10,
      stdDevDuration: Math.round(stdDev * 10) / 10,
      estimatedMinMinutes: minMinutes,
      estimatedMaxMinutes: maxMinutes,
      estimatedDisplay,
      confidence,
      cv: Math.round(cv * 100) / 100,
      sampleCount,
    };
  },

  /**
   * Generates a context-aware human-readable reason for ETA changes
   */
  generateChangeReason(actionType: string, details?: { faster?: boolean; requeuedToken?: string; count?: number }): string {
    switch (actionType) {
      case 'CONSULTATION_FAST':
        return 'Recent consultations finished faster than expected, reducing your wait time.';
      case 'CONSULTATION_SLOW':
        return 'The current consultation is taking slightly longer than expected.';
      case 'CONSULTATION_COMPLETED':
        return 'A patient finished consultation; remaining wait times were recalculated.';
      case 'PATIENT_REGISTERED':
        return 'A new patient joined the clinic queue.';
      case 'PATIENT_REQUEUED':
        return details?.requeuedToken
          ? `Queue position updated after token ${details.requeuedToken} was requeued.`
          : 'Your queue position changed after an earlier patient was requeued.';
      case 'QUEUE_PAUSED':
        return 'The queue was temporarily paused by clinic staff.';
      case 'QUEUE_RESUMED':
        return 'The queue resumed active service; ETA has been refreshed.';
      case 'TOKEN_CALLED':
        return 'Next patient called into doctor consultation.';
      case 'PATIENT_RESCHEDULED':
        return 'A patient rescheduled their visit, advancing the queue.';
      default:
        return 'Waiting time updated based on current queue pace.';
    }
  },
};

