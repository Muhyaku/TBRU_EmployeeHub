import type { AttendanceFilters, AttendanceOverview, AttendanceRecord, Pagination, User } from '../types';

const API_BASE = '/api';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('eh_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('eh_token', token);
    } else {
      localStorage.removeItem('eh_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include'
    });

    if (response.status === 401) {
      this.setToken(null);
      // Trigger session expiry event
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }

    if (!response.ok) {
      let errorMsg = `Error: HTTP ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMsg = errorJson.message || errorMsg;
      } catch {
        // Fallback to text
        const text = await response.text();
        if (text) errorMsg = text;
      }
      throw new Error(errorMsg);
    }

    return response.json();
  }

  // Auth API
  async login(username: string, password: string): Promise<{ success: boolean; token: string; user: User }> {
    const data = await this.request<{ success: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    this.setToken(data.token);
    return data;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.setToken(null);
    }
  }

  async getMe(): Promise<{ success: boolean; user: User }> {
    return this.request<{ success: boolean; user: User }>('/auth/me');
  }

  // Attendance API (Consumes actual Google Spreadsheet database)
  async getAttendance(filters: Partial<AttendanceFilters> & { refresh?: boolean }): Promise<{
    success: boolean;
    records: AttendanceRecord[];
    pagination: Pagination;
  }> {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', filters.page.toString());
    if (filters.limit) params.set('limit', filters.limit.toString());
    if (filters.q) params.set('q', filters.q);
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters.date) params.set('date', filters.date);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.refresh) params.set('refresh', 'true');

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/attendance${queryString}`);
  }

  async getOverview(dateFilter?: { date?: string; startDate?: string; endDate?: string; refresh?: boolean }): Promise<{
    success: boolean;
    data: AttendanceOverview;
  }> {
    const params = new URLSearchParams();
    if (dateFilter?.date) params.set('date', dateFilter.date);
    if (dateFilter?.startDate) params.set('startDate', dateFilter.startDate);
    if (dateFilter?.endDate) params.set('endDate', dateFilter.endDate);
    if (dateFilter?.refresh) params.set('refresh', 'true');

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/attendance/overview${queryString}`);
  }

  async getAttendanceDetail(id: number): Promise<{ success: boolean; data: AttendanceRecord }> {
    return this.request(`/attendance/${id}`);
  }

  getExportCsvUrl(filters: Partial<AttendanceFilters>): string {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters.date) params.set('date', filters.date);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);

    return `${API_BASE}/attendance/export?${params.toString()}`;
  }

  async exportCsv(filters: Partial<AttendanceFilters>): Promise<void> {
    const url = this.getExportCsvUrl(filters);
    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(url, { headers, credentials: 'include' });
    if (!res.ok) throw new Error('Failed to download CSV export');

    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    
    // Get filename from header or default
    const disposition = res.headers.get('content-disposition');
    let filename = `attendance_export_${new Date().toISOString().split('T')[0]}.csv`;
    if (disposition && disposition.indexOf('filename=') !== -1) {
      const matches = /filename="?([^"]+)"?/.exec(disposition);
      if (matches?.[1]) filename = matches[1];
    }
    
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  }
}

export const api = new ApiClient();
