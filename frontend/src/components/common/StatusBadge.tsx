import React from 'react';
import { PatientStatus } from '../../../../database/types/queue';

interface StatusBadgeProps {
  status: PatientStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  className = '',
  pulse = false,
}) => {
  const configs: Record<
    PatientStatus,
    { label: string; bg: string; text: string; dot: string }
  > = {
    SERVING: {
      label: 'SERVING',
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
      dot: 'bg-emerald-500',
    },
    CALLED: {
      label: 'CALLED',
      bg: 'bg-rose-50 border-rose-200',
      text: 'text-rose-700',
      dot: 'bg-rose-500',
    },
    GRACE_PERIOD: {
      label: 'GRACE PERIOD',
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-800',
      dot: 'bg-amber-500',
    },
    ARRIVED: {
      label: 'ARRIVED',
      bg: 'bg-teal-50 border-teal-200',
      text: 'text-teal-700',
      dot: 'bg-teal-500',
    },
    COMING: {
      label: 'COMING',
      bg: 'bg-sky-50 border-sky-200',
      text: 'text-sky-700',
      dot: 'bg-sky-500',
    },
    WAITING: {
      label: 'WAITING',
      bg: 'bg-slate-50 border-slate-200',
      text: 'text-slate-700',
      dot: 'bg-slate-400',
    },
    COMPLETED: {
      label: 'COMPLETED',
      bg: 'bg-slate-100 border-slate-200',
      text: 'text-slate-600',
      dot: 'bg-slate-400',
    },
    MISSED: {
      label: 'MISSED',
      bg: 'bg-rose-50 border-rose-200',
      text: 'text-rose-600',
      dot: 'bg-rose-400',
    },
    REQUEUED: {
      label: 'REQUEUED',
      bg: 'bg-indigo-50 border-indigo-200',
      text: 'text-indigo-700',
      dot: 'bg-indigo-500',
    },
    RESCHEDULE_REQUESTED: {
      label: 'RESCHEDULE REQ',
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-700',
      dot: 'bg-amber-500',
    },
    RESCHEDULED: {
      label: 'RESCHEDULED',
      bg: 'bg-purple-50 border-purple-200',
      text: 'text-purple-700',
      dot: 'bg-purple-500',
    },
    CANCELLED: {
      label: 'CANCELLED',
      bg: 'bg-gray-100 border-gray-200',
      text: 'text-gray-500',
      dot: 'bg-gray-400',
    },
  };

  const current = configs[status] || {
    label: status,
    bg: 'bg-slate-100 border-slate-200',
    text: 'text-slate-700',
    dot: 'bg-slate-400',
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-semibold tracking-wider',
    md: 'text-xs px-2.5 py-1 font-semibold tracking-wide',
    lg: 'text-sm px-3.5 py-1.5 font-bold tracking-wide',
  };

  const shouldPulse =
    pulse || status === 'CALLED' || status === 'GRACE_PERIOD' || status === 'SERVING';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border uppercase ${current.bg} ${current.text} ${sizeClasses[size]} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${current.dot} ${
          shouldPulse ? 'animate-pulse' : ''
        }`}
      />
      {current.label}
    </span>
  );
};

