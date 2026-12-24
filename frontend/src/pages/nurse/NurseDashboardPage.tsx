import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { SummaryCards } from '../../components/nurse/SummaryCards';
import { CurrentPatientServingCard } from '../../components/nurse/CurrentPatientServingCard';
import { QueueTable } from '../../components/nurse/QueueTable';
import { NurseConfigModal } from '../../components/nurse/NurseConfigModal';
import { Button } from '../../components/common/Button';
import { formatTime } from '../../utils/formatters';
import {
  UserPlus,
  Users,
  CalendarClock,
  Pause,
  Play,
  ArrowRight,
  Activity,
  History,
} from 'lucide-react';

export const NurseDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    patients,
    events,
    config,
    pauseQueue,
    resumeQueue,
  } = useQueue();

  const [isConfigOpen, setIsConfigOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <NurseSidebar onOpenConfig={() => setIsConfigOpen(true)} />

      {/* Main Body */}
      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title="Nurse Station Dashboard"
          subtitle="Real-time outpatient queue orchestration & waiting-time intelligence"
          action={
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={<UserPlus className="w-4 h-4" />}
                onClick={() => navigate('/nurse/register')}
              >
                Register Patient
              </Button>
            </div>
          }
        />

        <main className="p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Summary Cards */}
          <SummaryCards />

          {/* Quick Actions Row */}
          <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">
              Quick Actions:
            </span>
            <Button
              variant="outline"
              size="sm"
              icon={<UserPlus className="w-3.5 h-3.5" />}
              onClick={() => navigate('/nurse/register')}
            >
              Register Patient
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Users className="w-3.5 h-3.5" />}
              onClick={() => navigate('/nurse/queue')}
            >
              View Full Queue
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<CalendarClock className="w-3.5 h-3.5" />}
              onClick={() => navigate('/nurse/requests')}
            >
              Reschedule Requests
            </Button>
            {config.queueStatus === 'ACTIVE' ? (
              <Button
                variant="warning"
                size="sm"
                icon={<Pause className="w-3.5 h-3.5" />}
                onClick={pauseQueue}
              >
                Pause Queue
              </Button>
            ) : (
              <Button
                variant="success"
                size="sm"
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={resumeQueue}
              >
                Resume Queue
              </Button>
            )}
          </div>

          {/* Current Serving & Consultation Station */}
          <CurrentPatientServingCard />

          {/* Active Queue Table Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Active Queue Line
                </h3>
                <p className="text-xs text-slate-500">
                  Patients currently waiting, called, or in consultation
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => navigate('/nurse/queue')}
              >
                Manage Queue Screen
              </Button>
            </div>

            <QueueTable patients={patients} showCompleted={false} />
          </div>

          {/* Recent Queue Events Log */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-brand-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Live Queue Event Audit Log
                </h4>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                Last {Math.min(events.length, 6)} actions
              </span>
            </div>

            <div className="space-y-2">
              {events.slice(0, 6).map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-start justify-between gap-4 text-xs py-1.5 border-b border-slate-50 last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
                    <span className="font-semibold text-slate-800">
                      {evt.type.replace(/_/g, ' ')}:
                    </span>
                    <span className="text-slate-600">{evt.description}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono shrink-0">
                    {formatTime(evt.timestamp)}
                  </span>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-xs text-slate-400 py-2">No recent queue events.</p>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Config Modal */}
      <NurseConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
      />
    </div>
  );
};

