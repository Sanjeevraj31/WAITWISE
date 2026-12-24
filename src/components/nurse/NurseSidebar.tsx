import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  CalendarClock,
  History,
  Play,
  Pause,
  RefreshCw,
  ExternalLink,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { Button } from '../common/Button';

interface NurseSidebarProps {
  onOpenConfig?: () => void;
}

export const NurseSidebar: React.FC<NurseSidebarProps> = ({ onOpenConfig }) => {
  const {
    config,
    requests,
    waitingCount,
    pauseQueue,
    resumeQueue,
    loadDemoQueue,
    resetDemo,
  } = useQueue();

  const navigate = useNavigate();

  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  const navItems = [
    {
      to: '/nurse/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      to: '/nurse/register',
      label: 'Register Patient',
      icon: <UserPlus className="w-4 h-4" />,
    },
    {
      to: '/nurse/queue',
      label: 'Live Queue',
      icon: <Users className="w-4 h-4" />,
      badge: waitingCount > 0 ? waitingCount : undefined,
      badgeColor: 'bg-brand-100 text-brand-700',
    },
    {
      to: '/nurse/requests',
      label: 'Reschedule Requests',
      icon: <CalendarClock className="w-4 h-4" />,
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      to: '/nurse/history',
      label: 'Queue History',
      icon: <History className="w-4 h-4" />,
    },
  ];

  const handleOpenPatientView = () => {
    window.open('/track/demo-a030', '_blank');
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200/90 flex flex-col shrink-0 h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div
          onClick={() => navigate('/')}
          className="cursor-pointer group flex items-center gap-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-clinic-teal flex items-center justify-center text-white font-black text-lg shadow-sm">
            W
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
              WAITWISE
            </h1>
            <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
              Nurse Station
            </p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          Management
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-brand-50 text-brand-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`
            }
          >
            <div className="flex items-center gap-2.5">
              <span className="text-current">{item.icon}</span>
              <span>{item.label}</span>
            </div>
            {item.badge !== undefined && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${item.badgeColor}`}
              >
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}

        {/* Demo Operations Box */}
        <div className="pt-4 mt-4 border-t border-slate-100">
          <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Guide Demo Controls</span>
            <span className="text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-normal">
              Quick Test
            </span>
          </div>

          <div className="space-y-1.5 mt-2 px-1">
            <button
              onClick={handleOpenPatientView}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-colors text-left"
            >
              <div className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Open Patient View (A030)</span>
              </div>
              <span className="text-[10px] bg-emerald-200/60 px-1.5 py-0.2 rounded font-mono">
                Tab ↗
              </span>
            </button>

            <button
              onClick={loadDemoQueue}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Load Demo Queue</span>
            </button>

            <button
              onClick={resetDemo}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo State</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Queue Control Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between px-2 text-xs">
          <span className="text-slate-500 font-medium">Queue Status:</span>
          <span
            className={`font-bold uppercase tracking-wider text-[11px] px-2 py-0.5 rounded-full ${
              config.queueStatus === 'ACTIVE'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {config.queueStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {config.queueStatus === 'ACTIVE' ? (
            <Button
              variant="outline"
              size="sm"
              icon={<Pause className="w-3.5 h-3.5 text-amber-600" />}
              onClick={pauseQueue}
              className="w-full text-xs"
            >
              Pause
            </Button>
          ) : (
            <Button
              variant="success"
              size="sm"
              icon={<Play className="w-3.5 h-3.5" />}
              onClick={resumeQueue}
              className="w-full text-xs"
            >
              Resume
            </Button>
          )}

          {onOpenConfig && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Sliders className="w-3.5 h-3.5 text-slate-500" />}
              onClick={onOpenConfig}
              className="w-full text-xs"
            >
              Config
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
};

