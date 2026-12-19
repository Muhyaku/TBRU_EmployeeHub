import React from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import type { RouteId } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  currentRoute: RouteId;
  onNavigateDashboard: () => void;
}

const routeTitles: Record<RouteId, { title: string; category: string }> = {
  dashboard: { title: 'Dashboard', category: 'Overview' },
  attendance: { title: 'Attendance Management', category: 'Operations' },
  employees: { title: 'Employee Management', category: 'HR' },
  payroll: { title: 'Payroll Management', category: 'Finance' },
  tasks: { title: 'Task Management', category: 'Operations' },
  leave: { title: 'Leave Management', category: 'HR' },
  reports: { title: 'Performance & Reports', category: 'Analytics' }
};

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigateDashboard }) => {
  const { user, logout } = useAuth();
  const current = routeTitles[currentRoute] || { title: 'Employee Hub', category: 'System' };
  const isDashboard = currentRoute === 'dashboard';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Branding & Contextual Navigation */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div 
            onClick={onNavigateDashboard}
            className="flex items-center gap-2.5 cursor-pointer select-none shrink-0 group"
            title="Employee Hub Home"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-wider group-hover:bg-slate-800 transition-colors">
              EH
            </div>
            <div className="hidden xs:block sm:block">
              <span className="font-semibold text-slate-900 text-sm tracking-tight leading-tight block">
                Employee Hub
              </span>
              <span className="text-[10px] text-slate-400 font-medium leading-none block">
                Enterprise Portal
              </span>
            </div>
          </div>

          {/* Contextual Back to Dashboard Link when inside a module */}
          {!isDashboard && (
            <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200 min-w-0">
              <button
                onClick={onNavigateDashboard}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Return to Dashboard"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Back to Dashboard</span>
                <span className="sm:hidden">Dashboard</span>
              </button>
              <span className="text-slate-300 hidden md:inline">/</span>
              <span className="text-xs font-medium text-slate-800 truncate hidden md:inline">
                {current.title}
              </span>
            </div>
          )}
        </div>

        {/* Right: Status indicator, User info & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Timezone badge (hidden on small mobile screens to save space) */}
          {/* <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Asia/Jakarta (WIB)</span>
          </div> */}

          {/* User profile & Logout */}
          <div className="flex items-center gap-2 pl-2 sm:pl-3 sm:border-l sm:border-slate-200">
            {/* <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-semibold shrink-0">
                {user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[120px] lg:max-w-[160px]">
                  {user?.fullName || user?.username || 'User'}
                </div>
                <div className="text-[10px] text-slate-500 capitalize leading-none">
                  {user?.role || 'Admin'}
                </div>
              </div>
            </div> */}

            <button
              onClick={() => logout()}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
