import { config } from '../config.js';
import { normalizeDate } from '../utils/dateHelper.js';

class GoogleAppsScriptService {
  constructor() {
    this.cache = null;
    this.cacheTimestamp = 0;
    this.cacheTtlMs = 15000; // 15s cache to prevent hitting Google quotas while ensuring responsive UX
  }

  /**
   * Performs HTTP POST request to Google Apps Script Web App
   * Robustly handles Google Apps Script 302 redirection to script.googleusercontent.com
   */
  async postToAppsScript(payload, timeoutMs = 15000) {
    if (!config.googleScriptUrl || !config.googleScriptUrl.trim()) {
      throw new Error(
        'Google Apps Script URL is not configured. Please set GOOGLE_SCRIPT_URL and GOOGLE_SCRIPT_API_KEY in the backend environment (.env).'
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      // Step 1: POST to Google Apps Script Web App
      let response = await fetch(config.googleScriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: controller.signal
      });

      // Handle cases where redirect was not automatically traversed
      if (response.status >= 300 && response.status < 400) {
        const redirectUrl = response.headers.get('location');
        if (redirectUrl) {
          response = await fetch(redirectUrl, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            signal: controller.signal
          });
        }
      }

      if (!response.ok) {
        throw new Error(
          `Google Apps Script responded with HTTP ${response.status}: ${response.statusText}`
        );
      }

      const text = await response.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch (parseErr) {
        throw new Error(
          `Failed to parse Google Apps Script response: ${text.slice(0, 150)}`
        );
      }

      return json;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Google Apps Script request timed out after 15 seconds.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Fetches raw attendance records from Google Apps Script Web App
   * Validates response, maps fields, and sorts descending chronologically
   */
  async fetchFromAppsScript(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this.cache && (now - this.cacheTimestamp < this.cacheTtlMs)) {
      return this.cache;
    }

    const payload = {
      action: 'listAttendance',
      apiKey: config.googleScriptApiKey || '',
      limit: 1000,
      offset: 0
    };

    const startTime = Date.now();
    const json = await this.postToAppsScript(payload);
    const latency = Date.now() - startTime;

    console.log(`[GoogleAppsScript] Fetched attendance data in ${latency}ms`);

    if (json.success === false) {
      throw new Error(
        `Google Apps Script error: ${json.error || json.message || 'Access denied or invalid action'}`
      );
    }

    const rawList = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);

    // Strict Field Mapping according to specification:
    // Tanggal -> date
    // Waktu (WIB) -> time
    // Nama Karyawan -> name
    // UID Kartu -> uid
    // Status -> status
    const normalizedRecords = rawList.map((item, index) => {
      let rawDate = String(item.date || item.Tanggal || item.tanggal || '').trim();
      let rawTime = String(item.time || item['Waktu (WIB)'] || item.waktu || item.Waktu || '').trim();
      let rawName = String(item.name || item['Nama Karyawan'] || item.nama || item.nama_karyawan || '').trim();
      const rawUid = String(item.uid || item['UID Kartu'] || item.tagId || item.uid_kartu || '').trim().toUpperCase();
      let rawStatus = String(item.status || item.Status || '').trim();

      // If rawDate contains date and time (e.g. "24/11/2026 16:52:44")
      if (rawDate.includes(' ')) {
        const parts = rawDate.split(/\s+/);
        rawDate = parts[0];
        if (!rawTime || rawTime.toUpperCase() === 'UNKNOWN') {
          rawTime = parts[1] || '';
        }
      }

      // Format time with 2-digit hour if needed (e.g. "5:35:35" -> "05:35:35")
      if (rawTime && /^\d:\d{2}:\d{2}$/.test(rawTime)) {
        rawTime = '0' + rawTime;
      }
      if (!rawTime || rawTime.toUpperCase() === 'UNKNOWN') {
        rawTime = '00:00:00';
      }

      // Resolve name
      if (!rawName || rawName.toUpperCase() === 'UNKNOWN') {
        rawName = 'Tidak Dikenal';
      }

      // Standardize status: "Hadir" or "Ditolak"
      if (/^hadir/i.test(rawStatus)) {
        rawStatus = 'Hadir';
      } else if (/^ditolak/i.test(rawStatus) || /^reject/i.test(rawStatus)) {
        rawStatus = 'Ditolak';
      } else {
        // If status empty/unspecified: if unknown person or tag, classify as Ditolak
        if (rawName === 'Tidak Dikenal' || rawUid === 'UNKNOWN' || !rawUid) {
          rawStatus = 'Ditolak';
        } else {
          rawStatus = 'Hadir';
        }
      }

      const dateNorm = normalizeDate(rawDate) || {
        tanggal: rawDate,
        isoDate: rawDate
      };

      return {
        id: index + 1,
        date: dateNorm.tanggal,
        tanggal: dateNorm.tanggal, // alias for backwards compatibility
        time: rawTime,
        waktu: rawTime,           // alias for backwards compatibility
        name: rawName,
        nama_karyawan: rawName,   // alias
        uid: rawUid || 'UNKNOWN',
        uid_kartu: rawUid || 'UNKNOWN', // alias
        status: rawStatus,
        iso_date: dateNorm.isoDate,
        source: 'google_spreadsheet'
      };
    });

    // Sort in descending chronological order: newest date and time first
    normalizedRecords.sort((a, b) => {
      if (a.iso_date !== b.iso_date) {
        return b.iso_date.localeCompare(a.iso_date);
      }
      return b.time.localeCompare(a.time);
    });

