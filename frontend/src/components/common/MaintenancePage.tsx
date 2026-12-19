import React from 'react';
import { ArrowLeft, Clock } from 'lucide-react';

interface MaintenancePageProps {
  moduleName: string;
  onNavigateDashboard: () => void;
  plannedPhase?: string;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  moduleName,
  onNavigateDashboard,
  plannedPhase = 'Phase 2'
}) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] sm:min-h-[60vh] px-3 sm:px-4 text-center max-w-lg mx-auto">
      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 mb-4 sm:mb-6">
        <Clock className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
      </div>

      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 mb-2.5 sm:mb-3">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        Module Under Development
      </div>

      <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mb-2">
        {moduleName}
      </h1>

      <p className="text-slate-600 text-xs sm:text-sm max-w-md mb-6 sm:mb-8 leading-relaxed">
        This module is currently under maintenance and scheduled for development in {plannedPhase}. 
        During this initial phase, only the <span className="font-medium text-slate-800">Attendance Management</span> module is active.
      </p>

      <button
        onClick={onNavigateDashboard}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs cursor-pointer w-full sm:w-auto"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </button>
    </div>
  );
};
