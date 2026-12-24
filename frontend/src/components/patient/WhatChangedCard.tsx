import React from 'react';
import { Sparkles, Info } from 'lucide-react';

interface WhatChangedCardProps {
  changeReason?: string;
}

export const WhatChangedCard: React.FC<WhatChangedCardProps> = ({
  changeReason = 'Queue is moving at expected pace.',
}) => {
  return (
    <div className="bg-white rounded-2xl border border-brand-100 p-5 shadow-xs transition-all hover:border-brand-200">
      <div className="flex items-center gap-2 mb-2 text-brand-700">
        <Sparkles className="w-4 h-4 text-brand-600 animate-pulse" />
        <h4 className="text-xs uppercase font-extrabold tracking-wider">
          What Changed?
        </h4>
      </div>
      <p className="text-sm text-slate-800 font-medium leading-relaxed">
        "{changeReason}"
      </p>
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-400">
        <Info className="w-3.5 h-3.5 text-slate-400" />
        <span>Wait-time predictions adapt deterministically after every clinic queue action.</span>
      </div>
    </div>
  );
};

