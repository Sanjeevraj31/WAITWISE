import React from 'react';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { Button } from '../../components/common/Button';
import { formatDateTime } from '../../utils/formatters';
import {
  CalendarClock,
  Check,
  X,
  AlertCircle,
  Calendar,
  User,
} from 'lucide-react';

export const NurseRequestsPage: React.FC = () => {
  const { requests, approveReschedule, rejectReschedule } = useQueue();

  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const pastRequests = requests.filter((r) => r.status !== 'PENDING');

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title="Reschedule Requests"
          subtitle="Review remote patient requests to shift consultation dates without losing queue integrity"
        />

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* Pending Requests Section */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-amber-600" />
                  Pending Patient Reschedule Requests
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Approve to assign a new sequential token for the requested date.
                </p>
              </div>
              <span className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {pendingRequests.length} pending
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs">
                <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                No pending reschedule requests at this time.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Original Token</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">Requested Date</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4">Requested At</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {pendingRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {req.token}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          {req.patientName}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-brand-700">
                          {req.requestedDate}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                          {req.reason}
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                          {formatDateTime(req.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="success"
                              size="sm"
                              icon={<Check className="w-3.5 h-3.5" />}
                              onClick={() => approveReschedule(req.id)}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              icon={<X className="w-3.5 h-3.5" />}
                              onClick={() => rejectReschedule(req.id)}
                            >
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Past / Reviewed Requests */}
          {pastRequests.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-700">
                  Reviewed Requests History
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-2.5 px-4">Token</th>
                      <th className="py-2.5 px-4">Patient</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">New Token Assigned</th>
                      <th className="py-2.5 px-4">Reviewed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {pastRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="py-3 px-4 font-mono font-bold">{req.token}</td>
                        <td className="py-3 px-4 font-medium">{req.patientName}</td>
                        <td className="py-3 px-4">{req.requestedDate}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              req.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                          {req.newGeneratedToken || '—'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-400">
                          {formatDateTime(req.reviewedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

