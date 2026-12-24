import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useQueue } from '../../context/QueueContext';
import { Sliders, Gauge, Check } from 'lucide-react';

interface NurseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NurseConfigModal: React.FC<NurseConfigModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, updateCapacity, patients } = useQueue();
  const [capacity, setCapacity] = useState<number>(config.dailyCapacity);

  const handleSave = () => {
    updateCapacity(Number(capacity));
    onClose();
  };

  const totalRegistered = patients.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Queue Configuration"
      subtitle="Configure clinic daily capacity and token parameters"
      maxWidth="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon={<Check className="w-4 h-4" />} onClick={handleSave}>
            Save Changes
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Daily Queue Capacity (Tokens / Day)
          </label>
          <div className="relative">
            <input
              type="number"
              min={Math.max(1, totalRegistered)}
              max={500}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
            />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Current registrations today: <span className="font-semibold text-slate-700">{totalRegistered}</span>. When limit is reached, new registrations will be prevented.
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-800">Clinic Rules Active:</div>
          <div>• Grace Period: <span className="font-mono font-medium">5 minutes</span> countdown upon calling token.</div>
          <div>• Missed Policy: Patient becomes MISSED only after grace countdown expires without arrival.</div>
          <div>• Requeue Policy: Requeued patients preserve their token and history, and are placed at the end of the line.</div>
        </div>
      </div>
    </Modal>
  );
};

