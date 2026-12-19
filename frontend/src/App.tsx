import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/layout/Header';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AttendancePage } from './pages/AttendancePage';
import { MaintenancePage } from './components/common/MaintenancePage';
import type { RouteId } from './types';
import { Loader2 } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<RouteId>('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mb-2 text-slate-700" />
        <span className="text-xs font-medium">Loading Employee Hub...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const navigateToDashboard = () => setCurrentRoute('dashboard');

  const renderContent = () => {
    switch (currentRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={setCurrentRoute} />;

      case 'attendance':
        return <AttendancePage onNavigateDashboard={navigateToDashboard} />;

      case 'employees':
        return (
          <MaintenancePage
            moduleName="Employee Management"
            plannedPhase="Phase 2"
            onNavigateDashboard={navigateToDashboard}
          />
        );

      case 'payroll':
        return (
          <MaintenancePage
            moduleName="Payroll Management"
            plannedPhase="Phase 3"
            onNavigateDashboard={navigateToDashboard}
          />
        );

      case 'tasks':
        return (
          <MaintenancePage
            moduleName="Task Management"
            plannedPhase="Phase 4"
            onNavigateDashboard={navigateToDashboard}
          />
        );

      case 'leave':
        return (
          <MaintenancePage
            moduleName="Leave Management"
            plannedPhase="Phase 5"
            onNavigateDashboard={navigateToDashboard}
          />
        );

      case 'reports':
        return (
          <MaintenancePage
            moduleName="Performance & Reports"
            plannedPhase="Phase 6"
            onNavigateDashboard={navigateToDashboard}
          />
        );

      default:
        return <DashboardPage onNavigate={setCurrentRoute} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Application Header */}
      <Header
        currentRoute={currentRoute}
        onNavigateDashboard={navigateToDashboard}
      />

      {/* Main Content Area - Fully responsive with max width constraints */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {renderContent()}
      </main>
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}

export default App;
