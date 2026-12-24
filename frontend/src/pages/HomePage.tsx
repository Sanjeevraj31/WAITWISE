import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueue } from '../context/QueueContext';
import { Button } from '../components/common/Button';
import {
  Stethoscope,
  Users,
  Search,
  ExternalLink,
  RefreshCw,
  Clock,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Activity,
  Layers,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    patients,
    waitingCount,
    completedCount,
    currentServingPatient,
    config,
    loadDemoQueue,
    getPatientByTrackingId,
  } = useQueue();

  const [searchToken, setSearchToken] = useState('');
  const [searchError, setSearchError] = useState('');

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    const query = searchToken.trim().toUpperCase();
    if (!query) return;

    // Search by token or trackingId
    let found = patients.find(
      (p) =>
        p.token.toUpperCase() === query ||
        p.trackingId.toLowerCase() === query.toLowerCase()
    );

    if (!found) {
      const resolved = getPatientByTrackingId(searchToken.trim());
      if (resolved) {
        found = resolved;
      }
    }

    if (found) {
      navigate(`/track/${found.trackingId}`);
    } else {
      setSearchError(`No active patient found matching "${searchToken}".`);
    }
  };

  const handleOpenDemoPatient = () => {
    const demoPatient = patients.find((p) => p.token === 'A030') || patients[patients.length - 1];
    if (demoPatient) {
      navigate(`/track/${demoPatient.trackingId}`);
    } else {
      loadDemoQueue();
      navigate('/track/demo-a030');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-brand-100">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200/90 py-4 px-6 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-clinic-teal flex items-center justify-center text-white font-black text-xl shadow-sm">
              W
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900">
                WAITWISE
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                Outpatient Queue Intelligence
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              icon={<ExternalLink className="w-3.5 h-3.5" />}
              onClick={handleOpenDemoPatient}
            >
              Patient View (A030)
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Stethoscope className="w-4 h-4" />}
              onClick={() => navigate('/nurse/dashboard')}
            >
              Nurse Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Main Hero & Navigation Hub */}
      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center">
        {/* Project Title & Badge */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 mb-4 shadow-xs">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Outpatient Token Queue Prototype • Live Deterministic ETA</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4">
            Smart Queue Intelligence &<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-clinic-teal to-brand-800">
              Waiting-Time Prediction
            </span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Eliminate crowded hospital waiting halls. Patients remotely monitor their token position and dynamic waiting-time range, arriving right on schedule.
          </p>
        </div>

        {/* Live Status Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm mb-8 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center divide-x divide-slate-100">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Serving Now
            </span>
            <div className="text-xl font-black font-mono text-slate-900 mt-0.5">
              {currentServingPatient?.token || 'None'}
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Waiting in Line
            </span>
            <div className="text-xl font-black font-mono text-brand-600 mt-0.5">
              {waitingCount}
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Completed Today
            </span>
            <div className="text-xl font-black font-mono text-emerald-600 mt-0.5">
              {completedCount}
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Status
            </span>
            <div className="text-xs font-bold uppercase mt-1">
              <span
                className={`px-2 py-0.5 rounded-full ${
                  config.queueStatus === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {config.queueStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Role Cards: Nurse vs Patient */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Nurse Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center mb-4 border border-brand-100">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">
                Nurse Queue Station
              </h3>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Complete control of outpatient flow: register patients, call next token, monitor 5-minute grace countdowns, start & complete doctor consultations, and manage reschedule requests.
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/nurse/dashboard')}
              className="w-full justify-between"
            >
              <span>Open Nurse Dashboard</span>
            </Button>
          </div>

          {/* Patient Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-clinic-teal/10 text-clinic-teal flex items-center justify-center mb-4 border border-clinic-teal/20">
                <Smartphone className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">
                Patient Remote Tracker
              </h3>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Mobile-optimized view for patient A030 (or any registered token): track patients ahead, live explainable ETA range, progressive arrival alerts, and "I'm Coming" confirmation.
              </p>
            </div>
            <Button
              variant="success"
              size="lg"
              icon={<ExternalLink className="w-4 h-4" />}
              onClick={handleOpenDemoPatient}
              className="w-full justify-between"
            >
              <span>Open Patient Demo (A030)</span>
            </Button>
          </div>
        </div>

        {/* Quick Token Search Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <form onSubmit={handleTrackSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchToken}
                onChange={(e) => setSearchToken(e.target.value)}
                placeholder="Enter Token (e.g. A030) or Tracking ID to track..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 uppercase"
              />
            </div>
            <Button type="submit" variant="secondary" size="md">
              Track Token
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={loadDemoQueue}
            >
              Reload Demo
            </Button>
          </form>
          {searchError && (
            <p className="text-xs text-rose-600 mt-2 font-medium">{searchError}</p>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/90 py-5 px-6 text-center text-xs text-slate-500">
        <p className="max-w-4xl mx-auto">
          WAITWISE Outpatient Clinic Queue Intelligence Prototype • College Project Demonstration • Built with React & TypeScript
        </p>
      </footer>
    </div>
  );
};