    // Assign sequential IDs based on sorted order
    normalizedRecords.forEach((r, idx) => {
      r.id = idx + 1;
    });

    this.cache = normalizedRecords;
    this.cacheTimestamp = Date.now();
    return normalizedRecords;
  }

  /**
   * Filter and paginate records based on client parameters
   */
  async getAttendanceRecords(filters = {}) {
    const records = await this.fetchFromAppsScript(filters.refresh === 'true' || filters.refresh === true);

    let filtered = records;

    // Search by employee name or RFID UID
    if (filters.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      filtered = filtered.filter(r => 
        (r.name && r.name.toLowerCase().includes(q)) || 
        (r.uid && r.uid.toLowerCase().includes(q))
      );
    }

    // Status filter ('Hadir' | 'Ditolak')
    if (filters.status && filters.status !== 'all' && filters.status.trim()) {
      const targetStatus = filters.status.trim().toLowerCase();
      filtered = filtered.filter(r => r.status.toLowerCase() === targetStatus);
    }

    // Date filtering: specific date or date range
    if (filters.date && filters.date.trim()) {
      const norm = normalizeDate(filters.date);
      if (norm) {
        filtered = filtered.filter(r => r.iso_date === norm.isoDate);
      }
    } else if (filters.startDate || filters.endDate) {
      if (filters.startDate) {
        const normStart = normalizeDate(filters.startDate);
        if (normStart) {
          filtered = filtered.filter(r => r.iso_date >= normStart.isoDate);
        }
      }
      if (filters.endDate) {
        const normEnd = normalizeDate(filters.endDate);
        if (normEnd) {
          filtered = filtered.filter(r => r.iso_date <= normEnd.isoDate);
        }
      }
    }

    const total = filtered.length;
    const page = Math.max(1, parseInt(filters.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(filters.limit || '10', 10)));
    const offset = (page - 1) * limit;
    const paginatedRecords = filtered.slice(offset, offset + limit);

    return {
      records: paginatedRecords,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  /**
   * Calculate Overview statistics directly from real Google Spreadsheet records
   */
  async getOverviewStats(dateFilter = {}) {
    const records = await this.fetchFromAppsScript(dateFilter.refresh === 'true' || dateFilter.refresh === true);

    let filtered = records;
    let periodText = 'All Records';

    if (dateFilter.date && dateFilter.date.trim()) {
      const norm = normalizeDate(dateFilter.date);
      if (norm) {
        filtered = filtered.filter(r => r.iso_date === norm.isoDate);
        periodText = norm.tanggal;
      }
    } else if (dateFilter.startDate || dateFilter.endDate) {
      if (dateFilter.startDate) {
        const normStart = normalizeDate(dateFilter.startDate);
        if (normStart) {
          filtered = filtered.filter(r => r.iso_date >= normStart.isoDate);
        }
      }
      if (dateFilter.endDate) {
        const normEnd = normalizeDate(dateFilter.endDate);
        if (normEnd) {
          filtered = filtered.filter(r => r.iso_date <= normEnd.isoDate);
        }
      }
      periodText = `${dateFilter.startDate || 'Start'} - ${dateFilter.endDate || 'End'}`;
    } else {
      // Default to today in Asia/Jakarta timezone
      const nowWIB = new Intl.DateTimeFormat('en-CA', { timeZone: config.attendanceTimezone || 'Asia/Jakarta' }).format(new Date());
      filtered = filtered.filter(r => r.iso_date === nowWIB);
      periodText = 'Today';
    }

    const totalRecords = filtered.length;
    const presentCount = filtered.filter(r => r.status === 'Hadir').length;
    const rejectedCount = filtered.filter(r => r.status === 'Ditolak').length;
    const uniquePresentUids = new Set(
      filtered.filter(r => r.status === 'Hadir' && r.uid).map(r => r.uid)
    );
    const uniquePresentEmployees = uniquePresentUids.size;

    // Strict percentage calculation: present attempts vs total attempts for the period
    const attendanceRate = totalRecords > 0 ? Math.round((presentCount / totalRecords) * 100) : 0;

    return {
      totalRecords,
      presentCount,
      rejectedCount,
      uniquePresentEmployees,
      totalEmployees: uniquePresentEmployees,
      attendanceRate,
      period: periodText
    };
  }

  /**
   * Export CSV strictly containing real records from Google Spreadsheet
   */
  async exportCsv(filters = {}) {
    const { records } = await this.getAttendanceRecords({ ...filters, page: 1, limit: 10000 });

    let csv = '\uFEFFNo,Tanggal,Waktu (WIB),Nama Karyawan,UID Kartu,Status\n';
    records.forEach((row, idx) => {
      const cleanName = `"${(row.name || '').replace(/"/g, '""')}"`;
      const cleanUid = `"${(row.uid || '').replace(/"/g, '""')}"`;
      const cleanStatus = `"${(row.status || '').replace(/"/g, '""')}"`;
      csv += `${idx + 1},${row.date},${row.time},${cleanName},${cleanUid},${cleanStatus}\n`;
    });

    return csv;
  }

  /**
   * Get single record by ID
   */
  async getRecordById(id) {
    const records = await this.fetchFromAppsScript();
    const numId = parseInt(id, 10);
    return records.find(r => r.id === numId) || null;
  }
}

export const googleAppsScriptService = new GoogleAppsScriptService();
