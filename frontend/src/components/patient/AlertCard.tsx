import React from 'react';
import { Patient } from '../../../../database/types/queue';
import { alertService } from '../../../../backend/services/alertService';
import { Button } from '../common/Button';
import {
  Bell,
  Navigation,
  CalendarX,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';

interface AlertCardProps {
  patient: Patient;
  onConfirmComing: () => void;
  onRequestReschedule: () => void;
}

export const AlertCard: React.FC<AlertCardProps> = ({
  patient,
  onConfirmComing,
  onRequestReschedule,
}) => {
  const alertInfo = alertService.getAlertInfo(
    patient.alertStage,
    patient.status,
    patient.queuePosition
  );

  const isConfirmedComing = patient.status === 'COMING';
  const isRescheduleRequested = patient.status === 'RESCHEDULE_REQUESTED';
  const isMissed = patient.status === 'MISSED';
  const isServing = patient.status === 'SERVING';
  const isCalled = patient.status === 'CALLED' || patient.status === 'GRACE_PERIOD';

  // Container styling based on priority
  const styleConfigs = {
    urgent: 'bg-rose-50/60 border-rose-200 text-rose-950',
    warning: 'bg-amber-50/70 border-amber-200 text-amber-950',
    notice: 'bg-blue-50/60 border-blue-200 text-blue-950',
    normal: 'bg-white border-slate-200/90 text-slate-900',
  }[alertInfo.priority];

  const iconColors = {
    urgent: 'text-rose-600 bg-rose-100',
    warning: 'text-amber-600 bg-amber-100',
    notice: 'text-blue-600 bg-blue-100',
    normal: 'text-slate-600 bg-slate-100',
  }[alertInfo.priority];

  return (
    <div className={`rounded-2xl border p-5 shadow-xs transition-all ${styleConfigs}`}>
      <div className="flex items-start gap-3.5">
        <div className={`p-2.5 rounded-xl shrink-0 ${iconColors}`}>
          <Bell className="w-5 h-5" />
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className="text-xs font-black uppercase tracking-wider">
              {alertInfo.title}
            </h4>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-black/5">
              {alertInfo.badgeText}
            </span>
          </div>

          <p className="text-sm font-medium leading-relaxed opacity-90">
            {alertInfo.message}
          </p>

          {/* Action buttons for Alert 3 & Attendance confirmation */}
          {alertInfo.requiresResponse && !isConfirmedComing && !isRescheduleRequested && (
            <div className="mt-4 pt-3 border-t border-black/5 flex flex-wrap items-center gap-3">
              <Button
                variant="success"
                size="md"
                icon={<Navigation className="w-4 h-4" />}
                onClick={onConfirmComing}
                className="shadow-xs"
              >
                I'm Coming
              </Button>
              <Button
                variant="outline"
                size="md"
                icon={<CalendarX className="w-4 h-4 text-slate-500" />}
                onClick={onRequestReschedule}
              >
                I Cannot Attend
              </Button>
            </div>
          )}

          {/* If already confirmed coming */}
          {isConfirmedComing && (
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-100/70 px-3 py-1.5 rounded-lg border border-emerald-200/80">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your attendance has been confirmed to clinic staff.</span>
            </div>
          )}

          {/* If missed, provide quick reschedule option */}
          {isMissed && (
            <div className="mt-3">
              <Button
                variant="primary"
                size="sm"
                icon={<CalendarX className="w-4 h-4" />}
                onClick={onRequestReschedule}
              >
                Request Rescheduling
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

