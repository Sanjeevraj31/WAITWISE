import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueue } from '../../context/QueueContext';
import { PatientTokenCard } from '../../components/patient/PatientTokenCard';
import { AlertCard } from '../../components/patient/AlertCard';
import { WhatChangedCard } from '../../components/patient/WhatChangedCard';
import { RescheduleModal } from '../../components/patient/RescheduleModal';
import { Button } from '../../components/common/Button';
import { formatTime } from '../../utils/formatters';
import {
  ShieldAlert,
  ArrowLeft,
  RefreshCw,
  Info,
  MapPin,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

export const PatientTrackingPage: React.FC = () => {
  const { trackingId } = useParams<{ trackingId: string }>();
  const navigate = useNavigate();
  const {
    getPatientByTrackingId,
    currentServingPatient,
    config,
    changeReason,
    confirmComing,
    refresh,
  } = useQueue();

  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [isRescheduleOpen, setIsRescheduleOpen] = useState<boolean>(false);

  // Update clock on tick or change
  useEffect(() => {
    const updateTime = () => {
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 3000);
    return () => clearInterval(interval);
  }, []);

  const patient = getPatientByTrackingId(trackingId || '');

  // Invalid or not found tracking ID
  if (!patient) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-brand-100">
        <header className="bg-white border-b border-slate-200/90 py-4 px-6 text-center">
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            WAITWISE CLINIC TRACKER
          </span>
        </header>

        <main className="max-w-md mx-auto p-6 text-center flex-1 flex flex-col justify-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-200 shadow-xs">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900 mb-2">
            Invalid Tracking Link
          </h2>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            This tracking link is invalid or unavailable. Please scan the QR code printed on your clinic token slip or contact the nursing reception desk.
          </p>
          <div className="space-y-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/')}
              className="w-full"
            >
              Go to Home Page
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/nurse/dashboard')}
              className="w-full"
            >
              Go to Nurse Station
            </Button>
          </div>
        </main>

        <footer className="py-4 text-center text-xs text-slate-400">
          WAITWISE Outpatient Clinic Portal
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col justify-between selection:bg-brand-100 pb-8">
      {/* Mobile-optimized Header */}
      <header className="bg-white border-b border-slate-200/90 py-3.5 px-4 sm:px-6 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-600 text-white font-black text-sm flex items-center justify-center">
              W
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-slate-900">
                WAITWISE
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">
                Live Clinic Tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refresh()}
              title="Refresh Queue"
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors flex items-center gap-1 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5 flex-1">
        {/* Token Card */}
        <PatientTokenCard
          patient={patient}
          currentServingToken={currentServingPatient?.token || 'None'}
          config={config}
          lastUpdated={lastUpdated}
        />

        {/* Progressive Alert Card */}
        <AlertCard
          patient={patient}
          onConfirmComing={() => confirmComing(patient.id)}
          onRequestReschedule={() => setIsRescheduleOpen(true)}
        />

        {/* "What Changed?" Dynamic Calculation Reason */}
        <WhatChangedCard changeReason={changeReason} />

        {/* Patient Guidance & Clinic Notes */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs text-xs text-slate-600 space-y-2.5">
          <div className="flex items-center gap-2 text-slate-800 font-bold">
            <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
            <span>Clinic Attendance Guidance</span>
          </div>
          <ul className="space-y-1.5 pl-5 list-disc text-slate-500 text-[11px] leading-relaxed">
            <li>
              You do not need to stand inside the hospital waiting hall; you may wait in nearby cafes, parking, or outdoor seating.
            </li>
            <li>
              When <strong>Alert 2</strong> appears, begin traveling towards the clinic reception desk.
            </li>
            <li>
              When your token is called, you have a <strong>5-minute grace period</strong> to report directly to the doctor's room.
            </li>
          </ul>
        </div>
      </main>

      {/* Reschedule Modal */}
      <RescheduleModal
        isOpen={isRescheduleOpen}
        onClose={() => setIsRescheduleOpen(false)}
        patient={patient}
      />

      {/* Footer */}
      <footer className="max-w-xl mx-auto px-4 text-center text-xs text-slate-400 pt-4">
        <p>Token ID: {patient.token} • Secure Tracking Session</p>
      </footer>
    </div>
  );
};

