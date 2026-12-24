import React from 'react';
import { useQueue } from '../../context/QueueContext';
import {
  Users,
  CheckCircle,
  Clock,
  Gauge,
  Activity,
} from 'lucide-react';

export const SummaryCards: React.FC = () => {
  const {
    patients,
    currentServingPatient,
    currentCalledPatient,
    waitingCount,
    completedCount,
    config,
  } = useQueue();

  const totalRegistered = patients.length;
  const currentTokenDisplay =
    currentServingPatient?.token ||
    (currentCalledPatient ? `${currentCalledPatient.token} (Called)` : 'None');

  const cards = [
    {
      title: 'Current Token',
      value: currentTokenDisplay,
      subtitle: currentServingPatient
        ? currentServingPatient.name
        : currentCalledPatient
        ? 'Awaiting Arrival'
        : 'Station Ready',
      icon: <Clock className="w-5 h-5 text-brand-600" />,
      bg: 'bg-brand-50/50',
      border: 'border-brand-200/80',
      textColor: 'text-brand-900',
    },
    {
      title: 'Waiting Patients',
      value: waitingCount.toString(),
      subtitle: `${waitingCount} in line to consult`,
      icon: <Users className="w-5 h-5 text-sky-600" />,
      bg: 'bg-sky-50/50',
      border: 'border-sky-200/80',
      textColor: 'text-sky-900',
    },
    {
      title: 'Completed Today',
      value: completedCount.toString(),
      subtitle: 'Finished consultations',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50/50',
      border: 'border-emerald-200/80',
      textColor: 'text-emerald-900',
    },
    {
      title: 'Queue Status',
      value: config.queueStatus,
      subtitle: config.queueStatus === 'ACTIVE' ? 'Accepting tokens' : 'Flow paused',
      icon: <Activity className="w-5 h-5 text-teal-600" />,
      bg: config.queueStatus === 'ACTIVE' ? 'bg-teal-50/50' : 'bg-amber-50/50',
      border: config.queueStatus === 'ACTIVE' ? 'border-teal-200/80' : 'border-amber-200/80',
      textColor: config.queueStatus === 'ACTIVE' ? 'text-teal-900' : 'text-amber-900',
    },
    {
      title: 'Daily Capacity',
      value: `${totalRegistered} / ${config.dailyCapacity}`,
      subtitle: `${Math.max(0, config.dailyCapacity - totalRegistered)} slots remaining`,
      icon: <Gauge className="w-5 h-5 text-indigo-600" />,
      bg: 'bg-indigo-50/50',
      border: 'border-indigo-200/80',
      textColor: 'text-indigo-900',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={`p-4 rounded-xl border bg-white shadow-xs transition-shadow hover:shadow-sm ${card.border}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {card.title}
            </span>
            <div className={`p-2 rounded-lg ${card.bg}`}>{card.icon}</div>
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${card.textColor}`}>
            {card.value}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            {card.subtitle}
          </p>
        </div>
      ))}
    </div>
  );
};

