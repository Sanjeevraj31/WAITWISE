import React, { useState, useEffect } from 'react';
import { useQueue } from '../../context/QueueContext';
import { Clock, Activity, AlertCircle } from 'lucide-react';

interface NurseHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const NurseHeader: React.FC<NurseHeaderProps> = ({
  title,
  subtitle,
  action,
}) => {
  const { config, changeReason } = useQueue();
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-white border-b border-slate-200/90 px-6 py-4 sticky top-0 z-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            {title}
            {config.queueStatus === 'PAUSED' && (
              <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                QUEUE PAUSED
              </span>
            )}
          </h1>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4">
          {/* Live system clock */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/60 text-xs font-mono text-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{currentTime}</span>
          </div>

          {action && <div>{action}</div>}
        </div>
      </div>

      {/* "What Changed?" broadcast banner for nurse situational awareness */}
      {changeReason && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-600">
          <Activity className="w-3.5 h-3.5 text-brand-600 shrink-0" />
          <span className="font-semibold text-slate-700">Latest Queue Event:</span>
          <span className="truncate">{changeReason}</span>
        </div>
      )}
    </header>
  );
};

