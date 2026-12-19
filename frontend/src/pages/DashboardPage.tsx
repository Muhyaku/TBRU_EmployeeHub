import React, { useEffect, useState } from 'react';
import { 
  Clock, 
  Users, 
  CreditCard, 
  CheckSquare, 
  CalendarOff, 
  BarChart3, 
  ArrowUpRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import type { RouteId, AttendanceOverview } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface DashboardPageProps {
  onNavigate: (route: RouteId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [todayOverview, setTodayOverview] = useState<AttendanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setOverviewError(null);
        const res = await api.getOverview();
        if (res.success) {
          setTodayOverview(res.data);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Database connection error';
        setOverviewError(msg);
        setTodayOverview(null);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);

  const modules = [
    {
      id: 'attendance' as RouteId,
      name: 'Attendance Management',
      description: 'Live attendance records from Google Spreadsheet, date filtering, and CSV reports.',
      icon: Clock,
      status: 'Active',
      statusColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
    },
    {
      id: 'employees' as RouteId,
      name: 'Employee Management',
      description: 'Directory, employee profiles, department assignment, and RFID card registration.',
      icon: Users,
      status: 'Under Development',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'payroll' as RouteId,
      name: 'Payroll Management',
      description: 'Salary calculations, slip distributions, and attendance-based deductions.',
      icon: CreditCard,
      status: 'Under Development',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'tasks' as RouteId,
      name: 'Task Management',
      description: 'Work assignments, sprint tracking, and project status monitoring.',
      icon: CheckSquare,
      status: 'Under Development',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'leave' as RouteId,
      name: 'Leave Management',
      description: 'Time-off requests, leave balance tracking, and manager approvals.',
      icon: CalendarOff,
      status: 'Under Development',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'reports' as RouteId,
      name: 'Performance & Reports',
      description: 'Periodic employee reviews, attendance recapitulation, and executive exports.',
      icon: BarChart3,
      status: 'Under Development',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-200'
    }
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome & Overview Header */}
      {/* <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
              Welcome back, {user?.fullName || user?.username || 'Administrator'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Employee Hub centralized management platform. Attendance data is connected to Google Spreadsheet.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Google Spreadsheet Database
            </span>
          </div>
        </div>
      </div> */}

      {/* Actual Live Attendance Snapshot from Google Spreadsheet */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mb-4">
          <div>
            <h2 className="text-xs sm:text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Today's Attendance Status ({todayOverview?.period || 'Today'})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live statistics calculated exclusively from Google Spreadsheet database.
            </p>
          </div>

          <button
            onClick={() => onNavigate('attendance')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 hover:text-slate-700 hover:underline cursor-pointer py-1 self-start sm:self-auto"
          >
            <span>Open Attendance Module</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="h-20 flex items-center justify-center text-xs text-slate-400">
            Loading metrics from Google Spreadsheet...
          </div>
        ) : overviewError ? (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-800 block">Database Status:</span>
              <span>{overviewError}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-3.5 sm:p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[11px] sm:text-xs text-slate-500 font-medium">Total Scans Today</div>
              <div className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1">
                {todayOverview?.totalRecords ?? 0}
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-400 mt-1">Actual recorded scans</div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-lg bg-emerald-50/50 border border-emerald-200/80">
              <div className="text-[11px] sm:text-xs text-emerald-800 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Hadir</span>
              </div>
              <div className="text-xl sm:text-2xl font-semibold text-emerald-700 mt-1">
                {todayOverview?.presentCount ?? 0}
              </div>
              <div className="text-[10px] sm:text-[11px] text-emerald-600 mt-1">Successful employee scans</div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-lg bg-rose-50/50 border border-rose-200/80">
              <div className="text-[11px] sm:text-xs text-rose-800 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span className="truncate">Ditolak</span>
              </div>
              <div className="text-xl sm:text-2xl font-semibold text-rose-700 mt-1">
                {todayOverview?.rejectedCount ?? 0}
              </div>
              <div className="text-[10px] sm:text-[11px] text-rose-600 mt-1">Unregistered or rejected tags</div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-lg bg-slate-50 border border-slate-200">
              {/* <div className="text-[11px] sm:text-xs text-slate-500 font-medium">Attendance Rate</div>
              <div className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1">
                {todayOverview?.attendanceRate ?? 0}%
              </div> */}
              <div className="text-[10px] sm:text-[40px] text-slate-400 mt-1 truncate">
                {/* {todayOverview?.uniquePresentEmployees ?? 0}  */}
                Comingsoon
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Module Navigation Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs sm:text-sm font-semibold text-slate-900 uppercase tracking-wider">
            System Modules
          </h2>
          <span className="text-xs text-slate-500">
            Select a module to navigate
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            const isActive = m.status === 'Active';

            return (
              <div
                key={m.id}
                onClick={() => onNavigate(m.id)}
                className={`p-4 sm:p-5 rounded-xl border bg-white transition-all cursor-pointer group flex flex-col justify-between hover:shadow-xs active:bg-slate-50/80 ${
                  isActive
                    ? 'border-slate-300 hover:border-slate-400 ring-1 ring-slate-900/5'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${m.statusColor}`}>
                      {m.status}
                    </span>
                  </div>

                  <h3 className="font-semibold text-slate-900 text-sm tracking-tight group-hover:text-slate-900">
                    {m.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {m.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {isActive ? 'Enter module' : 'View module status'}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
