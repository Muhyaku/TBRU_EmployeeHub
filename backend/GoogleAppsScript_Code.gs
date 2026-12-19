/**
 * ==============================================================================
 * GOOGLE APPS SCRIPT — EMPLOYEE HUB ATTENDANCE INTEGRATION
 * ==============================================================================
 * 
 * SPREADSHEET STRUCTURE:
 * Column A: Tanggal (e.g. 24/11/2026)
 * Column B: Waktu (WIB) (e.g. 08:15:30)
 * Column C: Nama Karyawan (e.g. Yanto)
 * Column D: UID Kartu (e.g. D5AE2862)
 * Column E: Status (e.g. Hadir or Ditolak)
 * 
 * HOW TO DEPLOY:
 * 1. In your Google Spreadsheet, open Extensions > Apps Script.
 * 2. Replace any existing code with this file.
 * 3. Set your SECRET_API_KEY below (or in Apps Script Project Settings > Script Properties).
 * 4. Click "Deploy" > "New deployment".
 * 5. Select type: "Web app".
 * 6. Execute as: "Me" (your Google account).
 * 7. Who has access: "Anyone" (allows backend and ESP32 to communicate with it).
 * 8. Copy the Web App URL (starts with https://script.google.com/macros/s/.../exec).
 * 9. Paste the URL and API Key in Employee Hub's backend .env:
 *      GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/.../exec
 *      GOOGLE_SCRIPT_API_KEY=your_secret_api_key_here
 * ==============================================================================
 */

// Configure your Secret API Key here (or use PropertiesService.getScriptProperties().getProperty('API_KEY'))
const SECRET_API_KEY = "YOUR_SECRET_API_KEY";
const TIMEZONE = "Asia/Jakarta";

/**
 * GET ENDPOINT: For ESP32 Hardware Attendance Submission
 * URL: https://script.google.com/macros/s/.../exec?tagId=...&nama=...&status=...
 */
function doGet(e) {
  try {
    const params = e.parameter || {};
    const tagId = (params.tagId || params.uid || "").trim();
    const nama = (params.nama || params.name || (params.status === "Ditolak" ? "Tidak Dikenal" : "Karyawan")).trim();
    const status = (params.status || "Hadir").trim();

    if (!tagId) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "ERROR",
        message: "Missing parameter: tagId"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const now = new Date();

    const tanggal = Utilities.formatDate(now, TIMEZONE, "dd/MM/yyyy");
    const waktu = Utilities.formatDate(now, TIMEZONE, "HH:mm:ss");

    // Append record to Spreadsheet matching Columns A to E:
    // A: Tanggal, B: Waktu (WIB), C: Nama Karyawan, D: UID Kartu, E: Status
    sheet.appendRow([tanggal, waktu, nama, tagId, status]);

    return ContentService.createTextOutput(JSON.stringify({
      status: "OK",
      message: "Attendance recorded successfully",
      data: {
        date: tanggal,
        time: waktu,
        name: nama,
        uid: tagId,
        status: status
      }
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "ERROR",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * POST ENDPOINT: For Employee Hub Backend Attendance Retrieval
 * Request payload:
 * {
 *   "action": "listAttendance",
 *   "apiKey": "YOUR_SECRET_API_KEY",
 *   "limit": 100,
 *   "offset": 0
 * }
 */
function doPost(e) {
  try {
    let requestData = {};
    if (e.postData && e.postData.contents) {
      requestData = JSON.parse(e.postData.contents);
    }

    // 1. Validate API Key
    const providedKey = requestData.apiKey || (e.parameter && e.parameter.apiKey);
    if (SECRET_API_KEY && SECRET_API_KEY !== "YOUR_SECRET_API_KEY") {
      if (providedKey !== SECRET_API_KEY) {
        return ContentService.createTextOutput(JSON.stringify({
          success: false,
          error: "Unauthorized: Invalid or missing apiKey"
        })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // 2. Process Action
    const action = requestData.action || (e.parameter && e.parameter.action);

    if (action === "listAttendance") {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
      const lastRow = sheet.getLastRow();

      // If only header row or empty
      if (lastRow <= 1) {
        return ContentService.createTextOutput(JSON.stringify({
          success: true,
          total: 0,
          limit: requestData.limit || 100,
          offset: requestData.offset || 0,
          data: []
        })).setMimeType(ContentService.MimeType.JSON);
      }

      // Read columns A to E from row 2 to lastRow
      const range = sheet.getRange(2, 1, lastRow - 1, 5);
      const values = range.getValues();

      const attendanceList = [];
      for (let i = 0; i < values.length; i++) {
        const row = values[i];
        const rawDate = row[0];
        const rawTime = row[1];
        const rawName = row[2];
        const rawUid = row[3];
        const rawStatus = row[4];

        if (!rawDate && !rawUid) continue; // Skip completely empty row

        // Format Date
        let dateStr = "";
        if (rawDate instanceof Date) {
          dateStr = Utilities.formatDate(rawDate, TIMEZONE, "dd/MM/yyyy");
        } else {
          dateStr = String(rawDate || "").trim();
        }

        // Format Time
        let timeStr = "";
        if (rawTime instanceof Date) {
          timeStr = Utilities.formatDate(rawTime, TIMEZONE, "HH:mm:ss");
        } else {
          timeStr = String(rawTime || "").trim();
        }

        attendanceList.push({
          date: dateStr,
          time: timeStr,
          name: String(rawName || "Tidak Dikenal").trim(),
          uid: String(rawUid || "").trim().toUpperCase(),
          status: String(rawStatus || "Hadir").trim()
        });
      }

      const offset = parseInt(requestData.offset || 0, 10);
      const limit = parseInt(requestData.limit || 1000, 10);
      const paginatedData = attendanceList.slice(offset, offset + limit);

      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        total: attendanceList.length,
        limit: limit,
        offset: offset,
        data: paginatedData
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: "Unknown action. Expected action: 'listAttendance'"
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
