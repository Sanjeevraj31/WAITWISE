import React, { useState, useEffect } from 'react';
import { formatSecondsToMMSS } from '../../utils/formatters';

interface CountdownTimerProps {
  targetIso?: string | null;
  initialSeconds?: number;
  onExpire?: () => void;
  className?: string;
  urgentThresholdSeconds?: number;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetIso,
  initialSeconds = 300, // 5 mins default
  onExpire,
  className = '',
  urgentThresholdSeconds = 60,
}) => {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (targetIso) {
      const diff = Math.floor(
        (new Date(targetIso).getTime() - Date.now()) / 1000
      );
      return Math.max(0, diff);
    }
    return initialSeconds;
  });

  useEffect(() => {
    const updateCountdown = () => {
      let secondsLeft = 0;
      if (targetIso) {
        const diff = Math.floor(
          (new Date(targetIso).getTime() - Date.now()) / 1000
        );
        secondsLeft = Math.max(0, diff);
      } else {
        secondsLeft = Math.max(0, remainingSeconds - 1);
      }

      setRemainingSeconds(secondsLeft);

      if (secondsLeft <= 0 && onExpire) {
        onExpire();
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetIso, onExpire]);

  const isUrgent = remainingSeconds <= urgentThresholdSeconds;

  return (
    <span
      className={`font-mono font-bold tracking-wider inline-flex items-center gap-1 ${
        isUrgent ? 'text-rose-600 animate-pulse' : 'text-slate-800'
      } ${className}`}
    >
      {formatSecondsToMMSS(remainingSeconds)}
    </span>
  );
};

