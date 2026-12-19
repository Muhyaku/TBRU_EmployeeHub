export type RouteId = 
  | 'dashboard'
  | 'attendance'
  | 'employees'
  | 'payroll'
  | 'tasks'
  | 'leave'
  | 'reports';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AttendanceRecord {
  id: number;
  date: string;          // DD/MM/YYYY (from Google Spreadsheet Tanggal)
  time: string;          // HH:mm:ss (from Google Spreadsheet Waktu WIB)
  name: string;          // from Google Spreadsheet Nama Karyawan
  uid: string;           // from Google Spreadsheet UID Kartu
  status: 'Hadir' | 'Ditolak' | string; // from Google Spreadsheet Status
  iso_date?: string;     // YYYY-MM-DD
  source?: string;
  // Compatibility aliases:
  tanggal?: string;
  waktu?: string;
  nama_karyawan?: string;
  uid_kartu?: string;
}

export interface AttendanceOverview {
  totalRecords: number;
  presentCount: number;
  rejectedCount: number;
  uniquePresentEmployees: number;
  totalEmployees: number;
  attendanceRate: number;
  period: string;
}

export interface AttendanceFilters {
  page: number;
  limit: number;
  q: string;
  status: string;
  date: string;
  startDate: string;
  endDate: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
