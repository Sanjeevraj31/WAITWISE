import React from 'react';
import { Patient, QueueConfiguration } from '../../../../database/types/queue';
import { StatusBadge } from '../common/StatusBadge';
import { CountdownTimer } from '../common/CountdownTimer';
import {
  Clock,
  Users,
  ShieldCheck,
  Activity,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface PatientTokenCardProps {
  patient: Patient;
  currentServingToken?: string;
  config: QueueConfiguration;
  lastUpdated: string;
}

export const PatientTokenCard: React.FC<PatientTokenCardProps> = ({
  patient,
  currentServingToken = 'None',
  config,
  lastUpdated,
}) => {
  const isCalled = patient.status === 'CALLED' || patient.status === 'GRACE_PERIOD';
  const isServing = patient.status === 'SERVING';
  const isPaused = config.queueStatus === 'PAUSED';

  // Calculate patients ahead
  const patientsAhead = isServing
    ? 0
    : isCalled
    ? 0
    : Math.max(0, patient.queuePosition);

  // Confidence badge color
  const confidenceColor = {
    HIGH: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    MODERATE: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW: 'bg-slate-100 text-slate-600 border-slate-200',
  }[patient.confidence || 'LOW'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Top Banner if Called or Paused */}
      {isPaused && (
        <div className="bg-amber-500 text-white px-5 py-2.5 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Queue temporarily paused by clinic staff.</span>
          </div>
          <span className="text-[11px] opacity-90">ETA will recalculate upon resume</span>
        </div>
      )}

      {isCalled && patient.graceExpiresAt && (
        <div className="bg-rose-600 text-white px-5 py-3 text-xs font-bold flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>YOUR TURN HAS BEEN CALLED! REPORT TO ROOM</span>
          </div>
          <div className="font-mono text-sm bg-black/20 px-2 py-0.5 rounded">
            Grace: <CountdownTimer targetIso={patient.graceExpiresAt} />
          </div>
        </div>
      )}

      {/* Main Token Display Header */}
      <div className="p-6 text-center border-b border-slate-100 bg-gradient-to-b from-brand-50/40 via-white to-white">
        <div className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-100 mb-2">
          Your Token
        </div>
        <div className="text-5xl sm:text-6xl font-black font-mono tracking-tight text-slate-900 mb-2">
          {patient.token}
        </div>
        <div className="flex items-center justify-center gap-2">
          <StatusBadge status={patient.status} size="lg" pulse />
          <span className="text-xs text-slate-500">
            • {patient.department}
          </span>
        </div>
      </div>

      {/* Live Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 border-b border-slate-100">
        {/* Currently Serving */}
        <div className="p-4 text-center">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Serving Now
          </span>
          <div className="text-2xl font-black font-mono text-slate-900 mt-1">
            {currentServingToken}
          </div>
        </div>

        {/* Patients Ahead */}
        <div className="p-4 text-center">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            Patients Ahead
          </span>
          <div className="text-2xl font-black font-mono text-slate-900 mt-1">
            {patientsAhead}
          </div>
        </div>

        {/* Estimated Wait */}
        <div className="p-4 text-center col-span-2 sm:col-span-1 bg-brand-50/20">
          <span className="text-[11px] uppercase font-bold text-brand-700 tracking-wider flex items-center justify-center gap-1">
            <Clock className="w-3.5 h-3.5 text-brand-600" />
            Estimated Wait
          </span>
          <div className="text-lg sm:text-xl font-bold font-mono text-brand-900 mt-1">
            {isPaused ? 'Paused' : patient.estimatedWait}
          </div>
        </div>

        {/* Confidence */}
        <div className="p-4 text-center col-span-2 sm:col-span-1">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            Confidence
          </span>
          <div className="mt-1.5">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase ${confidenceColor}`}
            >
              {patient.confidence || 'Moderate'}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-5 py-3 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-teal-600" />
          <span>
            Queue Status: <strong className="text-slate-700 uppercase">{config.queueStatus}</strong>
          </span>
        </div>
        <div className="text-[11px] font-mono text-slate-400">
          Last updated: {lastUpdated}
        </div>
      </div>
    </div>
  );
};

