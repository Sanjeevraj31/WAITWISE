import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Patient } from '../../../../database/types/queue';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { CountdownTimer } from '../common/CountdownTimer';
import { useQueue } from '../../context/QueueContext';
import {
  Volume2,
  UserCheck,
  Stethoscope,
  CheckCircle2,
  RotateCw,
  Eye,
  Calendar,
  ExternalLink,
} from 'lucide-react';

interface QueueTableProps {
  patients: Patient[];
  showCompleted?: boolean;
}

export const QueueTable: React.FC<QueueTableProps> = ({
  patients,
  showCompleted = false,
}) => {
  const navigate = useNavigate();
  const {
    callNext,
    markArrived,
    startService,
    completeConsultation,
    markMissed,
    requeuePatient,
    currentServingPatient,
    currentCalledPatient,
  } = useQueue();

  const filteredPatients = patients.filter((p) => {
    if (!showCompleted) {
      return (
        p.status !== 'COMPLETED' &&
        p.status !== 'CANCELLED' &&
        p.status !== 'RESCHEDULED'
      );
    }
    return true;
  });

  if (filteredPatients.length === 0) {
    return (
      <div className="py-12 text-center bg-white rounded-xl border border-slate-200">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
          <Calendar className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-800">No Patients in Active Queue</h4>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          All tokens have either completed consultation or no patients have registered yet today.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
              <th className="py-3 px-4">Token</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4 text-center">Position</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Estimated Wait</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {filteredPatients.map((patient) => {
              const isServing = patient.status === 'SERVING';
              const isCalled = patient.status === 'CALLED' || patient.status === 'GRACE_PERIOD';
              const isArrived = patient.status === 'ARRIVED';
              const isWaiting = patient.status === 'WAITING' || patient.status === 'COMING';
              const isMissed = patient.status === 'MISSED';

              return (
                <tr
                  key={patient.id}
                  className={`hover:bg-slate-50/80 transition-colors ${
                    isServing
                      ? 'bg-emerald-50/30 font-semibold'
                      : isCalled
                      ? 'bg-amber-50/40 font-semibold'
                      : ''
                  }`}
                >
                  {/* Token */}
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span className="text-sm bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                        {patient.token}
                      </span>
                      {patient.originalToken && (
                        <span className="text-[10px] text-slate-400 font-normal">
                          (ex {patient.originalToken})
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Patient Name & Details */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-800">
                        {patient.name}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5 font-normal">
                        <span>{patient.department}</span>
                        <span>•</span>
                        <span>{patient.age}y</span>
                      </span>
                    </div>
                  </td>

                  {/* Position */}
                  <td className="py-3.5 px-4 text-center font-mono">
                    {patient.queuePosition > 0 ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">
                        {patient.queuePosition}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={patient.status} size="sm" />
                      {isCalled && patient.graceExpiresAt && (
                        <div className="text-[11px] bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded font-mono text-rose-700">
                          <CountdownTimer
                            targetIso={patient.graceExpiresAt}
                            onExpire={() => markMissed(patient.id)}
                          />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* ETA */}
                  <td className="py-3.5 px-4">
                    <span className="text-slate-600 font-medium text-xs">
                      {patient.estimatedWait}
                    </span>
                    {patient.confidence && isWaiting && (
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Confidence: {patient.confidence}
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* WAITING / COMING */}
                      {isWaiting && (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<Volume2 className="w-3.5 h-3.5" />}
                            disabled={Boolean(currentCalledPatient)}
                            onClick={() => {
                              // If this is next, call it
                              callNext();
                            }}
                          >
                            Call
                          </Button>
                        </>
                      )}

                      {/* CALLED / GRACE_PERIOD */}
                      {isCalled && (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<UserCheck className="w-3.5 h-3.5" />}
                            onClick={() => markArrived(patient.id)}
                          >
                            Arrived
                          </Button>
                          <Button
                            variant="success"
                            size="sm"
                            icon={<Stethoscope className="w-3.5 h-3.5" />}
                            onClick={() => startService(patient.id)}
                          >
                            Start
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => markMissed(patient.id)}
                          >
                            Missed
                          </Button>
                        </>
                      )}

                      {/* ARRIVED */}
                      {isArrived && (
                        <Button
                          variant="success"
                          size="sm"
                          icon={<Stethoscope className="w-3.5 h-3.5" />}
                          onClick={() => startService(patient.id)}
                        >
                          Start Service
                        </Button>
                      )}

                      {/* SERVING */}
                      {isServing && (
                        <Button
                          variant="success"
                          size="sm"
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() => completeConsultation(patient.id)}
                        >
                          Complete
                        </Button>
                      )}

                      {/* MISSED */}
                      {isMissed && (
                        <Button
                          variant="warning"
                          size="sm"
                          icon={<RotateCw className="w-3.5 h-3.5" />}
                          onClick={() => requeuePatient(patient.id)}
                        >
                          Requeue
                        </Button>
                      )}

                      {/* Patient Details Link */}
                      <button
                        title="View Patient Record"
                        onClick={() => navigate(`/nurse/patients/${patient.id}`)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Open Live Patient Tracking in new tab */}
                      <button
                        title="Open Patient Tracking Page"
                        onClick={() => window.open(`/track/${patient.trackingId}`, '_blank')}
                        className="p-1.5 text-brand-500 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

