# Employee Hub — Employee Management System

A modern, lightweight, modular, and scalable web-based Employee Management System.

Built with **React**, **TypeScript**, **Tailwind CSS**, and **Node.js** with **Google Spreadsheet** (via Google Apps Script Web App) as the single source of truth for attendance data.

---

## 1. System Overview & Architecture

Employee Hub connects directly to your live Google Spreadsheet attendance database populated by your ESP32 RFID hardware.

```
Employee Hub
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/           # MaintenancePage, Modal, Badge
│   │   │   └── layout/           # Header (contextual navigation, profile, logout)
│   │   ├── context/              # AuthContext (JWT session management)
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx     # Secure admin login
│   │   │   ├── DashboardPage.tsx # Overview & live attendance stats from Spreadsheet
│   │   │   └── AttendancePage.tsx# Full Attendance Management (Mobile card + Tablet/Desktop table)
│   │   ├── services/             # API client & CSV export handling
│   │   └── types/                # Strongly-typed models matching Spreadsheet columns
│   └── vite.config.ts            # Reverse proxy /api to backend
│
└── backend/                      # Node.js + Express
    ├── src/
    │   ├── config.js             # Environment variables (GOOGLE_SCRIPT_URL, API key)
    │   ├── db/database.js        # SQLite table for administrator authentication only
    │   ├── middleware/           # JWT auth & error handling
    │   ├── routes/
    │   │   ├── auth.routes.js    # /api/auth/login, logout, me
    │   │   └── attendance.routes.js # /api/attendance (overview, search, filter, export)
    │   ├── services/
    │   │   └── googleAppsScript.service.js # HTTP POST connector to Google Apps Script
    │   ├── utils/dateHelper.js   # Asia/Jakarta (WIB) timezone utilities
    │   └── server.js             # Express bootstrap
    ├── GoogleAppsScript_Code.gs  # Ready-to-deploy Google Apps Script for Spreadsheet
    └── tests/
        ├── integration.test.js   # End-to-end backend integration tests
        └── googleAppsScript.service.test.js # Service unit tests
```

---

## 2. Google Spreadsheet as Single Source of Truth

The application consumes attendance records directly from your Google Spreadsheet via Google Apps Script:

### Spreadsheet Structure
| Column | Field Name | API Field |
|---|---|---|
| A | Tanggal | `date` |
| B | Waktu (WIB) | `time` |
| C | Nama Karyawan | `name` |
| D | UID Kartu | `uid` |
| E | Status | `status` |

### Environment Variables (.env)
Configured on the server side (`.env`), never exposed to the frontend:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=employee-hub-secure-jwt-secret-key-2026-production
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/.../exec
GOOGLE_SCRIPT_API_KEY=your_secret_api_key_here
ATTENDANCE_TIMEZONE=Asia/Jakarta
```

### Google Apps Script Integration Contract
- **Request from Backend (HTTP POST)**:
  ```json
  {
    "action": "listAttendance",
    "apiKey": "YOUR_SECRET_API_KEY",
    "limit": 1000,
    "offset": 0
  }
  ```
- **Response from Google Apps Script**:
  ```json
  {
    "success": true,
    "total": 2,
    "limit": 100,
    "offset": 0,
    "data": [
      {
        "date": "24/11/2026",
        "time": "08:15:30",
        "name": "Yanto",
        "uid": "D5AE2862",
        "status": "Hadir"
      }
    ]
  }
  ```
A ready-to-deploy Apps Script code file is provided in [backend/GoogleAppsScript_Code.gs](file:///c:/Users/vm-de/Documents/EmployeeHub/backend/GoogleAppsScript_Code.gs).

---

## 3. Strict No Dummy Data Policy

- All attendance data displayed in the Attendance Management table, overview statistics, search results, and CSV exports originates strictly from your actual Google Spreadsheet database.
- Zero hardcoded attendance records, mock datasets, or local fallbacks.
- When the Spreadsheet contains records: Displays the real records.
- When the Spreadsheet is empty: Displays a clean empty state.
- When Google Apps Script is unconfigured or unavailable: Displays a clear database notice instead of inventing numbers.

---

## 4. Removed Features

As requested, the following obsolete and simulation features have been completely removed:
- **Sheet Sync**: All buttons, modals, event handlers, and API endpoints (`/api/attendance/sync`) have been removed.
- **Simulate ESP32 Scan**: All simulation buttons, dialogs, state variables, and simulation endpoints (`/api/esp32/attendance`) have been removed.

---

## 5. Navigation Routes & Status

| Route | Module Name | Phase Status | Description |
|---|---|---|---|
| `/` | **Dashboard** | **Active** | System overview & live attendance metrics from Spreadsheet |
| `/attendance` | **Attendance Management** | **Active** | Live RFID attendance records, filters & CSV export |
| `/employees` | **Employee Management** | Phase 2 (Maintenance) | Reusable Under Development page |
| `/payroll` | **Payroll Management** | Phase 3 (Maintenance) | Reusable Under Development page |
| `/tasks` | **Task Management** | Phase 4 (Maintenance) | Reusable Under Development page |
| `/leave` | **Leave Management** | Phase 5 (Maintenance) | Reusable Under Development page |
| `/reports` | **Performance & Reports** | Phase 6 (Maintenance) | Reusable Under Development page |

---

## 6. Default Administrator Credentials

- **Username**: `admin`
- **Password**: `090717`
- Passwords are encrypted with `bcrypt`. Sessions use signed JWTs.

---

## 7. Quick Start Guide

### Starting the Backend
```bash
cd backend
npm install
node src/server.js
# Runs on http://localhost:5000
```

### Starting the Frontend
```bash
cd frontend
npm install
npm run dev
# Vite runs on http://localhost:5174 (or 5173)
```

### Running Backend Integration Tests
```bash
cd backend
node tests/integration.test.js
node tests/googleAppsScript.service.test.js
```
