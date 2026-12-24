import React, { useState } from 'react';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { QueueTable } from '../../components/nurse/QueueTable';
import { CurrentPatientServingCard } from '../../components/nurse/CurrentPatientServingCard';
import { Button } from '../../components/common/Button';
import {
  Volume2,
  Users,
  Eye,
  Filter,
} from 'lucide-react';

export const NurseQueuePage: React.FC = () => {
  const {
    patients,
    callNext,
    waitingCount,
    currentCalledPatient,
  } = useQueue();

  const [showCompleted, setShowCompleted] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title="Live Queue Management"
          subtitle="Real-time outpatient sequencing, grace-period controls, and patient triage"
          action={
            <Button
              variant="primary"
              size="md"
              icon={<Volume2 className="w-4 h-4" />}
              disabled={waitingCount === 0 || Boolean(currentCalledPatient)}
              onClick={callNext}
            >
              CALL NEXT PATIENT
            </Button>
          }
        />

        <main className="p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Active Call / Grace Period / Consultation Bar */}
          <CurrentPatientServingCard />

          {/* Queue Filter & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-600" />
              <span className="text-sm font-bold text-slate-800">
                Outpatient Queue:
              </span>
              <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-mono font-bold">
                {waitingCount} waiting
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCompleted(!showCompleted)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 ${
                  showCompleted
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{showCompleted ? 'Showing All (Including Completed)' : 'Active Queue Only'}</span>
              </button>
            </div>
          </div>

          {/* Full Queue Table */}
          <QueueTable patients={patients} showCompleted={showCompleted} />
        </main>
      </div>
    </div>
  );
};

