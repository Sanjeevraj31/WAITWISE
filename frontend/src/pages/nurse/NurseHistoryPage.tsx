import React, { useState } from 'react';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Card } from '../../components/common/Card';
import { formatDateTime } from '../../utils/formatters';
import { predictionService } from '../../../../backend/services/predictionService';
import {
  History,
  CheckCircle2,
  Clock,
  Filter,
  Calculator,
  RotateCw,
  AlertOctagon,
} from 'lucide-react';

export const NurseHistoryPage: React.FC = () => {
  const { patients, consultations } = useQueue();
  const [filter, setFilter] = useState<'ALL' | 'COMPLETED' | 'MISSED' | 'REQUEUED'>('ALL');

  // Compute stats from consultations
  const durations = consultations.map((c) => c.durationMinutes);
  const mean = Math.round(predictionService.calculateMean(durations) * 10) / 10;
  const stdDev = Math.round(predictionService.calculateStandardDeviation(durations, mean) * 10) / 10;

  // Filter history patients
  const historyPatients = patients.filter((p) => {
    const isHistoryItem =
      p.status === 'COMPLETED' ||
      p.status === 'MISSED' ||
      (p.requeuedCount && p.requeuedCount > 0);

    if (!isHistoryItem) return false;

    if (filter === 'COMPLETED') return p.status === 'COMPLETED';
    if (filter === 'MISSED') return p.status === 'MISSED';
    if (filter === 'REQUEUED') return (p.requeuedCount && p.requeuedCount > 0);
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title="Queue & Consultation History"
          subtitle="Audit log of completed consultations, recorded service durations, and missed/requeued events"
        />

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* Statistical Intelligence Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card padding="sm" className="bg-white">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs uppercase font-bold tracking-wider">
                  Total Completed
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black font-mono text-slate-900">
                {consultations.length}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Consultation records stored in dataset
              </p>
            </Card>

            <Card padding="sm" className="bg-white">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs uppercase font-bold tracking-wider">
                  Mean Duration (μ)
                </span>
                <Clock className="w-4 h-4 text-brand-600" />
              </div>
              <div className="text-2xl font-black font-mono text-brand-700">
                {mean} mins
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Average consultation length
              </p>
            </Card>

            <Card padding="sm" className="bg-white">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs uppercase font-bold tracking-wider">
                  Std Deviation (σ)
                </span>
                <Calculator className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black font-mono text-indigo-700">
                ±{stdDev} mins
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Used in: n × μ ± √n × σ formula
              </p>
            </Card>
          </div>

          {/* Filters & Table */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-brand-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Historical Records
                </h3>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                {(['ALL', 'COMPLETED', 'MISSED', 'REQUEUED'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`px-3 py-1 rounded-md transition-all ${
                      filter === tab
                        ? 'bg-white text-slate-900 shadow-xs font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {historyPatients.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No history records matching filter "{filter}".
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Token</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Time Completed / Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {historyPatients.map((patient) => {
                      const con = consultations.find((c) => c.patientId === patient.id);
                      return (
                        <tr key={patient.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                            {patient.token}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {patient.name}
                          </td>
                          <td className="py-3.5 px-4 text-slate-500">
                            {patient.department}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={patient.status} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-800">
                            {con ? (
                              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                {con.durationMinutes} mins
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                            {formatDateTime(patient.completedAt || patient.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

