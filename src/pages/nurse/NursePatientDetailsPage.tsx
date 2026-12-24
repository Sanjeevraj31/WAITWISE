import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { Card } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { formatDateTime, formatTime, maskPhone } from '../../utils/formatters';
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Clock,
  User,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  History,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

export const NursePatientDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getPatientById,
    events,
    consultations,
    requeuePatient,
    showToast,
  } = useQueue();

  const [copied, setCopied] = useState(false);

  const patient = getPatientById(id || '');

  if (!patient) {
    return (
      <div className="min-h-screen bg-slate-50 flex">
        <NurseSidebar />
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="text-center max-w-md">
            <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">Patient not found</h2>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              The requested patient ID does not exist in the active queue database.
            </p>
            <Button variant="primary" onClick={() => navigate('/nurse/queue')}>
              Return to Queue
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Filter events related to this patient or token
  const patientEvents = events.filter(
    (e) => e.patientId === patient.id || (e.token && e.token === patient.token)
  );

  // Filter consultations for this patient
  const patientConsultation = consultations.find((c) => c.patientId === patient.id);

  const trackingUrl = `${window.location.origin}/track/${patient.trackingId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(trackingUrl).then(() => {
      setCopied(true);
      showToast('Tracking link copied!', 'success');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title={`Patient Record: ${patient.name}`}
          subtitle={`Token ${patient.token} • ${patient.department}`}
          action={
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate('/nurse/queue')}
            >
              Back to Queue
            </Button>
          }
        />

        <main className="p-6 max-w-5xl w-full mx-auto space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-brand-600 text-white font-black font-mono text-2xl flex items-center justify-center shadow-xs">
                {patient.token}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    {patient.name}
                  </h2>
                  <StatusBadge status={patient.status} size="md" pulse />
                </div>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                  <span>{patient.department}</span>
                  <span>•</span>
                  <span>Age: {patient.age}</span>
                  <span>•</span>
                  <span className="font-mono">{patient.phone}</span>
                </p>
                {patient.originalToken && (
                  <p className="text-[11px] text-amber-700 font-semibold mt-1">
                    Originally registered as token: {patient.originalToken}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant={copied ? 'success' : 'outline'}
                size="sm"
                icon={copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                onClick={handleCopyLink}
              >
                {copied ? 'Copied' : 'Copy Tracking Link'}
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={<ExternalLink className="w-4 h-4" />}
                onClick={() => window.open(trackingUrl, '_blank')}
              >
                Open Patient Tracker
              </Button>

              {patient.status === 'MISSED' && (
                <Button
                  variant="warning"
                  size="sm"
                  icon={<RotateCw className="w-4 h-4" />}
                  onClick={() => requeuePatient(patient.id)}
                >
                  Requeue
                </Button>
              )}
            </div>
          </div>

          {/* Key Queue Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card padding="sm" className="text-center">
              <span className="text-[11px] uppercase font-bold text-slate-400">
                Queue Position
              </span>
              <div className="text-2xl font-black font-mono text-slate-900 mt-1">
                {patient.queuePosition > 0 ? `#${patient.queuePosition}` : '—'}
              </div>
            </Card>

            <Card padding="sm" className="text-center">
              <span className="text-[11px] uppercase font-bold text-slate-400">
                Estimated Wait
              </span>
              <div className="text-base font-bold font-mono text-brand-700 mt-1">
                {patient.estimatedWait}
              </div>
            </Card>

            <Card padding="sm" className="text-center">
              <span className="text-[11px] uppercase font-bold text-slate-400">
                Prediction Confidence
              </span>
              <div className="text-sm font-bold uppercase text-slate-700 mt-1">
                {patient.confidence || 'LOW'}
              </div>
            </Card>

            <Card padding="sm" className="text-center">
              <span className="text-[11px] uppercase font-bold text-slate-400">
                Alert Stage
              </span>
              <div className="text-sm font-bold uppercase text-amber-700 mt-1">
                Stage {patient.alertStage}
              </div>
            </Card>
          </div>

          {/* Timestamps & Technical Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card title="Session Timestamps">
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500 font-medium">Token Registered</dt>
                  <dd className="font-mono text-slate-800 font-semibold">
                    {formatDateTime(patient.createdAt)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500 font-medium">Called to Room</dt>
                  <dd className="font-mono text-slate-800">
                    {formatDateTime(patient.calledAt)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500 font-medium">Arrival Confirmed</dt>
                  <dd className="font-mono text-slate-800">
                    {formatDateTime(patient.arrivedAt)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500 font-medium">Consultation Started</dt>
                  <dd className="font-mono text-slate-800">
                    {formatDateTime(patient.servedAt)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-500 font-medium">Completed At</dt>
                  <dd className="font-mono text-slate-800">
                    {formatDateTime(patient.completedAt)}
                  </dd>
                </div>
                {patientConsultation && (
                  <div className="py-2.5 flex justify-between bg-emerald-50/50 px-2 rounded">
                    <dt className="text-emerald-800 font-bold">Recorded Duration</dt>
                    <dd className="font-mono text-emerald-900 font-bold">
                      {patientConsultation.durationMinutes} minutes
                    </dd>
                  </div>
                )}
              </dl>
            </Card>

            {/* Event Audit Trail for this Patient */}
            <Card title="Patient Event Timeline" subtitle="Immutable state transition audit trail">
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {patientEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-start gap-2.5 text-xs pb-2 border-b border-slate-50 last:border-0"
                  >
                    <span className="w-2 h-2 rounded-full bg-brand-500 mt-1 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-slate-800">
                        {evt.type.replace(/_/g, ' ')}
                      </div>
                      <p className="text-slate-600 text-[11px] mt-0.5">
                        {evt.description}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {formatTime(evt.timestamp)}
                    </span>
                  </div>
                ))}
                {patientEvents.length === 0 && (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No specific events logged for this token yet.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

