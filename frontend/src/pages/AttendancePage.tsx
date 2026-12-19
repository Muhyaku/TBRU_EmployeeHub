import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  RotateCw, 
  Download, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  Radio, 
  ChevronLeft, 
  ChevronRight, 
  X,
  ArrowLeft
} from 'lucide-react';
import type { AttendanceRecord, AttendanceOverview, AttendanceFilters, Pagination } from '../types';
import { api } from '../services/api';
import { StatusBadge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

interface AttendancePageProps {
  onNavigateDashboard: () => void;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({ onNavigateDashboard }) => {
  // State: Data from Google Spreadsheet database
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1
  });

  // State: Loading & Error
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOverviewLoading, setIsOverviewLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // State: Filtering
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | 'specific' | 'range'>('all');
  const [specificDate, setSpecificDate] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // State: Monitoring / Auto-refresh
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false);
  const [autoRefreshCountdown, setAutoRefreshCountdown] = useState<number>(30);

  // State: Record Details Modal
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  // Today's date string in YYYY-MM-DD
  const todayIso = new Date().toISOString().split('T')[0];

  // Build active filters
  const getFilterParams = useCallback((): Partial<AttendanceFilters> => {
    const params: Partial<AttendanceFilters> = {
      page: pagination.page,
      limit: pagination.limit,
      q: searchTerm.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined
    };

    if (dateFilterMode === 'today') {
      params.date = todayIso;
    } else if (dateFilterMode === 'specific' && specificDate) {
      params.date = specificDate;
    } else if (dateFilterMode === 'range') {
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
    }

    return params;
  }, [pagination.page, pagination.limit, searchTerm, statusFilter, dateFilterMode, specificDate, startDate, endDate, todayIso]);

  // Fetch Attendance Records from Google Spreadsheet
  const fetchRecords = useCallback(async (customPage?: number, forceRefresh = false) => {
    try {
      setIsLoading(true);
      setError(null);
      const params = getFilterParams();
      if (customPage) params.page = customPage;
      if (forceRefresh) (params as any).refresh = true;

      const res = await api.getAttendance(params);
      if (res.success) {
        setRecords(res.records);
        setPagination(res.pagination);
        setLastRefreshed(new Date());
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to fetch attendance records from database.');
      }
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, [getFilterParams]);

  // Fetch Overview Stats based on active date filter
  const fetchOverview = useCallback(async (forceRefresh = false) => {
    try {
      setIsOverviewLoading(true);
      let dateParam: { date?: string; startDate?: string; endDate?: string; refresh?: boolean } = {};

      if (dateFilterMode === 'today') {
        dateParam = { date: todayIso };
      } else if (dateFilterMode === 'specific' && specificDate) {
        dateParam = { date: specificDate };
      } else if (dateFilterMode === 'range') {
        dateParam = { startDate, endDate };
      }
      if (forceRefresh) dateParam.refresh = true;

      const res = await api.getOverview(dateParam);
      if (res.success) {
        setOverview(res.data);
      }
    } catch (err) {
      console.error('Failed to load overview:', err);
      setOverview(null);
    } finally {
      setIsOverviewLoading(false);
    }
  }, [dateFilterMode, specificDate, startDate, endDate, todayIso]);

  // Trigger search / filter changes
  useEffect(() => {
    fetchRecords(1);
    fetchOverview();
  }, [searchTerm, statusFilter, dateFilterMode, specificDate, startDate, endDate]);

  // Auto-refresh timer interval
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      setAutoRefreshCountdown((prev) => {
        if (prev <= 1) {
          fetchRecords(undefined, true);
          fetchOverview(true);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchRecords, fetchOverview]);

  // Reset Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateFilterMode('all');
    setSpecificDate('');
    setStartDate('');
    setEndDate('');
  };

  // CSV Export from real database records
  const handleExportCsv = async () => {
    try {
      const params = getFilterParams();
      await api.exportCsv(params);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Export failed');
    }
  };

  // View Record Details
  const handleViewDetail = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setIsDetailOpen(true);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Contextual Navigation & Page Header */}
      {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateDashboard}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <span className="text-slate-300">/</span>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight">
            Attendance Management
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Google Spreadsheet Connected
          </span>
        </div>
      </div> */}

      {/* 5.1 Attendance Overview Cards - 2 cols on mobile, 4 on tablet/desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Records */}
        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider truncate">
              Total Scans Today
            </span>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1.5 sm:mt-2">
            {isOverviewLoading ? '—' : overview?.totalRecords ?? 0}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-400 mt-1 truncate">
            Period: {overview?.period || 'Selected date'}
          </div>
        </div>

        {/* Employees Present */}
        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-emerald-800 uppercase tracking-wider flex items-center gap-1 truncate">
              <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Hadir</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-emerald-700 mt-1.5 sm:mt-2">
            {isOverviewLoading ? '—' : overview?.presentCount ?? 0}
          </div>
          <div className="text-[10px] sm:text-[11px] text-emerald-600/80 mt-1 truncate">
            Successful employee scans
          </div>
        </div>

        {/* Rejected RFID Scans */}
        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-rose-800 uppercase tracking-wider flex items-center gap-1 truncate">
              <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-600 shrink-0" />
              <span className="truncate">Ditolak</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-rose-700 mt-1.5 sm:mt-2">
            {isOverviewLoading ? '—' : overview?.rejectedCount ?? 0}
          </div>
          <div className="text-[10px] sm:text-[11px] text-rose-600/80 mt-1 truncate">
            Unregistered or rejected tags
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          {/* <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider truncate">
              Attendance Rate
            </span>
            <span className="text-xs font-semibold text-slate-700 shrink-0">
              {isOverviewLoading ? '—' : `${overview?.attendanceRate ?? 0}%`}
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1.5 sm:mt-2">
            {isOverviewLoading ? '—' : `${overview?.uniquePresentEmployees ?? 0}/${overview?.totalEmployees ?? 0}`}
          </div> */}
          <div className="text-[10px] sm:text-[40px] text-slate-400 mt-1 truncate">
            Comingsoon
          </div>
        </div>
      </div>

      {/* Monitoring & Actions Bar - Clean layout with only real actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        {/* Left: Auto-refresh & Last Updated */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => {
              fetchRecords(undefined, true);
              fetchOverview(true);
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            title="Fetch latest data from Google Spreadsheet"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* Auto Refresh Toggle */}
          <button
            onClick={() => {
              setAutoRefresh(!autoRefresh);
              setAutoRefreshCountdown(30);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              autoRefresh
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-50 border-slate-300 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${autoRefresh ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
            <span>
              Auto: {autoRefresh ? `On (${autoRefreshCountdown}s)` : 'Off'}
            </span>
          </button>

          <span className="text-[11px] text-slate-400 hidden xs:inline sm:inline">
            Updated: {lastRefreshed.toLocaleTimeString('id-ID', { hour12: false })} WIB
          </span>
        </div>

        {/* Right: CSV Export */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={isLoading || records.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-xs cursor-pointer ml-auto sm:ml-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 5.3 Search & Filtering Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center">
          {/* Search Input */}
          <div className="sm:col-span-12 md:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Employee Name or RFID UID..."
              className="w-full pl-9 pr-8 py-2 sm:py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-6 md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 sm:py-1.5 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="Hadir">Hadir (Present)</option>
              <option value="Ditolak">Ditolak (Rejected)</option>
            </select>
          </div>

          {/* Date Filter Mode Selector */}
          <div className="sm:col-span-6 md:col-span-4 flex items-center gap-2">
            <select
              value={dateFilterMode}
              onChange={(e) => setDateFilterMode(e.target.value as any)}
              className="w-full py-2 sm:py-1.5 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            >
              <option value="all">All Dates</option>
              <option value="today">Today's Records</option>
              <option value="specific">Specific Single Date</option>
              <option value="range">Custom Date Range</option>
            </select>

            {(searchTerm || statusFilter !== 'all' || dateFilterMode !== 'all') && (
              <button
                onClick={handleResetFilters}
                className="px-2.5 py-2 sm:py-1.5 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-300 transition-colors shrink-0 cursor-pointer"
                title="Reset all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Date Inputs Sub-row when specific or range is chosen */}
        {dateFilterMode === 'specific' && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Select Date:</span>
            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="py-1 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-slate-900"
            />
          </div>
        )}

        {dateFilterMode === 'range' && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="py-1 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="py-1 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* 5.2 Attendance Records - Mobile Card View + Tablet/Desktop Table View */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {error && (
          <div className="p-3 sm:p-4 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <div>
              <span className="font-semibold block">Database Connection Notice:</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* MOBILE VIEW: Touch-friendly cards for screens < 640px */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {isLoading ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              <RotateCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-400" />
              <span>Loading attendance records from Google Spreadsheet...</span>
            </div>
          ) : records.length === 0 ? (
            <div className="py-10 text-center text-slate-500 px-4">
              <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-medium text-slate-700 text-sm">No attendance records found</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {error ? 'Please verify your Google Apps Script connection in .env' : 'No records exist in the Google Spreadsheet database for this selection.'}
              </p>
            </div>
          ) : (
            records.map((record, index) => {
              const rowNumber = (pagination.page - 1) * pagination.limit + (index + 1);
              return (
                <div
                  key={record.id || index}
                  onClick={() => handleViewDetail(record)}
                  className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer active:bg-slate-100"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 text-[11px] font-mono">#{rowNumber}</span>
                      <span className="font-semibold text-slate-900 text-xs">{record.name || record.nama_karyawan}</span>
                    </div>
                    <StatusBadge status={record.status} />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-700">{record.date || record.tanggal}</span>
                      <span className="font-mono text-slate-500">{record.time || record.waktu} WIB</span>
                    </div>
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-mono border border-slate-200">
                      {record.uid || record.uid_kartu}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      Google Spreadsheet
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetail(record);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 py-0.5 px-2 bg-slate-50 border border-slate-200 rounded cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* TABLET & DESKTOP VIEW: Clean Table for screens >= 640px */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-3 px-4 w-12 text-center">No.</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Time (WIB)</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">RFID UID</th>
                <th className="py-3 px-4">Attendance Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RotateCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-400" />
                    <span>Loading attendance records from Google Spreadsheet...</span>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <div className="max-w-xs mx-auto">
                      <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-medium text-slate-700 text-sm">No attendance records found</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {error ? 'Please verify your Google Apps Script connection in .env' : 'No attendance data currently exists in the Google Spreadsheet database.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const rowNumber = (pagination.page - 1) * pagination.limit + (index + 1);
                  return (
                    <tr
                      key={record.id || index}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleViewDetail(record)}
                    >
                      <td className="py-3 px-4 text-center text-slate-400 font-mono">
                        {rowNumber}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {record.date || record.tanggal}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {record.time || record.waktu}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {record.name || record.nama_karyawan}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px] border border-slate-200">
                          {record.uid || record.uid_kartu}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={record.status} />
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleViewDetail(record)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls - Stack on mobile, inline on tablet & desktop */}
        <div className="py-3 px-3 sm:px-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-600 bg-slate-50/40">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            <span className="text-[11px] sm:text-xs">
              Showing {records.length > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} records
            </span>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden sm:inline">Show</span>
              <select
                value={pagination.limit}
                onChange={(e) => {
                  setPagination((p) => ({ ...p, limit: parseInt(e.target.value, 10), page: 1 }));
                }}
                className="py-1 px-1.5 border border-slate-300 rounded text-xs bg-white"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 w-full sm:w-auto">
            <button
              onClick={() => {
                if (pagination.page > 1) {
                  setPagination((p) => ({ ...p, page: p.page - 1 }));
                  fetchRecords(pagination.page - 1);
                }
              }}
              disabled={pagination.page <= 1 || isLoading}
              className="p-1.5 sm:p-1 rounded border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-2.5 py-0.5 font-medium text-slate-800 text-[11px] sm:text-xs">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              onClick={() => {
                if (pagination.page < pagination.totalPages) {
                  setPagination((p) => ({ ...p, page: p.page + 1 }));
                  fetchRecords(pagination.page + 1);
                }
              }}
              disabled={pagination.page >= pagination.totalPages || isLoading}
              className="p-1.5 sm:p-1 rounded border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 5.4 Attendance Details Modal - Clean detail view */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Attendance Record Details"
      >
        {selectedRecord && (
          <div className="space-y-3 sm:space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Status</span>
                <div className="mt-1">
                  <StatusBadge status={selectedRecord.status} />
                </div>
              </div>
              <div className="text-right">
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Record ID</span>
                <div className="font-mono font-medium text-slate-800 mt-0.5">#{selectedRecord.id}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Employee Name</span>
                <div className="font-semibold text-slate-900 text-sm mt-0.5">
                  {selectedRecord.name || selectedRecord.nama_karyawan}
                </div>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">RFID Card UID</span>
                <div className="font-mono text-slate-800 text-sm mt-0.5">
                  <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {selectedRecord.uid || selectedRecord.uid_kartu}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1 sm:pt-2">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Date (Tanggal)</span>
                <div className="font-medium text-slate-800 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{selectedRecord.date || selectedRecord.tanggal}</span>
                </div>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Time (WIB)</span>
                <div className="font-mono font-medium text-slate-800 mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{selectedRecord.time || selectedRecord.waktu}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-2 border-t border-slate-100">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Data Source</span>
                <div className="text-slate-700 mt-0.5 font-medium">
                  Google Spreadsheet Database
                </div>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Timezone</span>
                <div className="text-slate-700 mt-0.5">
                  Asia/Jakarta (UTC+7)
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="w-full sm:w-auto px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
