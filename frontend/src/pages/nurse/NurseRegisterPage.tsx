import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useQueue } from '../../context/QueueContext';
import { NurseSidebar } from '../../components/nurse/NurseSidebar';
import { NurseHeader } from '../../components/nurse/NurseHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Patient } from '../../../../database/types/queue';
import { maskPhone } from '../../utils/formatters';
import {
  UserPlus,
  Copy,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  QrCode,
  RotateCcw,
  Clock,
} from 'lucide-react';

export const NurseRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerPatient, config, patients, showToast } = useQueue();

  const [name, setName] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('General Consultation');
  const [error, setError] = useState('');
  const [registeredPatient, setRegisteredPatient] = useState<Patient | null>(null);
  const [copied, setCopied] = useState(false);
  const [smsStatus, setSmsStatus] = useState<'preparing' | 'sent'>('preparing');

  const isFull = patients.length >= config.dailyCapacity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Patient name is required.');
      return;
    }

    if (!age || Number(age) <= 0 || Number(age) > 125) {
      setError('Please enter a valid age between 1 and 125.');
      return;
    }

    if (!phone.trim() || phone.trim().length < 8) {
      setError('Please enter a valid phone number (at least 8 digits).');
      return;
    }

    const res = registerPatient({
      name: name.trim(),
      age: Number(age),
      phone: phone.trim(),
      department,
    });

    if (res.success && res.patient) {
      setRegisteredPatient(res.patient);
      setSmsStatus('preparing');
      setTimeout(() => {
        setSmsStatus('sent');
      }, 800);
    } else {
      setError(res.error || 'Failed to register patient.');
    }
  };

  const getFullTrackingUrl = (trackingId: string) => {
    return `${window.location.origin}/track/${trackingId}`;
  };

  const handleCopyLink = () => {
    if (!registeredPatient) return;
    const url = getFullTrackingUrl(registeredPatient.trackingId);
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      showToast('Tracking link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleReset = () => {
    setRegisteredPatient(null);
    setSmsStatus('preparing');
    setName('');
    setAge('');
    setPhone('');
    setDepartment('General Consultation');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <NurseHeader
          title="Register Outpatient"
          subtitle="Issue official clinic consultation token and generate live remote tracking pass"
        />

        <main className="p-6 max-w-4xl w-full mx-auto space-y-6">
          {/* Capacity Notice */}
          {isFull ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Today's queue is full.</h4>
                <p className="text-xs text-rose-700 mt-0.5">
                  The clinic daily capacity of {config.dailyCapacity} tokens has been reached. Please increase daily capacity in settings or advise the patient to book for tomorrow.
                </p>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 flex items-center justify-between px-1">
              <span>
                Daily Capacity: <strong className="text-slate-800">{patients.length} / {config.dailyCapacity}</strong> tokens registered today
              </span>
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Queue Active & Accepting
              </span>
            </div>
          )}

          {/* If token just generated: Show Success Card */}
          {registeredPatient ? (
            <Card className="border-emerald-200 bg-gradient-to-b from-emerald-50/30 via-white to-white">
              <div className="text-center py-4 border-b border-emerald-100">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
                  Token Generated Successfully
                </h3>
                <div className="text-6xl font-black font-mono tracking-tight text-slate-900 my-2">
                  {registeredPatient.token}
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  {registeredPatient.name} • {registeredPatient.department}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Queue Position: <strong className="text-slate-900 font-mono">#{registeredPatient.queuePosition}</strong> • Estimated Wait: <strong className="text-slate-900">{registeredPatient.estimatedWait}</strong>
                </p>
              </div>

              {/* QR Code and Tracking Link */}
              <div className="p-6 flex flex-col md:flex-row items-center justify-center gap-8">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col items-center">
                  <QRCodeSVG
                    value={getFullTrackingUrl(registeredPatient.trackingId)}
                    size={160}
                    level="M"
                    includeMargin={false}
                  />
                  <span className="text-[10px] text-slate-400 font-medium mt-2 flex items-center gap-1">
                    <QrCode className="w-3 h-3" />
                    Scan with phone camera
                  </span>
                </div>

                <div className="space-y-3 flex-1 max-w-md w-full">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Patient Remote Tracking Link
                    </label>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 break-all select-all">
                      {getFullTrackingUrl(registeredPatient.trackingId)}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant={copied ? 'success' : 'primary'}
                      size="md"
                      icon={copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      onClick={handleCopyLink}
                      className="flex-1"
                    >
                      {copied ? 'Link Copied!' : 'Copy Tracking Link'}
                    </Button>

                    <Button
                      variant="outline"
                      size="md"
                      icon={<ExternalLink className="w-4 h-4" />}
                      onClick={() => window.open(`/track/${registeredPatient.trackingId}`, '_blank')}
                      className="flex-1"
                    >
                      Open Patient View
                    </Button>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={handleReset}
                      className="w-full text-slate-600"
                    >
                      Register Next Patient
                    </Button>
                  </div>
                </div>
              </div>

              {/* Simulated SMS Notification Card */}
              <div className="px-6 pb-6 pt-2 border-t border-slate-100">
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 shadow-sm border border-slate-800 max-w-xl mx-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-base select-none">📱</span>
                      <div>
                        <h4 className="text-xs font-bold text-white tracking-wide uppercase">
                          SMS Notification
                        </h4>
                        <p className="text-[11px] text-slate-300">
                          To: <span className="font-mono text-emerald-400 font-semibold">{maskPhone(registeredPatient.phone)}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      SMS Simulation — Demo Mode
                    </span>
                  </div>

                  {/* SMS Bubble */}
                  <div className="bg-slate-800/95 rounded-lg p-3 border border-slate-700/70 font-sans text-xs text-slate-200 space-y-1.5">
                    <p className="font-bold text-white tracking-wide">WAITWISE</p>
                    <p>
                      Your token is <strong className="text-sky-300 font-mono text-sm bg-sky-950/60 px-1.5 py-0.5 rounded border border-sky-800">{registeredPatient.token}</strong>.
                    </p>
                    <div className="pt-0.5">
                      <p className="text-slate-400 text-[11px] mb-0.5">Track your queue:</p>
                      <a
                        href={getFullTrackingUrl(registeredPatient.trackingId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:text-sky-300 underline font-mono text-[11px] break-all block"
                      >
                        {getFullTrackingUrl(registeredPatient.trackingId)}
                      </a>
                    </div>
                  </div>

                  {/* Status Footer */}
                  <div className="mt-2.5 flex items-center justify-between text-xs pt-1">
                    {smsStatus === 'preparing' ? (
                      <div className="flex items-center gap-1.5 text-amber-400 font-medium">
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Preparing SMS...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>✓ SMS Sent Successfully</span>
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400">
                      Simulated in browser • No carrier charges
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            /* Registration Form */
            <Card title="Patient Information" subtitle="Enter details to issue token">
              {error && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Patient Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Arun Kumar"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isFull}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Age (Years) *
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 32"
                      min={1}
                      max={125}
                      value={age}
                      onChange={(e) => setAge(e.target.value ? Number(e.target.value) : '')}
                      disabled={isFull}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={isFull}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Used for clinic records and simulated SMS token notification (demo mode).
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Doctor / Department *
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      disabled={isFull}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="General Consultation">General Consultation</option>
                      <option value="Pediatrics">Pediatrics</option>
                      <option value="Orthopedics">Orthopedics</option>
                      <option value="ENT & Audiology">ENT & Audiology</option>
                      <option value="Cardiology">Cardiology</option>
                      <option value="Dermatology">Dermatology</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    * All fields required for token generation
                  </span>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isFull}
                    icon={<UserPlus className="w-5 h-5" />}
                  >
                    Generate Token
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
};

