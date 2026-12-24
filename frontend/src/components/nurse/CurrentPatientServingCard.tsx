import React, { useState } from 'react';
import { useQueue } from '../../context/QueueContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { CountdownTimer } from '../common/CountdownTimer';
import {
  UserCheck,
  Stethoscope,
  Volume2,
  Clock,
  Phone,
  User,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const CurrentPatientServingCard: React.FC = () => {
  const {
    currentServingPatient,
    currentCalledPatient,
    callNext,
    markArrived,
    startService,
    completeConsultation,
    markMissed,
    waitingCount,
  } = useQueue();

  const [customDuration, setCustomDuration] = useState<number>(8);
  const [showDurationModal, setShowDurationModal] = useState<boolean>(false);

  // 1. A patient is currently in consultation
  if (currentServingPatient) {
    return (
      <Card
        className="border-emerald-200 bg-gradient-to-br from-emerald-50/40 via-white to-white shadow-sm"
        padding="md"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shadow-xs">
              {currentServingPatient.token}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  {currentServingPatient.name}
                </h3>
                <StatusBadge status="SERVING" pulse />
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                <span>{currentServingPatient.department}</span>
                <span>•</span>
                <span>Age: {currentServingPatient.age}</span>
                <span>•</span>
                <span className="font-mono">{currentServingPatient.phone}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="success"
              size="lg"
              icon={<CheckCircle2 className="w-5 h-5" />}
              onClick={() => completeConsultation(currentServingPatient.id, customDuration)}
            >
              Complete Consultation
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Consultation in progress with doctor.</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">Duration to record:</span>
            <div className="flex items-center gap-1">
              {[5, 8, 10, 12].map((dur) => (
                <button
                  key={dur}
                  onClick={() => setCustomDuration(dur)}
                  className={`px-2 py-0.5 rounded text-xs font-semibold border transition-colors ${
                    customDuration === dur
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {dur}m
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // 2. A patient is CALLED or in GRACE PERIOD
  if (currentCalledPatient) {
    const isArrived = currentCalledPatient.status === 'ARRIVED';

    return (
      <Card
        className="border-amber-300 bg-gradient-to-br from-amber-50/50 via-white to-white shadow-sm"
        padding="md"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xl shadow-xs">
              {currentCalledPatient.token}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  {currentCalledPatient.name}
                </h3>
                <StatusBadge status={currentCalledPatient.status} pulse />
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                <span>{currentCalledPatient.department}</span>
                <span>•</span>
                <span>Age: {currentCalledPatient.age}</span>
                <span>•</span>
                <span className="font-mono">{currentCalledPatient.phone}</span>
              </p>
            </div>
          </div>

          {/* Grace Timer */}
          {currentCalledPatient.graceExpiresAt && !isArrived && (
            <div className="flex items-center gap-3 bg-amber-100/70 border border-amber-300 px-4 py-2 rounded-xl">
              <Clock className="w-5 h-5 text-amber-700 animate-spin" />
              <div>
                <p className="text-[10px] uppercase font-bold text-amber-800 tracking-wider">
                  Grace Countdown
                </p>
                <div className="text-xl">
                  <CountdownTimer
                    targetIso={currentCalledPatient.graceExpiresAt}
                    onExpire={() => markMissed(currentCalledPatient.id)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {!isArrived && (
              <Button
                variant="primary"
                size="md"
                icon={<UserCheck className="w-4 h-4" />}
                onClick={() => markArrived(currentCalledPatient.id)}
              >
                Patient Arrived
              </Button>
            )}

            <Button
              variant="success"
              size="md"
              icon={<Stethoscope className="w-4 h-4" />}
              onClick={() => startService(currentCalledPatient.id)}
            >
              Start Service
            </Button>

            {!isArrived && (
              <Button
                variant="danger"
                size="md"
                onClick={() => markMissed(currentCalledPatient.id)}
              >
                Mark Missed
              </Button>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-amber-900 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200/60">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isArrived
                ? 'Patient has confirmed arrival at desk. Ready to start doctor consultation.'
                : 'Grace period is ticking (5:00). If timer expires without arrival, status becomes MISSED.'}
            </span>
          </div>
        </div>
      </Card>
    );
  }

  // 3. Station is idle — Call next
  return (
    <Card className="border-slate-200 bg-white" padding="md">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-brand-600" />
            Doctor Consultation Station Idle
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {waitingCount > 0
              ? `${waitingCount} patients are waiting in the queue. Click Call Next to call token into room.`
              : 'The outpatient queue is currently empty. Register a patient to begin.'}
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          icon={<Volume2 className="w-5 h-5" />}
          disabled={waitingCount === 0}
          onClick={callNext}
          className="w-full sm:w-auto shadow-md"
        >
          CALL NEXT PATIENT
        </Button>
      </div>
    </Card>
  );
};

