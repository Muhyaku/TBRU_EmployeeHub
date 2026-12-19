import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { googleAppsScriptService } from '../services/googleAppsScript.service.js';
import { getNowWIB } from '../utils/dateHelper.js';

const router = Router();

// Protect all attendance routes with authentication
router.use(authenticate);

/**
 * GET /api/attendance/overview
 * Real-time statistics calculated exclusively from actual Google Spreadsheet records
 */
router.get('/overview', async (req, res, next) => {
  try {
    const stats = await googleAppsScriptService.getOverviewStats(req.query);
    return res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/attendance
 * Paginated, searchable, filterable attendance records from Google Spreadsheet
 */
router.get('/', async (req, res, next) => {
  try {
    const result = await googleAppsScriptService.getAttendanceRecords(req.query);
    return res.json({
      success: true,
      records: result.records,
      pagination: result.pagination
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/attendance/export
 * Export filtered attendance records directly from Google Spreadsheet to CSV
 */
router.get('/export', async (req, res, next) => {
  try {
    const csv = await googleAppsScriptService.exportCsv(req.query);
    const now = getNowWIB();
    const filename = `attendance_report_${now.isoDate}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/attendance/:id
 * Single attendance detail from Google Spreadsheet
 */
router.get('/:id', async (req, res, next) => {
  try {
    const record = await googleAppsScriptService.getRecordById(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found in Google Spreadsheet.'
      });
    }

    return res.json({
      success: true,
      data: record
    });
  } catch (err) {
    next(err);
  }
});

export default router;
